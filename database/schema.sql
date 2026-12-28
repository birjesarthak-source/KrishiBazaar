-- ============================================================================
-- KrishiBazaar MySQL 8.0 Normalized Database Schema
-- Direct Farmer-to-Customer Agricultural Marketplace with Voice & Analytics
-- ============================================================================

CREATE DATABASE IF NOT EXISTS krishibazaar
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE krishibazaar;

-- 1. Common authentication table for all users (FARMER / CUSTOMER)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    mobile_number VARCHAR(15) NOT NULL UNIQUE,
    email VARCHAR(150) NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('FARMER', 'CUSTOMER', 'ADMIN') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_users_role (role),
    INDEX idx_users_mobile (mobile_number)
) ENGINE=InnoDB;

-- 2. Farmer role-specific profile & geolocation table
CREATE TABLE IF NOT EXISTS farmers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    state VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    village VARCHAR(100) NOT NULL,
    farm_address VARCHAR(255) NOT NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    show_exact_location BOOLEAN NOT NULL DEFAULT FALSE,
    profile_photo_url VARCHAR(255) NULL,
    verification_status ENUM('PENDING_VERIFICATION', 'CHECKS_PASSED_PENDING_REVIEW', 'VERIFIED', 'REJECTED')
        NOT NULL DEFAULT 'PENDING_VERIFICATION',
    verification_notes VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_farmers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_farmers_location (state, district),
    INDEX idx_farmers_coords (latitude, longitude)
) ENGINE=InnoDB;

-- 3. Customer role-specific profile table
CREATE TABLE IF NOT EXISTS customers (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL UNIQUE,
    address VARCHAR(255) NOT NULL,
    state VARCHAR(80) NOT NULL,
    district VARCHAR(80) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_customers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_customers_location (state, district)
) ENGINE=InnoDB;

-- 4. Farmer supporting identity / land documents & automated check summary
CREATE TABLE IF NOT EXISTS farmer_documents (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    farmer_id BIGINT NOT NULL,
    document_type VARCHAR(50) NOT NULL,
    document_number_masked VARCHAR(60) NULL,
    file_name VARCHAR(200) NOT NULL,
    file_path VARCHAR(255) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    mime_type VARCHAR(80) NOT NULL,
    format_check_passed BOOLEAN NOT NULL DEFAULT FALSE,
    details_matched BOOLEAN NOT NULL DEFAULT FALSE,
    verification_status ENUM('PENDING_VERIFICATION', 'CHECKS_PASSED_PENDING_REVIEW', 'REJECTED')
        NOT NULL DEFAULT 'PENDING_VERIFICATION',
    check_summary VARCHAR(500) NULL,
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_farmer_docs_farmer FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE,
    INDEX idx_farmer_docs_farmer (farmer_id)
) ENGINE=InnoDB;

