-- ============================================================================
-- CAMPUS RELOOP - MySQL 8.0 Database Schema
-- 3D Interactive Academic Resource Marketplace (Team 7 - OOP with Java)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS campus_reloop
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE campus_reloop;

-- 0. Configurable College Departments table (SMVITM Bantakal)
CREATE TABLE IF NOT EXISTS departments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(24) NOT NULL UNIQUE,
    name VARCHAR(140) NOT NULL,
    college_name VARCHAR(180) NOT NULL DEFAULT 'Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal',
    active BOOLEAN NOT NULL DEFAULT TRUE,
    public_sharing_default BOOLEAN NOT NULL DEFAULT FALSE,
    allow_cross_department_browse BOOLEAN NOT NULL DEFAULT TRUE,
    restrict_feed_to_own_dept_default BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usn VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    department VARCHAR(80) NOT NULL,
    semester INT NOT NULL,
    admission_year INT NULL,
    college_name VARCHAR(180) NULL DEFAULT 'Shri Madhwa Vadiraja Institute of Technology and Management, Bantakal',
    allow_cross_department_feed BOOLEAN NOT NULL DEFAULT FALSE,
    email VARCHAR(160) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL DEFAULT 'STUDENT',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_users_dept_sem (department, semester)
) ENGINE=InnoDB;

-- 2. Items table (resources listed on Campus ReLoop)
CREATE TABLE IF NOT EXISTS items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    seller_id BIGINT NOT NULL,
    name VARCHAR(180) NOT NULL,
    item_type VARCHAR(40) NOT NULL,
    category VARCHAR(60) NOT NULL,
    subject VARCHAR(120) NOT NULL,
    department VARCHAR(80) NOT NULL,
    semester INT NOT NULL,
    admission_batch INT NULL,
    publicly_shared BOOLEAN NOT NULL DEFAULT FALSE,
    original_price DOUBLE NOT NULL,
    expected_price DOUBLE NOT NULL,
    resale_price DOUBLE NOT NULL,
    semesters_used INT NOT NULL DEFAULT 1,
    item_condition VARCHAR(30) NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    availability_status VARCHAR(30) NOT NULL DEFAULT 'AVAILABLE',
    is_donation BOOLEAN NOT NULL DEFAULT FALSE,
    is_semester_rescue BOOLEAN NOT NULL DEFAULT FALSE,
    is_bidding_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    bidding_ends_at DATETIME NULL,
    negotiable BOOLEAN NOT NULL DEFAULT TRUE,
    shelf_row INT NOT NULL DEFAULT 0,
    shelf_col INT NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_items_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_items_category (category),
    INDEX idx_items_subject_sem (subject, semester),
    INDEX idx_items_status (availability_status)
) ENGINE=InnoDB;

-- 3. Item Condition Reports (Academic Condition Passport - maps to Item.ConditionReport)
CREATE TABLE IF NOT EXISTS item_condition_reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT NOT NULL UNIQUE,
    physical_condition VARCHAR(100) NOT NULL,
    missing_pages INT NOT NULL DEFAULT 0,
    has_handwritten_notes BOOLEAN NOT NULL DEFAULT FALSE,
    missing_components VARCHAR(255) NOT NULL DEFAULT 'None',
    working_status VARCHAR(120) NOT NULL DEFAULT 'Fully Working',
    passport_notes VARCHAR(500),
    CONSTRAINT fk_condition_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. Bids table (Live Bidding Arena)
