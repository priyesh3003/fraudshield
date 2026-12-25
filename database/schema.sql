CREATE DATABASE IF NOT EXISTS fraudshield_db;
USE fraudshield_db;

CREATE TABLE IF NOT EXISTS accounts (
    account_id BIGINT PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    account_status ENUM('ACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
    transaction_id BIGINT AUTO_INCREMENT PRIMARY KEY,
    account_id BIGINT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    transaction_type VARCHAR(30) NOT NULL,
    location VARCHAR(100) NOT NULL,
    device_id VARCHAR(100) NOT NULL,
    risk_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
    risk_level ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'LOW',
    transaction_status ENUM('ANALYSED', 'ANALYSIS_FAILED') NOT NULL DEFAULT 'ANALYSED',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_transactions_account FOREIGN KEY (account_id)
        REFERENCES accounts(account_id),
    CONSTRAINT chk_amount_positive CHECK (amount > 0),
    CONSTRAINT chk_risk_score CHECK (risk_score <= 100),
    INDEX idx_transactions_account_time (account_id, created_at),
    INDEX idx_transactions_risk_time (risk_level, created_at)
);

INSERT IGNORE INTO accounts (account_id, customer_name) VALUES
(1001, 'Demo Customer One'),
(1002, 'Demo Customer Two');