-- 5. Crop categories lookup table
CREATE TABLE IF NOT EXISTS crop_categories (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    description VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- 6. Crop listings uploaded by farmers
CREATE TABLE IF NOT EXISTS crop_listings (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    farmer_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    crop_name VARCHAR(120) NOT NULL,
    variety VARCHAR(100) NULL,
    quantity_available DECIMAL(12, 2) NOT NULL,
    unit ENUM('kg', 'quintal', 'tonne') NOT NULL DEFAULT 'kg',
    price_per_unit DECIMAL(12, 2) NOT NULL,
    harvest_date DATE NOT NULL,
    expected_availability_date DATE NULL,
    cultivation_type ENUM('ORGANIC', 'CONVENTIONAL') NOT NULL DEFAULT 'CONVENTIONAL',
    description TEXT NULL,
    pickup_address VARCHAR(255) NOT NULL,
    contact_phone VARCHAR(20) NOT NULL,
    latitude DECIMAL(10, 7) NULL,
    longitude DECIMAL(10, 7) NULL,
    status ENUM('AVAILABLE', 'SOLD', 'ARCHIVED') NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_listings_farmer FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE,
    CONSTRAINT fk_listings_category FOREIGN KEY (category_id) REFERENCES crop_categories(id),
    INDEX idx_listings_crop_name (crop_name),
    INDEX idx_listings_status (status),
    INDEX idx_listings_price (price_per_unit),
    INDEX idx_listings_category (category_id)
) ENGINE=InnoDB;

-- 7. Multiple photos and videos per crop listing
CREATE TABLE IF NOT EXISTS crop_media (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    crop_listing_id BIGINT NOT NULL,
    media_type ENUM('IMAGE', 'VIDEO') NOT NULL DEFAULT 'IMAGE',
    media_url VARCHAR(500) NOT NULL,
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_crop_media_listing FOREIGN KEY (crop_listing_id) REFERENCES crop_listings(id) ON DELETE CASCADE,
    INDEX idx_crop_media_listing (crop_listing_id)
) ENGINE=InnoDB;

-- 8. Direct customer enquiries to farmers
CREATE TABLE IF NOT EXISTS enquiries (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    farmer_id BIGINT NOT NULL,
    crop_listing_id BIGINT NOT NULL,
    requested_quantity DECIMAL(12, 2) NOT NULL,
    offered_price_per_unit DECIMAL(12, 2) NULL,
    message TEXT NOT NULL,
    status ENUM('PENDING', 'ACCEPTED', 'REJECTED', 'CLOSED') NOT NULL DEFAULT 'PENDING',
    farmer_reply VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_enquiries_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CONSTRAINT fk_enquiries_farmer FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE,
    CONSTRAINT fk_enquiries_listing FOREIGN KEY (crop_listing_id) REFERENCES crop_listings(id) ON DELETE CASCADE,
    INDEX idx_enquiries_farmer (farmer_id),
    INDEX idx_enquiries_customer (customer_id)
) ENGINE=InnoDB;

-- 9. Direct pickup / coordination orders (no online payment gateway)
CREATE TABLE IF NOT EXISTS orders (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    farmer_id BIGINT NOT NULL,
    total_amount DECIMAL(14, 2) NOT NULL,
    pickup_notes VARCHAR(500) NULL,
    delivery_address VARCHAR(255) NOT NULL,
    status ENUM('PENDING', 'CONFIRMED', 'READY_FOR_PICKUP', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_orders_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CONSTRAINT fk_orders_farmer FOREIGN KEY (farmer_id) REFERENCES farmers(id) ON DELETE CASCADE,
    INDEX idx_orders_customer (customer_id),
    INDEX idx_orders_farmer (farmer_id),
    INDEX idx_orders_status (status)
) ENGINE=InnoDB;

-- 10. Order line items linking orders to crop listings
CREATE TABLE IF NOT EXISTS order_items (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    order_id BIGINT NOT NULL,
    crop_listing_id BIGINT NOT NULL,
    quantity DECIMAL(12, 2) NOT NULL,
    unit_price DECIMAL(12, 2) NOT NULL,
    subtotal DECIMAL(14, 2) NOT NULL,
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_listing FOREIGN KEY (crop_listing_id) REFERENCES crop_listings(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 11. Historical & regional mandi price observations (explicitly tagged demo vs verified)
CREATE TABLE IF NOT EXISTS market_prices (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    crop_name VARCHAR(120) NOT NULL,
    market_name VARCHAR(120) NOT NULL,
    state VARCHAR(80) NOT NULL,
    min_price DECIMAL(12, 2) NOT NULL,
    max_price DECIMAL(12, 2) NOT NULL,
    avg_price DECIMAL(12, 2) NOT NULL,
    unit VARCHAR(20) NOT NULL DEFAULT 'quintal',
    price_date DATE NOT NULL,
    data_source VARCHAR(150) NOT NULL,
    is_demo_data BOOLEAN NOT NULL DEFAULT TRUE,
    last_updated TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_market_prices_crop (crop_name),
    INDEX idx_market_prices_date (price_date)
) ENGINE=InnoDB;

-- 12. Crop demand tracking (separating actual search/enquiry demand vs indicative estimates)
CREATE TABLE IF NOT EXISTS crop_demand (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    crop_name VARCHAR(120) NOT NULL,
    state VARCHAR(80) NOT NULL,
    search_count BIGINT NOT NULL DEFAULT 0,
    enquiry_count BIGINT NOT NULL DEFAULT 0,
    order_quantity_total DECIMAL(14, 2) NOT NULL DEFAULT 0.00,
    estimated_seasonal_demand_score INT NOT NULL DEFAULT 50,
    period_label VARCHAR(40) NOT NULL,
    is_estimated_baseline BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_crop_demand_crop (crop_name)
) ENGINE=InnoDB;

-- 13. Customer favourite crops
CREATE TABLE IF NOT EXISTS favourites (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    customer_id BIGINT NOT NULL,
    crop_listing_id BIGINT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_favourites_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CONSTRAINT fk_favourites_listing FOREIGN KEY (crop_listing_id) REFERENCES crop_listings(id) ON DELETE CASCADE,
    UNIQUE KEY uq_favourite_customer_crop (customer_id, crop_listing_id)
) ENGINE=InnoDB;

-- 14. Voice command audit logs (text command only; never stores raw audio)
CREATE TABLE IF NOT EXISTS voice_command_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL,
    user_role VARCHAR(20) NOT NULL DEFAULT 'GUEST',
    transcript_text VARCHAR(300) NOT NULL,
    matched_intent VARCHAR(80) NOT NULL,
    executed BOOLEAN NOT NULL DEFAULT TRUE,
    language_code VARCHAR(10) NOT NULL DEFAULT 'en-IN',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_voice_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_voice_logs_user (user_id)
) ENGINE=InnoDB;

-- 15. Multilingual AI voice assistant conversation history
CREATE TABLE IF NOT EXISTS assistant_conversations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NULL,
    conversation_id VARCHAR(64) NOT NULL,
    message TEXT NOT NULL,
    response TEXT NOT NULL,
    language VARCHAR(16) NOT NULL,
    action VARCHAR(64) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_assistant_conv_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_assistant_conv_id (conversation_id, created_at),
    INDEX idx_assistant_conv_user (user_id, created_at)
) ENGINE=InnoDB;
