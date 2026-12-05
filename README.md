# CAMPUS RELOOP
### SMVITM Bantakal Academic Resource Marketplace & Sharing Platform

> **"Give Your Old Academic Resources a New Academic Life."**

**College:** Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal (`SMVITM`)  
**Subject:** Object Oriented Programming with Java (3rd Semester Micro-Project)  
**Team Number:** 7  

---

## 1. Project Introduction

**Campus ReLoop** is a full-stack, 3D-enabled campus marketplace built with **Java 21**, **Spring Boot**, **Spring Data JPA / Hibernate**, **MySQL 8.0**, **React**, **Three.js (React Three Fiber)**, **Framer Motion**, and **Lucide React**.  
It connects senior students who have unused textbooks, reference books, laboratory kits, and engineering gear with junior students who need them at fair, transparently calculated resale prices—or via direct swap and donation.

---

## 2. Problem Statement

Every semester, thousands of engineering students purchase expensive textbooks, reference manuals, Arduino/electronics kits, and drafting tools for a single semester, only to leave them unused afterward. Meanwhile, incoming juniors struggle to find affordable, verified academic materials tailored to their exact department and semester.

---

## 3. Objectives

- Build an intuitive, futuristic 3D campus marketplace where resources are easy to discover, verify, bid on, exchange, or donate.
- Implement core business logic—recursive depreciation, dynamic pricing, negotiation rules, custom exceptions, 2D shelf indexing, and multithreaded bidding—strictly in **Java**.
- Provide both a **Spring Boot REST Web Application** and a **Java Console Application** reusing the same domain services and OOP architecture.
- Persist all users, listings, condition passports, bids, transactions, exchange requests, and credits in **MySQL 8.0** with real database-computed sustainability impact metrics.

---

## 4. Features

- **Collapsible Left Sidebar & 3D Virtual Campus**: Clean light-theme workspace with a persistent collapsible 16-option left sidebar, Three.js floating textbooks/Arduino rig, and 5 clickable campus zones with accessible keyboard navigation alternatives.
- **SMVITM College Accounts & Dynamic Departments**: Registration and Email/USN login with VTU/SMVITM USN validation, Admission Year, College Name, Admin-configurable departments (`AIDS`, `CSE`, `ISE`, `ECE`, `EEE`, `ME`, `CE`, or custom additions), and branch-level feed visibility rules.
- **Department-Isolated Marketplace & Condition Passport (`Item.ConditionReport`)**: Physical condition, missing pages, handwritten notes, missing components, and working status attached to every listing.
- **Fair Resale Price Calculator**: Recursive semester depreciation (`calculateDepreciation()`) + 3-level polymorphic `StudyItem` hierarchy.
- **Academic Resources Hub & Senior Resource Archive**: Disk-stored notes, PYQs, syllabus, project reports, and cheat sheets (`PDF`, `DOC/DOCX`, `PPT/PPTX`, images, `ZIP`), inline preview, bookmarks, reporting, and senior batch archive (`2021`–`2025`+).
- **Lab Manuals & Experiments Repository**: Department/Semester/Lab-organized practical guides with experiment steps, Viva questions, code snippets, `.txt` export, and printable attachments.
- **Live Bidding Arena, Purchase Inquiries & Exchange Zone**: Synchronized row-locked bidding with outbid alerts, structured buyer purchase/contact inquiries, peer swap proposals (+20 Exchange Credits), and persistent notification center.
- **Real Database Impact Dashboard & Top Contributors Leaderboard**: Live MySQL aggregation across purchases, exchanges, donated items, academic resources, and lab manuals.

---

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend & 3D** | React 18, Vite, Three.js, React Three Fiber (`@react-three/fiber`, `@react-three/drei`), Framer Motion, Lucide React, HTML5, CSS3 |
| **Backend** | Java 21, Spring Boot 3.5.7, Spring Web, Spring Data JPA, Hibernate, Spring Security Crypto (`BCryptPasswordEncoder`), Maven Wrapper |
| **Database** | MySQL 8.0 (`H2` in-memory for isolated automated JUnit tests) |
| **Testing** | JUnit 5, Mockito, Spring Boot MockMvc |

