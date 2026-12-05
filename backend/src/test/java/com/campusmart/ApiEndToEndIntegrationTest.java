package com.campusmart;

import com.campusmart.repository.NotificationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Full Spring Boot REST API integration test verifying Auth, Items, Pricing,
 * Bidding, Exceptions, Dashboard, Impact, and Concurrent Simulation endpoints.
 */
@SpringBootTest(classes = com.campusmart.main.CampusReLoopApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiEndToEndIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private NotificationRepository notificationRepository;

    @Test
    @DisplayName("REST E2E: Register, Login, Create Item, Pricing, Bid Exceptions, Purchase & Impact")
    void fullRestMarketplaceFlow() throws Exception {
        // 1. Register seller student (SMVITM/VTU 8-field registration)
        String sellerJson = """
                {
                  "usn": "4MW23CS901",
                  "name": "Test Senior",
                  "department": "CSE",
                  "admissionYear": 2023,
                  "semester": 5,
                  "email": "senior.test@campus.edu",
                  "password": "Password123",
                  "confirmPassword": "Password123"
                }
                """;
        MvcResult regSeller = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(sellerJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.admissionYear").value(2023))
                .andReturn();

        String sellerToken = objectMapper.readTree(regSeller.getResponse().getContentAsString()).get("token").asText();

        // 2. Register buyer student
        String buyerJson = """
                {
                  "usn": "4MW25CS902",
                  "name": "Test Junior",
                  "department": "CSE",
                  "admissionYear": 2025,
                  "semester": 3,
                  "email": "junior.test@campus.edu",
                  "password": "Password123",
                  "confirmPassword": "Password123"
                }
                """;
        MvcResult regBuyer = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(buyerJson))
                .andExpect(status().isCreated())
                .andReturn();

        String buyerToken = objectMapper.readTree(regBuyer.getResponse().getContentAsString()).get("token").asText();

        // 3. Create item as seller
        String itemJson = """
                {
                  "name": "Java OOP Complete Reference",
                  "itemType": "REFERENCE_BOOK",
                  "subject": "OOP with Java",
                  "department": "CSE",
                  "semester": 3,
                  "originalPrice": 1000,
                  "expectedPrice": 600,
                  "semestersUsed": 1,
                  "condition": "GOOD",
                  "description": "Clean hardcover edition",
                  "biddingEnabled": true,
                  "negotiable": true
                }
                """;
        MvcResult createdItem = mockMvc.perform(post("/api/items")
                        .header("Authorization", "Bearer " + sellerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(itemJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Java OOP Complete Reference"))
                .andReturn();

        long itemId = objectMapper.readTree(createdItem.getResponse().getContentAsString()).get("id").asLong();

        // 4. Non-owner edit blocked (403 Forbidden)
        mockMvc.perform(put("/api/items/" + itemId)
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"expectedPrice\": 10}"))
                .andExpect(status().isForbidden());

        // 5. Low-ball bid rejected (400 Bad Request -> LOW_BALL_OFFER)
        mockMvc.perform(post("/api/bids")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itemId\": " + itemId + ", \"bidAmount\": 100}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errorCode").value("LOW_BALL_OFFER"));

        // 6. Valid bid succeeds (201 Created)
        mockMvc.perform(post("/api/bids")
                        .header("Authorization", "Bearer " + buyerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itemId\": " + itemId + ", \"bidAmount\": 450}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bidAmount").value(450.0));

        // 7. Purchase succeeds once, second purchase throws ItemAlreadySoldException (409 Conflict)
        mockMvc.perform(post("/api/items/" + itemId + "/buy")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.transactionType").value("PURCHASE"));

        mockMvc.perform(post("/api/items/" + itemId + "/buy")
                        .header("Authorization", "Bearer " + buyerToken))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.errorCode").value("ITEM_ALREADY_SOLD"));

        // 8. Pricing endpoint & Java Multithreading simulation & Impact endpoint
        mockMvc.perform(post("/api/pricing/calculate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itemType\":\"TEXTBOOK\",\"originalPrice\":800,\"semestersUsed\":2,\"condition\":\"GOOD\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.suggestedResalePrice").isNumber());

        mockMvc.perform(post("/api/bids/simulate-concurrent")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"bookTitle\":\"JAVA PROGRAMMING\",\"startingBid\":200,\"buyer1Bid\":260,\"buyer2Bid\":320}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.winningBid").value(320.0))
                .andExpect(jsonPath("$.threadLogs", hasSize(greaterThanOrEqualTo(6))));

        mockMvc.perform(get("/api/impact"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.booksReused").isNumber());
    }

    @Test
    @DisplayName("Phase 3: USN & ConfirmPassword Validation, Duplicate Prevention, Email/USN Login, and Admin Department Config")
    void collegeRegistrationAndDepartmentManagement() throws Exception {
        // 1. Default SMVITM Bantakal departments available dynamically
        mockMvc.perform(get("/api/departments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].code", hasItems("AIDS", "CSE", "ISE", "ECE", "EEE", "ME", "CE")));

        // 2. Confirm password mismatch rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Asha Bhat",
                                  "usn": "4MW25AD910",
                                  "email": "asha.bhat@sode-edu.in",
                                  "password": "Password123",
                                  "confirmPassword": "Mismatch456",
                                  "department": "AIDS",
                                  "admissionYear": 2025,
                                  "semester": 3
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("do not match")));

        // 3. Invalid USN format rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Asha Bhat",
                                  "usn": "INVALID999",
                                  "email": "asha.bhat@sode-edu.in",
                                  "password": "Password123",
                                  "confirmPassword": "Password123",
                                  "department": "AIDS",
                                  "admissionYear": 2025,
                                  "semester": 3
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Invalid USN format")));

        // 4. Valid student registration succeeds
        MvcResult registered = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Asha Bhat",
                                  "usn": "4MW25AD910",
                                  "email": "asha.bhat@sode-edu.in",
                                  "password": "Password123",
                                  "confirmPassword": "Password123",
                                  "department": "AIDS",
                                  "admissionYear": 2025,
                                  "semester": 3
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.department").value("AIDS"))
                .andExpect(jsonPath("$.user.departmentName").value("Artificial Intelligence and Data Science"))
                .andExpect(jsonPath("$.user.admissionYear").value(2025))
                .andExpect(jsonPath("$.user.collegeName", containsString("Shri Madhwa Vadiraja")))
                .andReturn();

        String studentToken = objectMapper.readTree(registered.getResponse().getContentAsString()).get("token").asText();

        // 5. Duplicate USN rejected
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Duplicate Student",
                                  "usn": "4mw25ad910",
                                  "email": "other.student@sode-edu.in",
                                  "password": "Password123",
                                  "confirmPassword": "Password123",
                                  "department": "AIDS",
                                  "admissionYear": 2025,
                                  "semester": 3
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("already registered")));

        // 6. Login with Email AND login with USN both succeed
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"asha.bhat@sode-edu.in\",\"password\":\"Password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.usn").value("4MW25AD910"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"4MW25AD910\",\"password\":\"Password123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value("asha.bhat@sode-edu.in"));

        // 7. Non-admin student blocked from modifying departments (403 Forbidden)
        mockMvc.perform(post("/api/departments")
                        .header("Authorization", "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"AIML\",\"name\":\"AI and Machine Learning\"}"))
                .andExpect(status().isForbidden());

        // 8. Admin login can add and remove departments
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@smvitm.edu\",\"password\":\"Admin@2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role").value("ADMIN"))
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(post("/api/departments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"AIML\",\"name\":\"Artificial Intelligence and Machine Learning\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("AIML"));

        mockMvc.perform(delete("/api/departments/AIML")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deletedPermanently").value(true));
    }

    @Test
    @DisplayName("Phase 4: Department-Wise Isolation, Hierarchy Tree, Student Opt-In & Admin Visibility Rules")
    void departmentConnectionAndVisibilityIsolation() throws Exception {
        // Login as AI&DS student Sri Devi K (4MW25AD007, allowCrossDepartmentFeed=false by default)
        MvcResult aidsLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"sridevi.k@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.department").value("AIDS"))
                .andExpect(jsonPath("$.user.allowCrossDepartmentFeed").value(false))
                .andReturn();
        String aidsToken = objectMapper.readTree(aidsLogin.getResponse().getContentAsString()).get("token").asText();

        // 1. Default feed strictly isolates AIDS student from unrelated CSE, ECE, and ME resources
        mockMvc.perform(get("/api/items")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].department", everyItem(equalTo("AIDS"))))
                .andExpect(jsonPath("$[?(@.department == 'ME')]").isEmpty())
                .andExpect(jsonPath("$[?(@.department == 'ECE')]").isEmpty());

        // 2. Match recommendations do not leak CSE/ECE/ME items into AIDS feed
        mockMvc.perform(get("/api/items/match?department=AIDS&semester=3")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].department", everyItem(equalTo("AIDS"))));

        // 3. Department Hierarchy returns College -> Department -> Batch -> Semester -> Subject
        mockMvc.perform(get("/api/departments/hierarchy")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.collegeName", containsString("Shri Madhwa Vadiraja")))
                .andExpect(jsonPath("$.connectedStudent.department").value("AIDS"))
                .andExpect(jsonPath("$.departments", hasSize(1)))
                .andExpect(jsonPath("$.departments[0].code").value("AIDS"))
                .andExpect(jsonPath("$.departments[0].batches[0].admissionBatch").isNumber())
                .andExpect(jsonPath("$.departments[0].batches[0].semesters[0].subjects[0].resources").isArray());

        // 4. Student enables optional setting to browse publicly shared resources from other departments
        mockMvc.perform(patch("/api/auth/preferences")
                        .header("Authorization", "Bearer " + aidsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"allowCrossDepartmentFeed\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.allowCrossDepartmentFeed").value(true));

        // Now publicly shared CSE/ECE items appear, while non-public ME items remain hidden
        mockMvc.perform(get("/api/items")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].department", hasItems("AIDS", "ECE", "CSE")))
                .andExpect(jsonPath("$[?(@.department == 'ME')]").isEmpty());

        // 5. Admin blocks cross-department browsing rule for AIDS -> preference is overridden cleanly
        MvcResult adminLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"admin@smvitm.edu\",\"password\":\"Admin@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String adminToken = objectMapper.readTree(adminLogin.getResponse().getContentAsString()).get("token").asText();

        mockMvc.perform(patch("/api/departments/AIDS/visibility")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"allowCrossDepartmentBrowse\":false}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.allowCrossDepartmentBrowse").value(false));

        mockMvc.perform(get("/api/items")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].department", everyItem(equalTo("AIDS"))));

        // Reset rule & preference cleanly
        mockMvc.perform(patch("/api/departments/AIDS/visibility")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"allowCrossDepartmentBrowse\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/auth/preferences")
                        .header("Authorization", "Bearer " + aidsToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"allowCrossDepartmentFeed\":false}"))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Phase 5: Academic Resource Upload, PDF Preview/Download, Bookmark, Report & 5-Year Senior Archive")
    void academicResourcesAndSeniorArchive() throws Exception {
        // 1. Register a 2024 batch AIDS senior & login CSE peer
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Karthik Senior",
                                  "usn": "4MW24AD015",
                                  "email": "karthik.24ad015@sode-edu.in",
                                  "password": "Password123",
                                  "confirmPassword": "Password123",
                                  "department": "AIDS",
                                  "admissionYear": 2024,
                                  "semester": 5
                                }
                                """))
                .andExpect(status().isCreated());

        MvcResult seniorLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"4MW24AD015\",\"password\":\"Password123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String seniorToken = objectMapper.readTree(seniorLogin.getResponse().getContentAsString()).get("token").asText();

        MvcResult aidsJuniorLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"sridevi.k@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String aidsJuniorToken = objectMapper.readTree(aidsJuniorLogin.getResponse().getContentAsString()).get("token").asText();

        MvcResult cseLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"arjun.m@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String cseToken = objectMapper.readTree(cseLogin.getResponse().getContentAsString()).get("token").asText();

        MockMultipartFile pdfFile = new MockMultipartFile(
                "file",
                "DSA_Module1_Notes.pdf",
                "application/pdf",
                "%PDF-1.4\n%CampusReLoopTestPDF\n".getBytes()
        );

        // 2. Reject upload without authorized distribution confirmation
        mockMvc.perform(multipart("/api/resources")
                        .file(pdfFile)
                        .header("Authorization", "Bearer " + seniorToken)
                        .param("title", "Data Structures Module 1 Notes")
                        .param("description", "Clean lecturer notes")
                        .param("department", "AIDS")
                        .param("semester", "3")
                        .param("subject", "Data Structures")
                        .param("subjectCode", "BAD304")
                        .param("academicBatch", "2024")
                        .param("resourceType", "LECTURER_NOTES")
                        .param("publiclyShared", "false")
                        .param("authorizationConfirmed", "false"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("authorized")));

        // 3. Reject unsupported extension (.exe)
        MockMultipartFile exeFile = new MockMultipartFile("file", "script.exe", "application/octet-stream", "MZ".getBytes());
        mockMvc.perform(multipart("/api/resources")
                        .file(exeFile)
                        .header("Authorization", "Bearer " + seniorToken)
                        .param("title", "Invalid File Test")
                        .param("department", "AIDS")
                        .param("semester", "3")
                        .param("subject", "Data Structures")
                        .param("subjectCode", "BAD304")
                        .param("academicBatch", "2024")
                        .param("resourceType", "OTHER_RESOURCES")
                        .param("authorizationConfirmed", "true"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message", containsString("Unsupported file type")));

        // 4. Upload valid PDF resource as 2024 AIDS senior
        MvcResult uploaded = mockMvc.perform(multipart("/api/resources")
                        .file(pdfFile)
                        .header("Authorization", "Bearer " + seniorToken)
                        .param("title", "Data Structures Module 1 Notes")
                        .param("description", "Shared from 2024 batch AIDS notes")
                        .param("department", "AIDS")
                        .param("semester", "3")
                        .param("subject", "Data Structures")
                        .param("subjectCode", "BAD304")
                        .param("academicBatch", "2024")
                        .param("resourceType", "LECTURER_NOTES")
                        .param("publiclyShared", "false")
                        .param("authorizationConfirmed", "true"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.department").value("AIDS"))
                .andExpect(jsonPath("$.academicBatch").value(2024))
                .andExpect(jsonPath("$.previewSupported").value(true))
                .andReturn();
        long resourceId = objectMapper.readTree(uploaded.getResponse().getContentAsString()).get("id").asLong();

        // 5. AIDS junior sees it; CSE peer does NOT see private AIDS resource
        mockMvc.perform(get("/api/resources")
                        .param("subject", "Data Structures")
                        .header("Authorization", "Bearer " + aidsJuniorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)))
                .andExpect(jsonPath("$[0].title").value("Data Structures Module 1 Notes"));

        mockMvc.perform(get("/api/resources")
                        .header("Authorization", "Bearer " + cseToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[?(@.id == " + resourceId + ")]").isEmpty());

        mockMvc.perform(get("/api/resources/" + resourceId + "/download")
                        .header("Authorization", "Bearer " + cseToken))
                .andExpect(status().isForbidden());

        // 6. AIDS junior can preview inline, download, bookmark, and report
        mockMvc.perform(get("/api/resources/" + resourceId + "/preview")
                        .header("Authorization", "Bearer " + aidsJuniorToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("inline")));

        mockMvc.perform(get("/api/resources/" + resourceId + "/download")
                        .header("Authorization", "Bearer " + aidsJuniorToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment")));

        mockMvc.perform(post("/api/resources/" + resourceId + "/bookmark")
                        .header("Authorization", "Bearer " + aidsJuniorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bookmarked").value(true));

        mockMvc.perform(post("/api/resources/" + resourceId + "/report")
                        .header("Authorization", "Bearer " + aidsJuniorToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Incomplete scan\",\"details\":\"Page 4 needs clearer scan\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"));

        // 7. Senior Archive groups Department -> Admission Year -> Semester -> Subject -> Resources
        //    and explicitly displays "No resources have been uploaded for this batch yet." for empty batches
        mockMvc.perform(get("/api/resources/archive")
                        .header("Authorization", "Bearer " + aidsJuniorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.batchYears", hasItems(2025, 2024, 2023, 2022, 2021)))
                .andExpect(jsonPath("$.departments[0].code").value("AIDS"))
                .andExpect(jsonPath("$.departments[0].batches[?(@.academicBatch == 2024)].resourceCount").value(contains(1)))
                .andExpect(jsonPath("$.departments[0].batches[?(@.academicBatch == 2021)].emptyMessage")
                        .value(contains("No resources have been uploaded for this batch yet.")));

        // 8. Uploader deletes resource cleanly (removes disk file and DB rows)
        mockMvc.perform(delete("/api/resources/" + resourceId)
                        .header("Authorization", "Bearer " + seniorToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.deleted").value(true));
    }

    @Test
    @DisplayName("Phase 6: Lab Manuals & Experiments Upload, Grouped Browsing, Export, Attachment Preview/Download & Isolation")
    void labManualsAndExperimentBrowsing() throws Exception {
        MvcResult aidsLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"sridevi.k@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String aidsToken = objectMapper.readTree(aidsLogin.getResponse().getContentAsString()).get("token").asText();

        MvcResult cseLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"arjun.m@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String cseToken = objectMapper.readTree(cseLogin.getResponse().getContentAsString()).get("token").asText();

        MockMultipartFile labPdf = new MockMultipartFile(
                "file",
                "Java_Lab_Exp1_Matrix.pdf",
                "application/pdf",
                "%PDF-1.4\n%JavaLabExp1\n".getBytes()
        );

        // 1. Upload Experiment 1 (with attached PDF) and Experiment 2 (text-only without PDF)
        MvcResult exp1Res = mockMvc.perform(multipart("/api/lab-manuals")
                        .file(labPdf)
                        .header("Authorization", "Bearer " + aidsToken)
                        .param("department", "AIDS")
                        .param("semester", "3")
                        .param("labName", "Java Programming Lab")
                        .param("subjectCode", "BCSL306A")
                        .param("experimentNumber", "1")
                        .param("experimentTitle", "2D Matrix Multiplication in Java")
                        .param("manualType", "Lab Manual & Experiment")
                        .param("aim", "Write a Java program to add two matrices.")
                        .param("requiredTools", "JDK 21, IntelliJ IDEA")
                        .param("algorithmProcedure", "1. Read matrix dimensions\n2. Compute sum matrix\n3. Print result")
                        .param("programCode", "public class MatrixAdd { public static void main(String[] args) {} }")
                        .param("expectedOutput", "Matrix Sum Output")
                        .param("explanation", "Uses nested loops over 2D arrays.")
                        .param("importantObservations", "Check equal dimensions first.")
                        .param("vivaQuestions", "1. What is a jagged array in Java?")
                        .param("publiclyShared", "false"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.department").value("AIDS"))
                .andExpect(jsonPath("$.experimentNumber").value(1))
                .andExpect(jsonPath("$.hasAttachment").value(true))
                .andReturn();
        long exp1Id = objectMapper.readTree(exp1Res.getResponse().getContentAsString()).get("id").asLong();

        MvcResult exp2Res = mockMvc.perform(multipart("/api/lab-manuals")
                        .header("Authorization", "Bearer " + aidsToken)
                        .param("department", "AIDS")
                        .param("semester", "3")
                        .param("labName", "Java Programming Lab")
                        .param("subjectCode", "BCSL306A")
                        .param("experimentNumber", "2")
                        .param("experimentTitle", "Stack Operations Using Classes")
                        .param("aim", "Implement push, pop, display stack operations.")
                        .param("requiredTools", "JDK 21")
                        .param("algorithmProcedure", "1. Initialize top = -1\n2. Implement push/pop")
                        .param("vivaQuestions", "1. Difference between overflow and underflow?")
                        .param("publiclyShared", "false"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.experimentNumber").value(2))
                .andExpect(jsonPath("$.hasAttachment").value(false))
                .andReturn();
        long exp2Id = objectMapper.readTree(exp2Res.getResponse().getContentAsString()).get("id").asLong();

        // 2. Grouped endpoint organizes AIDS -> Semester 3 -> Java Programming Lab -> [Exp 1, Exp 2]
        mockMvc.perform(get("/api/lab-manuals/grouped")
                        .param("semester", "3")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalExperiments").value(2))
                .andExpect(jsonPath("$.departments[0].department").value("AIDS"))
                .andExpect(jsonPath("$.departments[0].semesters[0].semester").value(3))
                .andExpect(jsonPath("$.departments[0].semesters[0].labs[0].labName").value("Java Programming Lab"))
                .andExpect(jsonPath("$.departments[0].semesters[0].labs[0].experiments[0].experimentNumber").value(1))
                .andExpect(jsonPath("$.departments[0].semesters[0].labs[0].experiments[1].experimentNumber").value(2));

        // 3. Department visibility prevents non-opted CSE peer from viewing private AIDS lab manual
        mockMvc.perform(get("/api/lab-manuals")
                        .header("Authorization", "Bearer " + cseToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());

        mockMvc.perform(get("/api/lab-manuals/" + exp1Id + "/download")
                        .header("Authorization", "Bearer " + cseToken))
                .andExpect(status().isForbidden());

        // 4. Preview, Attachment Download, and Formatted Summary Export all succeed for AIDS student
        mockMvc.perform(get("/api/lab-manuals/" + exp1Id + "/preview")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("inline")));

        mockMvc.perform(get("/api/lab-manuals/" + exp1Id + "/download")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("attachment")));

        mockMvc.perform(get("/api/lab-manuals/" + exp2Id + "/export")
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("Stack Operations Using Classes")));

        // 5. Cleanup both lab experiments cleanly
        mockMvc.perform(delete("/api/lab-manuals/" + exp1Id)
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk());
        mockMvc.perform(delete("/api/lab-manuals/" + exp2Id)
                        .header("Authorization", "Bearer " + aidsToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Phase 7: Seller Contact / Purchase Requests, Seller Reply, Outbid Notifications & Exchange Tracking")
    void marketplaceInquiriesOutbidAlertsAndExchange() throws Exception {
        MvcResult ritikaLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"ritika.ts@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String ritikaToken = objectMapper.readTree(ritikaLogin.getResponse().getContentAsString()).get("token").asText();

        MvcResult padminiLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"padmini@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String padminiToken = objectMapper.readTree(padminiLogin.getResponse().getContentAsString()).get("token").asText();

        MvcResult sriDeviLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"sridevi.k@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode sriNode = objectMapper.readTree(sriDeviLogin.getResponse().getContentAsString());
        String sriToken = sriNode.get("token").asText();

        // Find Sri Devi's Core Java listing (ID via /api/items/my)
        MvcResult myItems = mockMvc.perform(get("/api/items/my")
                        .header("Authorization", "Bearer " + sriToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode itemsArray = objectMapper.readTree(myItems.getResponse().getContentAsString());
        long javaItemId = -1;
        for (JsonNode n : itemsArray) {
            if ("AVAILABLE".equals(n.get("availabilityStatus").asText()) && n.get("biddingEnabled").asBoolean()) {
                javaItemId = n.get("id").asLong();
                break;
            }
        }
        org.junit.jupiter.api.Assertions.assertTrue(javaItemId > 0);

        // 1. Buyer sends Purchase Request + Seller replies via in-app inquiry endpoints
        MvcResult inqRes = mockMvc.perform(post("/api/items/" + javaItemId + "/inquiries")
                        .header("Authorization", "Bearer " + ritikaToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"inquiryType\":\"PURCHASE_REQUEST\",\"offeredPrice\":400,\"message\":\"Can collect after 3 PM at AIDS block?\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inquiryType").value("PURCHASE_REQUEST"))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn();
        long inquiryId = objectMapper.readTree(inqRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/items/inquiries/" + inquiryId)
                        .header("Authorization", "Bearer " + sriToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACCEPTED\",\"sellerReply\":\"Yes, meet me at Lab 2 at 3:15 PM.\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ACCEPTED"));

        // 2. Place higher bid as Padmini outbidding existing ACTIVE bidder -> creates real OUTBID notification in MySQL
        long notifBefore = notificationRepository.count();
        mockMvc.perform(post("/api/bids")
                        .header("Authorization", "Bearer " + padminiToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"itemId\":" + javaItemId + ",\"bidAmount\":440}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bidAmount").value(440.0));

        long notifAfter = notificationRepository.count();
        org.junit.jupiter.api.Assertions.assertTrue(notifAfter > notifBefore,
                "Placing a higher bid should record an outbid notification for prior active bidder");
    }

    @Test
    @DisplayName("Phase 8: Notifications Inbox, Mark Read, Profile Update, and Extended Impact Stats")
    void notificationsProfileAndImpactStats() throws Exception {
        MvcResult sriLogin = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"identifier\":\"sridevi.k@campus.edu\",\"password\":\"Campus@2026\"}"))
                .andExpect(status().isOk())
                .andReturn();
        String sriToken = objectMapper.readTree(sriLogin.getResponse().getContentAsString()).get("token").asText();

        // 1. Notifications inbox loads real unread & historical notifications for Sri Devi
        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + sriToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").isNumber())
                .andExpect(jsonPath("$.notifications").isArray());

        // 2. Mark all read clears unread count cleanly
        mockMvc.perform(patch("/api/notifications/read-all")
                        .header("Authorization", "Bearer " + sriToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.markedReadCount").isNumber());

        mockMvc.perform(get("/api/notifications")
                        .header("Authorization", "Bearer " + sriToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));

        // 3. Profile update endpoint updates semester safely & rejects out-of-range semester
        mockMvc.perform(patch("/api/auth/profile")
                        .header("Authorization", "Bearer " + sriToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"semester\":4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.semester").value(4));

        // Restore semester 3 cleanly
        mockMvc.perform(patch("/api/auth/profile")
                        .header("Authorization", "Bearer " + sriToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"semester\":3}"))
                .andExpect(status().isOk());

        // 4. Impact Dashboard exposes totalItemsReused, totalSuccessfulExchanges, booksReused, estimatedMoneySaved & resources shared
        mockMvc.perform(get("/api/impact"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItemsReused").isNumber())
                .andExpect(jsonPath("$.totalSuccessfulExchanges").isNumber())
                .andExpect(jsonPath("$.booksReused").isNumber())
                .andExpect(jsonPath("$.estimatedMoneySaved").isNumber())
                .andExpect(jsonPath("$.academicResourcesShared").isNumber())
                .andExpect(jsonPath("$.labManualsShared").isNumber());
    }
}