CREATE TABLE IF NOT EXISTS bids (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT NOT NULL,
    bidder_id BIGINT NOT NULL,
    bid_amount DOUBLE NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bids_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
    CONSTRAINT fk_bids_bidder FOREIGN KEY (bidder_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_bids_item_amount (item_id, bid_amount DESC)
) ENGINE=InnoDB;

-- 5. Transactions table (Sales, Donations, Completed Exchanges)
CREATE TABLE IF NOT EXISTS transactions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT NOT NULL,
    buyer_id BIGINT NOT NULL,
    seller_id BIGINT NOT NULL,
    transaction_type VARCHAR(30) NOT NULL,
    final_price DOUBLE NOT NULL,
    original_price DOUBLE NOT NULL,
    savings DOUBLE NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tx_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
    CONSTRAINT fk_tx_buyer FOREIGN KEY (buyer_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_tx_seller FOREIGN KEY (seller_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_tx_created (created_at DESC)
) ENGINE=InnoDB;

-- 6. Exchange Requests table (Exchange Zone)
CREATE TABLE IF NOT EXISTS exchange_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    requested_item_id BIGINT NOT NULL,
    offered_item_id BIGINT NOT NULL,
    requester_id BIGINT NOT NULL,
    owner_id BIGINT NOT NULL,
    message VARCHAR(400),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME NULL,
    CONSTRAINT fk_ex_req_item FOREIGN KEY (requested_item_id) REFERENCES items(id) ON DELETE CASCADE,
    CONSTRAINT fk_ex_off_item FOREIGN KEY (offered_item_id) REFERENCES items(id) ON DELETE CASCADE,
    CONSTRAINT fk_ex_requester FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_ex_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 7. Exchange Credits ledger table
CREATE TABLE IF NOT EXISTS exchange_credits (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    credits_delta INT NOT NULL,
    balance_after INT NOT NULL,
    reason VARCHAR(255) NOT NULL,
    reference_type VARCHAR(40) NOT NULL,
    reference_id BIGINT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_credits_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_credits_user (user_id)
) ENGINE=InnoDB;

-- 8. Academic Resources Library & 5-Year Senior Resource Archive (Phase 5)
CREATE TABLE IF NOT EXISTS academic_resources (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    uploader_id BIGINT NOT NULL,
    title VARCHAR(180) NOT NULL,
    description TEXT,
    department VARCHAR(80) NOT NULL,
    semester INT NOT NULL,
    subject VARCHAR(140) NOT NULL,
    subject_code VARCHAR(32) NOT NULL,
    academic_batch INT NOT NULL,
    resource_type VARCHAR(40) NOT NULL,
    original_file_name VARCHAR(255) NOT NULL,
    stored_file_path VARCHAR(500) NOT NULL,
    file_extension VARCHAR(16) NOT NULL,
    content_type VARCHAR(120) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    publicly_shared BOOLEAN NOT NULL DEFAULT FALSE,
    authorization_confirmed BOOLEAN NOT NULL DEFAULT TRUE,
    download_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ar_uploader FOREIGN KEY (uploader_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_ar_dept_batch_sem (department, academic_batch, semester),
    INDEX idx_ar_subject (subject, subject_code)
) ENGINE=InnoDB;

-- 9. Resource Bookmarks (Phase 5)
CREATE TABLE IF NOT EXISTS resource_bookmarks (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    resource_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_user_resource_bookmark (user_id, resource_id),
    CONSTRAINT fk_bm_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_bm_resource FOREIGN KEY (resource_id) REFERENCES academic_resources(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Resource Reports (Phase 5)
CREATE TABLE IF NOT EXISTS resource_reports (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    reporter_id BIGINT NOT NULL,
    resource_id BIGINT NOT NULL,
    reason VARCHAR(120) NOT NULL,
    details VARCHAR(500),
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_rep_user FOREIGN KEY (reporter_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_rep_resource FOREIGN KEY (resource_id) REFERENCES academic_resources(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Lab Manuals & Experiment Resources (Phase 6)
CREATE TABLE IF NOT EXISTS lab_manuals (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    uploader_id BIGINT NOT NULL,
    department VARCHAR(80) NOT NULL,
    semester INT NOT NULL,
    lab_name VARCHAR(160) NOT NULL,
    subject_code VARCHAR(32) NOT NULL,
    experiment_number INT NOT NULL,
    experiment_title VARCHAR(200) NOT NULL,
    manual_type VARCHAR(60) NOT NULL DEFAULT 'Lab Manual & Experiment',
    aim TEXT NOT NULL,
    required_tools TEXT NOT NULL,
    algorithm_procedure TEXT NOT NULL,
    program_code TEXT,
    expected_output TEXT,
    explanation TEXT,
    important_observations TEXT,
    viva_questions TEXT,
    original_file_name VARCHAR(255),
    stored_file_path VARCHAR(500),
    file_extension VARCHAR(16),
    content_type VARCHAR(120),
    file_size_bytes BIGINT,
    publicly_shared BOOLEAN NOT NULL DEFAULT FALSE,
    download_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lm_uploader FOREIGN KEY (uploader_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_lm_dept_sem_lab (department, semester, lab_name, experiment_number)
) ENGINE=InnoDB;

-- 12. Marketplace Purchase Requests & Seller Contact Inquiries (Phase 7)
CREATE TABLE IF NOT EXISTS item_inquiries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    item_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,
    recipient_id BIGINT NOT NULL,
    inquiry_type VARCHAR(32) NOT NULL DEFAULT 'SELLER_MESSAGE',
    offered_price DOUBLE NULL,
    message VARCHAR(600) NOT NULL,
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN',
    seller_reply VARCHAR(600),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_inq_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE,
    CONSTRAINT fk_inq_sender FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_inq_recipient FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_inq_item (item_id)
) ENGINE=InnoDB;

-- 13. Student Notifications (Phase 7 Outbid/Inquiry/Exchange Events & Phase 8 Inbox)
CREATE TABLE IF NOT EXISTS notifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    recipient_id BIGINT NOT NULL,
    type VARCHAR(40) NOT NULL,
    title VARCHAR(160) NOT NULL,
    message VARCHAR(500) NOT NULL,
    link_path VARCHAR(255),
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_recipient FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_notif_recipient_read (recipient_id, is_read)
) ENGINE=InnoDB;