---

## 6. Installation & Prerequisites

- **Java Development Kit (JDK) 21** (e.g., Amazon Corretto 21 / Oracle JDK 21)
- **Node.js 20+** and **npm**
- **MySQL Server 8.0** running on `localhost:3306`
- *(No separate global Maven installation is required — `backend/mvnw.cmd` / `backend/mvnw` is included.)*

---

## 7. Database Configuration (MySQL 8.0)

1. Ensure MySQL 8.0 is running on `localhost:3306`.
2. Initialize the schema using `database/schema.sql`:
   ```sql
   mysql -u root -p < database/schema.sql
   ```
   *(Spring Boot also creates/updates tables automatically via `spring.jpa.hibernate.ddl-auto=update` and `createDatabaseIfNotExist=true` once valid MySQL credentials are provided.)*
3. Provide your MySQL credentials and optional upload directory via environment variables (recommended) or in `backend/src/main/resources/application.properties`:
   ```powershell
   $env:DB_USERNAME = "root"
   $env:DB_PASSWORD = "your_mysql_password"
   $env:STORAGE_DIR = "./uploads"
   ```
   Hibernate `ddl-auto=update` creates/updates all 14 tables automatically: `users`, `departments`, `items`, `item_condition_reports`, `item_inquiries`, `bids`, `transactions`, `exchange_requests`, `exchange_credits`, `academic_resources`, `resource_bookmarks`, `resource_reports`, `lab_manuals`, and `notifications`.

### Demo Seed Accounts (SMVITM Bantakal — Password for Students: `Campus@2026`, Admin: `Admin@2026`)
- `admin@smvitm.edu` (`4MW20AD001` — SMVITM College Admin — `ADMIN`)
- `sridevi.k@campus.edu` (`4MW25AD007` — Sri Devi K — AI&DS Sem 3)
- `padmini@campus.edu` (`4MW25AD019` — Padmini — AI&DS Sem 3)
- `shripoorna@campus.edu` (`4MW25AD042` — Shripoorna — AI&DS Sem 3)
- `ritika.ts@campus.edu` (`4MW25AD058` — T S Ritika — AI&DS Sem 3)
- `arjun.m@campus.edu` (`4MW25CS012` — Arjun Mehta — CSE Sem 3)
- `kavya.r@campus.edu` (`4MW24ME021` — Kavya Rao — ME Sem 5)

---

## 8. How to Run the Backend

From `campus-reloop/backend`:
```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "your_mysql_password"
.\mvnw.cmd spring-boot:run
```
Backend REST API runs on `http://localhost:8080`.

---

## 9. How to Run the Frontend

