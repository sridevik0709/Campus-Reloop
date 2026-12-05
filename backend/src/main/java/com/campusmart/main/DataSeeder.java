package com.campusmart.main;

import com.campusmart.bidding.BidEntity;
import com.campusmart.deal.TransactionEntity;
import com.campusmart.exchange.ExchangeCreditEntity;
import com.campusmart.exchange.ExchangeRequestEntity;
import com.campusmart.item.ConditionReportEntity;
import com.campusmart.item.ItemCondition;
import com.campusmart.item.ItemEntity;
import com.campusmart.pricing.FairPriceCalculator;
import com.campusmart.repository.*;
import com.campusmart.service.AuthService;
import com.campusmart.service.DepartmentService;
import com.campusmart.service.MarketplaceService;
import com.campusmart.user.UserEntity;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Populates initial realistic campus records into MySQL ONLY when the users table is empty,
 * so real user transactions, bids, and impact metrics persist cleanly across restarts.
 */
@Component
@ConditionalOnProperty(name = "campusreloop.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ItemRepository itemRepository;
    private final BidRepository bidRepository;
    private final TransactionRepository transactionRepository;
    private final ExchangeCreditRepository exchangeCreditRepository;
    private final ExchangeRequestRepository exchangeRequestRepository;
    private final PasswordEncoder passwordEncoder;
    private final MarketplaceService marketplaceService;
    private final DepartmentService departmentService;

    public DataSeeder(
            UserRepository userRepository,
            ItemRepository itemRepository,
            BidRepository bidRepository,
            TransactionRepository transactionRepository,
            ExchangeCreditRepository exchangeCreditRepository,
            ExchangeRequestRepository exchangeRequestRepository,
            PasswordEncoder passwordEncoder,
            MarketplaceService marketplaceService,
            DepartmentService departmentService
    ) {
        this.userRepository = userRepository;
        this.itemRepository = itemRepository;
        this.bidRepository = bidRepository;
        this.transactionRepository = transactionRepository;
        this.exchangeCreditRepository = exchangeCreditRepository;
        this.exchangeRequestRepository = exchangeRequestRepository;
        this.passwordEncoder = passwordEncoder;
        this.marketplaceService = marketplaceService;
        this.departmentService = departmentService;
    }

    @Override
    @Transactional
    public void run(String... args) {
        departmentService.ensureDefaultDepartments();

        if (userRepository.count() > 0) {
            normalizeExistingRecords();
            marketplaceService.syncShelfMatrixFromDatabase();
            return;
        }

        // Seed SMVITM Bantakal College Administrator and Team 7 AI&DS students (BCrypt-hashed passwords)
        createUser("4MW20AD001", "SMVITM College Admin", "AIDS", 2020, 8, "admin@smvitm.edu", "Admin@2026", "ADMIN");
        UserEntity sriDevi = createUser("4MW25AD007", "Sri Devi K", "AIDS", 2025, 3, "sridevi.k@campus.edu", "Campus@2026", "STUDENT");
        UserEntity padmini = createUser("4MW25AD019", "Padmini", "AIDS", 2025, 3, "padmini@campus.edu", "Campus@2026", "STUDENT");
        UserEntity shripoorna = createUser("4MW25AD042", "Shripoorna", "AIDS", 2025, 3, "shripoorna@campus.edu", "Campus@2026", "STUDENT");
        UserEntity ritika = createUser("4MW25AD058", "T S Ritika", "AIDS", 2025, 3, "ritika.ts@campus.edu", "Campus@2026", "STUDENT");
        UserEntity arjun = createUser("4MW25CS012", "Arjun Mehta", "CSE", 2025, 3, "arjun.m@campus.edu", "Campus@2026", "STUDENT");
        UserEntity kavya = createUser("4MW24ME021", "Kavya Rao", "ME", 2024, 5, "kavya.r@campus.edu", "Campus@2026", "STUDENT");

        FairPriceCalculator calc = new FairPriceCalculator();

        // Active Digital Library, Lab Zone, and Engineering Store items
        ItemEntity javaBook = createItem(sriDevi, "Core Java: Fundamentals & OOP (Cay Horstmann)", "TEXTBOOK", "Digital Library",
                "Object Oriented Programming with Java", "AIDS", 3, 850.0, 420.0, 2, ItemCondition.GOOD,
                "Includes solved lab programs for Module 1-5 and clean margin summaries.", false, true, true, 0, true, "None", "Excellent Condition", calc);

        ItemEntity clrsBook = createItem(padmini, "Introduction to Algorithms (CLRS 4th Ed.)", "REFERENCE_BOOK", "Digital Library",
                "Design and Analysis of Algorithms", "AIDS", 4, 1450.0, 890.0, 2, ItemCondition.LIKE_NEW,
                "Hardcover reference edition used for DAA and competitive programming prep.", false, false, true, 0, false, "None", "Mint Hardcover", calc);

        ItemEntity dsaBook = createItem(sriDevi, "Data Structures & Algorithms in Java", "TEXTBOOK", "Digital Library",
                "Data Structures", "AIDS", 3, 720.0, 0.0, 3, ItemCondition.EXAM_READY,
                "Donating to junior 3rd-sem students! Highlighted key exam derivations.", true, true, false, 0, true, "None", "Highlighted for Exams", calc);

        ItemEntity arduinoKit = createItem(shripoorna, "Arduino Uno R3 + 37-Sensor IoT Starter Kit", "LAB_KIT", "Laboratory Zone",
                "Embedded Systems & IoT", "AIDS", 3, 2400.0, 1350.0, 2, ItemCondition.LIKE_NEW,
                "Complete microcontroller kit with ultrasonic, DHT11, breadboard, jumper wires, and USB cable.", false, false, true, 0, false, "None", "All Sensors Tested & Working", calc);

        ItemEntity digitalLabKit = createItem(shripoorna, "Digital Electronics Breadboard & IC Trainer Kit", "LAB_KIT", "Laboratory Zone",
                "Digital Logic Design", "ECE", 3, 1800.0, 920.0, 2, ItemCondition.GOOD,
                "Includes 7400-series logic ICs, 7-segment LEDs, dual power rail module.", false, true, true, 0, false, "1 missing red LED", "Fully Functional", calc);
        digitalLabKit.setPubliclyShared(true);
        itemRepository.save(digitalLabKit);

        ItemEntity physicsKit = createItem(kavya, "Engineering Physics Vernier & Optics Lab Kit", "LAB_KIT", "Laboratory Zone",
                "Engineering Physics", "ME", 2, 1600.0, 780.0, 3, ItemCondition.GOOD,
                "Precision vernier caliper, micrometer screw gauge, and optical prism set in foam case.", false, false, true, 0, false, "None", "Calibrated & Accurate", calc);

        ItemEntity calculator = createItem(ritika, "Casio fx-991EX ClassWiz Scientific Calculator", "STATIONERY", "Engineering Store",
                "Engineering Mathematics", "AIDS", 2, 1595.0, 850.0, 2, ItemCondition.LIKE_NEW,
                "High-resolution natural textbook display, solar + battery, protective slide cover.", false, false, true, 0, false, "None", "Crisp Display & Solar OK", calc);

        ItemEntity drafter = createItem(kavya, "Omega Mini-Drafter & Engineering Drawing Set", "STATIONERY", "Engineering Store",
                "Computer Aided Engineering Drawing", "ME", 1, 980.0, 440.0, 3, ItemCondition.GOOD,
                "Smooth parallel bar scale with compass box and French curves.", false, true, true, 0, false, "None", "Smooth Joints", calc);

        ItemEntity effectiveJava = createItem(padmini, "Effective Java (3rd Edition) - Joshua Bloch", "REFERENCE_BOOK", "Digital Library",
                "Object Oriented Programming with Java", "AIDS", 3, 950.0, 560.0, 1, ItemCondition.ANNOTATED,
                "Annotated with 3rd-sem OOP viva notes on interfaces, generics, and lambdas.", false, false, true, 0, true, "None", "Clean Binding", calc);

        ItemEntity springBootGuide = createItem(arjun, "Spring Boot in Action Reference Manual", "REFERENCE_BOOK", "Digital Library",
                "Full-Stack Java Web Development", "CSE", 5, 1100.0, 580.0, 2, ItemCondition.GOOD,
                "Covers REST APIs, Spring Data JPA, Hibernate, and Maven setup.", false, false, true, 0, false, "None", "Very Good", calc);
        springBootGuide.setPubliclyShared(true);
        itemRepository.save(springBootGuide);

        // Historical completed transactions so Impact Dashboard & Leaderboard are backed by real DB records
        ItemEntity soldDbms = createItem(sriDevi, "Database System Concepts (Silberschatz)", "REFERENCE_BOOK", "Digital Library",
                "Database Management Systems", "CSE", 4, 1200.0, 620.0, 2, ItemCondition.GOOD,
                "Standard DBMS textbook reused by 4th-sem student.", false, false, false, 0, false, "None", "Good", calc);
        soldDbms.setAvailabilityStatus("SOLD");
        itemRepository.save(soldDbms);
        recordTransaction(soldDbms, ritika, sriDevi, "PURCHASE", 620.0, 1200.0);

        ItemEntity soldOscilloscope = createItem(shripoorna, "Pocket USB Oscilloscope & Logic Analyzer Kit", "LAB_KIT", "Laboratory Zone",
                "Analog & Digital Circuits", "ECE", 4, 3200.0, 1750.0, 2, ItemCondition.LIKE_NEW,
                "8-channel digital logic analyzer tested in ECE lab.", false, false, false, 0, false, "None", "Fully Working", calc);
        soldOscilloscope.setAvailabilityStatus("SOLD");
        itemRepository.save(soldOscilloscope);
        recordTransaction(soldOscilloscope, arjun, shripoorna, "PURCHASE", 1750.0, 3200.0);

        ItemEntity donatedPython = createItem(padmini, "Python & Problem Solving Lab Manual", "TEXTBOOK", "Digital Library",
                "Python Programming", "CSE", 2, 480.0, 0.0, 2, ItemCondition.EXAM_READY,
                "Donated free to incoming first-year batch.", true, true, false, 0, true, "None", "Complete Pages", calc);
        donatedPython.setAvailabilityStatus("DONATED");
        itemRepository.save(donatedPython);
        recordTransaction(donatedPython, arjun, padmini, "DONATION", 0.0, 480.0);

        // Seed active bids on live items
        createBid(javaBook, ritika, 360.0, "OUTBID");
        createBid(javaBook, arjun, 390.0, "ACTIVE");
        createBid(arduinoKit, arjun, 1180.0, "ACTIVE");
        createBid(clrsBook, ritika, 790.0, "ACTIVE");

        // Seed exchange credits for donations & community contributions
        awardCredits(sriDevi, 35, "Donated Data Structures textbook + reused DBMS book", "SEED_DONATION", dsaBook.getId());
        awardCredits(padmini, 25, "Donated Python Lab Manual to first-year student", "SEED_DONATION", donatedPython.getId());
        awardCredits(shripoorna, 20, "Shared ECE Electronics & Arduino kits", "SEED_EXCHANGE", arduinoKit.getId());

        // Seed a sample pending Exchange Request
        ExchangeRequestEntity exReq = new ExchangeRequestEntity();
        exReq.setRequestedItem(arduinoKit);
        exReq.setOfferedItem(calculator);
        exReq.setRequester(ritika);
        exReq.setOwner(shripoorna);
        exReq.setMessage("Hi Shripoorna! Would you trade your Arduino Kit for my Casio fx-991EX + cover?");
        exReq.setStatus("PENDING");
        exchangeRequestRepository.save(exReq);

        marketplaceService.syncShelfMatrixFromDatabase();
    }

    private UserEntity createUser(
            String usn, String name, String dept, int admissionYear, int sem, String email, String rawPassword, String role
    ) {
        UserEntity user = new UserEntity();
        user.setUsn(usn);
        user.setName(name);
        user.setDepartment(dept);
        user.setAdmissionYear(admissionYear);
        user.setSemester(sem);
        user.setCollegeName(DepartmentService.COLLEGE_NAME);
        user.setAllowCrossDepartmentFeed(false);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setRole(role);
        return userRepository.save(user);
    }

    private void normalizeExistingRecords() {
        List<UserEntity> users = userRepository.findAll();
        boolean changedUsers = false;
        for (UserEntity u : users) {
            String normalized = departmentService.normalizeDepartmentCode(u.getDepartment());
            if (!normalized.equals(u.getDepartment())) {
                u.setDepartment(normalized);
                changedUsers = true;
            }
            if (u.getAdmissionYear() == null) {
                u.setAdmissionYear(AuthService.inferAdmissionYearFromUsn(u.getUsn()));
                changedUsers = true;
            }
            if (u.getCollegeName() == null || u.getCollegeName().isBlank()) {
                u.setCollegeName(DepartmentService.COLLEGE_NAME);
                changedUsers = true;
            }
        }
        if (changedUsers) {
            userRepository.saveAll(users);
        }

        if (!userRepository.existsByRoleIgnoreCase("ADMIN")
                && !userRepository.existsByEmailIgnoreCase("admin@smvitm.edu")
                && !userRepository.existsByUsnIgnoreCase("4MW20AD001")) {
            createUser("4MW20AD001", "SMVITM College Admin", "AIDS", 2020, 8, "admin@smvitm.edu", "Admin@2026", "ADMIN");
        }

        List<ItemEntity> items = itemRepository.findAll();
        boolean changedItems = false;
        for (ItemEntity item : items) {
            String normalized = departmentService.normalizeDepartmentCode(item.getDepartment());
            if (!normalized.equals(item.getDepartment())) {
                item.setDepartment(normalized);
                changedItems = true;
            }
            if (item.getAdmissionBatch() == null && item.getSeller() != null) {
                item.setAdmissionBatch(item.getSeller().getAdmissionYear() != null
                        ? item.getSeller().getAdmissionYear()
                        : AuthService.inferAdmissionYearFromUsn(item.getSeller().getUsn()));
                changedItems = true;
            }
        }
        if (changedItems) {
            itemRepository.saveAll(items);
        }
    }

    private ItemEntity createItem(
            UserEntity seller, String name, String itemType, String category,
            String subject, String department, int semester,
            double originalPrice, double expectedPrice, int semestersUsed,
            ItemCondition condition, String description,
            boolean donation, boolean rescue, boolean biddingEnabled,
            int missingPages, boolean handwrittenNotes, String missingComponents, String workingStatus,
            FairPriceCalculator calc
    ) {
        FairPriceCalculator.PricingBreakdown breakdown = calc.calculateBreakdown(
                itemType, name, originalPrice, semestersUsed, condition, subject
        );

        ItemEntity item = new ItemEntity();
        item.setSeller(seller);
        item.setName(name);
        item.setItemType(itemType);
        item.setCategory(category);
        item.setSubject(subject);
        item.setDepartment(department);
        item.setSemester(semester);
        item.setAdmissionBatch(seller.getAdmissionYear() != null
                ? seller.getAdmissionYear()
                : AuthService.inferAdmissionYearFromUsn(seller.getUsn()));
        item.setPubliclyShared(false);
        item.setOriginalPrice(originalPrice);
        item.setExpectedPrice(donation ? 0.0 : expectedPrice);
        item.setResalePrice(donation ? 0.0 : breakdown.suggestedResalePrice());
        item.setSemestersUsed(semestersUsed);
        item.setCondition(condition);
        item.setDescription(description);
        item.setImageUrl(switch (itemType) {
            case "LAB_KIT" -> "/assets/lab-kit-card.svg";
            case "STATIONERY" -> "/assets/stationery-card.svg";
            case "REFERENCE_BOOK" -> "/assets/reference-book-card.svg";
            default -> "/assets/textbook-card.svg";
        });
        item.setAvailabilityStatus("AVAILABLE");
        item.setDonation(donation);
        item.setSemesterRescue(rescue);
        item.setBiddingEnabled(biddingEnabled);
        item.setBiddingEndsAt(LocalDateTime.now().plusHours(48));
        item.setNegotiable(!donation);

        ConditionReportEntity report = new ConditionReportEntity();
        report.setPhysicalCondition(condition.getDisplayLabel());
        report.setMissingPages(missingPages);
        report.setHasHandwrittenNotes(handwrittenNotes);
        report.setMissingComponents(missingComponents);
        report.setWorkingStatus(workingStatus);
        report.setPassportNotes("Verified by seller " + seller.getName() + " (" + seller.getUsn() + ")");
        item.setConditionReport(report);

        return itemRepository.save(item);
    }

    private void recordTransaction(ItemEntity item, UserEntity buyer, UserEntity seller, String type, double finalPrice, double origPrice) {
        TransactionEntity tx = new TransactionEntity();
        tx.setItem(item);
        tx.setBuyer(buyer);
        tx.setSeller(seller);
        tx.setTransactionType(type);
        tx.setFinalPrice(finalPrice);
        tx.setOriginalPrice(origPrice);
        tx.setSavings(Math.max(0.0, origPrice - finalPrice));
        transactionRepository.save(tx);
    }

    private void createBid(ItemEntity item, UserEntity bidder, double amount, String status) {
        BidEntity bid = new BidEntity();
        bid.setItem(item);
        bid.setBidder(bidder);
        bid.setBidAmount(amount);
        bid.setStatus(status);
        bidRepository.save(bid);
    }

    private void awardCredits(UserEntity user, int delta, String reason, String refType, Long refId) {
        Integer bal = exchangeCreditRepository.getBalanceByUserId(user.getId());
        int next = (bal != null ? bal : 0) + delta;
        ExchangeCreditEntity ec = new ExchangeCreditEntity();
        ec.setUser(user);
        ec.setCreditsDelta(delta);
        ec.setBalanceAfter(next);
        ec.setReason(reason);
        ec.setReferenceType(refType);
        ec.setReferenceId(refId);
        exchangeCreditRepository.save(ec);
    }
}