From `campus-reloop/frontend`:
```powershell
npm install
npm run dev
```
Frontend runs on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:8080`.

---

## 10. How to Run the Java Console Application

From `campus-reloop/backend` (after compiling with `.\mvnw.cmd compile`):

**Interactive Switch-Menu Mode (standalone or connected to MySQL):**
```powershell
java -cp "target/classes" com.campusmart.main.CampusReLoopConsoleApp --standalone
```
**Automated OOP & Multithreading Showcase:**
```powershell
java -cp "target/classes" com.campusmart.main.CampusReLoopConsoleApp --standalone --demo
```

---

## 11. How to Execute JUnit 5 Tests

From `campus-reloop/backend`:
```powershell
.\mvnw.cmd test
```
Runs:
- `CampusReLoopOopTests` (8 JUnit 5 tests covering resale calculation, recursive depreciation, `ItemCondition.valueOf()`, `LowBallOfferException`, `ItemAlreadySoldException`, pipe string parsing, 2D `ShelfMatrix`, `Item.ConditionReport`, `Negotiable`, and Multithreading).
- `MarketplaceAndBiddingMockitoTest` (4 Mockito tests for concurrency/exception/owner validation).
- `ApiEndToEndIntegrationTest` (7 Spring Boot MockMvc REST API end-to-end integration tests — 19 total passing automated tests).

---

## 12. Java OOP Concept Mapping (Viva Reference)

| OOP Requirement | Where Implemented |
| :--- | :--- |
| **Packages** | `com.campusmart.{item, user, deal, marketplace, bidding, exchange, pricing, exception, service, interfaces, repository, controller, main, config}` |
| **2D Array `Listings[category][shelf]`** | `com.campusmart.marketplace.ShelfMatrix` (`StudyItem[4][25]`) |
| **Overloaded Constructors** | `StudyItem`, `Textbook`, `ReferenceTextbook` in `com.campusmart.item` |
| **Static Counter (`totalItemsListed`)** | `StudyItem.totalItemsListed` (`incrementTotalItemsListed`, `decrementTotalItemsListed`, `syncTotalItemsListed`) |
| **Final Constant (`MAX_LISTINGS`)** | `StudyItem.MAX_LISTINGS = 100` enforced in `ShelfMatrix` and `MarketplaceService` |
| **Inner Class (`Item.ConditionReport`)** | `com.campusmart.item.Item.ConditionReport` |
| **Recursive Method (`calculateDepreciation()`)** | `com.campusmart.pricing.FairPriceCalculator.calculateDepreciation(...)` |
| **Menu Using `switch`** | `com.campusmart.main.CampusReLoopConsoleApp.runInteractiveMenu()` |
| **3-Level Class Hierarchy** | `StudyItem` (abstract) → `Textbook` → `ReferenceTextbook` |
| **Method Overriding (`@Override`)** | `calculateResaleValue()` in `Textbook`, `ReferenceTextbook`, `LabKit`, `StationeryItem` |
| **Dynamic Method Dispatch** | `FairPriceCalculator.calculateBreakdown()`, `CampusReLoopConsoleApp`, `CampusReLoopOopTests` |
| **Interface `Negotiable` (abstract, default, static, private)** | `com.campusmart.interfaces.Negotiable` implemented by `StudyItem` & `MarketplaceDeal` |
| **Custom Exceptions (`ItemAlreadySoldException`, `LowBallOfferException`)** | `com.campusmart.exception.*` (`try`, `catch`, `finally`, `throw`, `throws` in `MarketplaceDeal`, `BiddingService`, `MarketplaceService`, `CampusReLoopConsoleApp`) |
| **Multithreading (`StudentBuyerThread1`, `StudentBuyerThread2`, `synchronized`, `wait()`, `notifyAll()`, `join()`)** | `com.campusmart.bidding.{SharedBiddingBoard, StudentBuyerThread1, StudentBuyerThread2, SellerReviewThread, BiddingConcurrencySimulator}` |
| **Enum `ItemCondition` (`values()`, `valueOf()`)** | `com.campusmart.item.ItemCondition` |
| **Wrapper Classes (`Integer`, `Double`, `Boolean`)** | `Item.ConditionReport`, `StudyItem`, `ItemListingParser` |
| **String Parsing (`split()`) & `String.format()`** | `com.campusmart.item.ItemListingParser` (`JAVA|GOOD|250`) |

---

## 13. Team Contributions (Team No. 7)

1. **Sri Devi K (Team Leader)** — System architecture, `StudyItem` hierarchy, `FairPriceCalculator`, authentication & security, documentation.
2. **Padmini** — 2D `ShelfMatrix`, `ItemListingParser`, `Negotiable` interface, CRUD item services & React Marketplace / Add Resource pages.
3. **Shripoorna** — Multithreaded `SharedBiddingBoard`, custom exceptions, MySQL schema, JPA repositories, Live Bidding Arena & Exchange Zone.
4. **T S Ritika** — Three.js 3D Hero & Virtual Marketplace Hub, Framer Motion animations, Glassmorphism UI, Student & Impact Dashboards.
