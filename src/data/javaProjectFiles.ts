export interface ProjectFile {
  path: string;
  fileName: string;
  category: 'Database' | 'Config' | 'Model' | 'Exception' | 'DAO' | 'Service' | 'App' | 'Spring Boot' | 'Frontend' | 'Docs';
  language: string;
  summary: string;
  content: string;
}

export const JAVA_PROJECT_FILES: ProjectFile[] = [
  {
    path: 'database/schema.sql',
    fileName: 'schema.sql',
    category: 'Database',
    language: 'sql',
    summary: 'Creates the MySQL database, accounts and transactions tables, and inserts 4 simulated demo accounts.',
    content: `-- ========================================================
-- ATM Simulation System Using Java - Updated MySQL Schema
-- Supports New Account Registration + BCrypt PIN Hashing
-- ========================================================

CREATE DATABASE IF NOT EXISTS atm_simulation_db;
USE atm_simulation_db;

-- Drop old tables if resetting the demo database
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS accounts;

-- 1. Accounts Table (Updated with Customer Registration & BCrypt Hash)
CREATE TABLE accounts (
    account_number   VARCHAR(20)    PRIMARY KEY,
    card_number      VARCHAR(16)    NOT NULL UNIQUE,
    holder_name      VARCHAR(100)   NOT NULL,
    mobile_number    VARCHAR(15)    NOT NULL UNIQUE,
    email            VARCHAR(120)   NOT NULL UNIQUE,
    address          VARCHAR(255)   NOT NULL,
    date_of_birth    DATE           NOT NULL,
    account_type     VARCHAR(20)    NOT NULL DEFAULT 'Savings',
    branch           VARCHAR(100)   NOT NULL,
    ifsc_code        VARCHAR(15)    NOT NULL,
    pin_hash         VARCHAR(100)   NOT NULL, -- Stores BCrypt encrypted PIN ($2a$10$...)
    balance          DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
    daily_limit      DECIMAL(12, 2) NOT NULL DEFAULT 50000.00,
    failed_attempts  INT            NOT NULL DEFAULT 0,
    is_locked        BOOLEAN        NOT NULL DEFAULT FALSE,
    created_at       TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_balance_non_negative CHECK (balance >= 0)
);

-- 2. Upgrade Script (if migrating an existing table without dropping data)
-- ALTER TABLE accounts
--   ADD COLUMN mobile_number VARCHAR(15) UNIQUE AFTER holder_name,
--   ADD COLUMN email VARCHAR(120) UNIQUE AFTER mobile_number,
--   ADD COLUMN address VARCHAR(255) AFTER email,
--   ADD COLUMN date_of_birth DATE AFTER address,
--   CHANGE COLUMN pin_code pin_hash VARCHAR(100) NOT NULL;

-- 3. Transactions Table
CREATE TABLE transactions (
    id                    INT            AUTO_INCREMENT PRIMARY KEY,
    reference_id          VARCHAR(20)    NOT NULL UNIQUE,
    account_number        VARCHAR(20)    NOT NULL,
    tx_type               ENUM('DEPOSIT', 'WITHDRAWAL', 'TRANSFER_OUT', 'TRANSFER_IN') NOT NULL,
    amount                DECIMAL(12, 2) NOT NULL,
    balance_after         DECIMAL(12, 2) NOT NULL,
    counterparty_account  VARCHAR(20)    NULL,
    description           VARCHAR(160)   NOT NULL,
    created_at            TIMESTAMP      DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_tx_account FOREIGN KEY (account_number)
        REFERENCES accounts(account_number) ON DELETE CASCADE,
    INDEX idx_tx_account_date (account_number, created_at DESC)
);

-- 4. Simulated Demo Accounts (BCrypt hash shown for PIN '1234' / replace via Spring Boot signup)
INSERT INTO accounts (
    account_number, card_number, holder_name, mobile_number, email, address,
    date_of_birth, account_type, branch, ifsc_code, pin_hash, balance, daily_limit
)
VALUES
('1001002001', '4532891024814821', 'Aarav Sharma',   '9876543210', 'aarav.sharma@example.com',   '42 Church Street, Bengaluru',     '2002-05-14', 'Savings', 'MG Road Branch, Bengaluru',     'HRZN0001042', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',  48500.00,  50000.00),
('1001002002', '4532891037649104', 'Priya Nair',     '9845012345', 'priya.nair@example.com',     '18 100 Feet Road, Bengaluru',     '2003-09-22', 'Student', 'Indiranagar Branch, Bengaluru', 'HRZN0001085', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',  19250.00,  25000.00);

-- 5. Initial Sample Transactions
INSERT INTO transactions (reference_id, account_number, tx_type, amount, balance_after, counterparty_account, description)
VALUES
('ATM9841201', '1001002001', 'DEPOSIT',      25000.00, 54000.00, NULL,         'Monthly stipend deposit'),
('ATM9841248', '1001002001', 'WITHDRAWAL',    3500.00, 50500.00, NULL,         'ATM cash withdrawal'),
('ATM9841302', '1001002001', 'TRANSFER_OUT',  2000.00, 48500.00, '1001002002', 'Project textbook split');

-- Verification Queries
SELECT account_number, holder_name, mobile_number, email, balance, created_at FROM accounts;
SELECT * FROM transactions ORDER BY created_at DESC LIMIT 10;`,
  },
  {
    path: 'src/com/atm/config/DatabaseConnection.java',
    fileName: 'DatabaseConnection.java',
    category: 'Config',
    language: 'java',
    summary: 'Manages JDBC connectivity to MySQL using DriverManager.',
    content: `package com.atm.config;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

/**
 * Provides JDBC connections to the local MySQL database.
 * Update DB_USER and DB_PASSWORD to match your MySQL installation.
 */
public class DatabaseConnection {

    private static final String DB_URL =
        "jdbc:mysql://localhost:3306/atm_simulation_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true";
    private static final String DB_USER = "root";
    private static final String DB_PASSWORD = "your_mysql_password";

    static {
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            System.err.println("MySQL JDBC Driver not found. Add mysql-connector-j JAR to lib/.");
        }
    }

    public static Connection getConnection() throws SQLException {
        return DriverManager.getConnection(DB_URL, DB_USER, DB_PASSWORD);
    }
}`,
  },
  {
    path: 'src/com/atm/model/Account.java',
    fileName: 'Account.java',
    category: 'Model',
    language: 'java',
    summary: 'Represents a bank account entity using encapsulation (private fields, getters/setters).',
    content: `package com.atm.model;

/**
 * Model class representing an ATM bank account.
 */
public class Account {
    private String accountNumber;
    private String cardNumber;
    private String holderName;
    private String accountType;
    private String branch;
    private String ifscCode;
    private String pinCode;
    private double balance;
    private double dailyLimit;
    private int failedAttempts;
    private boolean locked;

    public Account(String accountNumber, String cardNumber, String holderName,
                   String accountType, String branch, String ifscCode,
                   String pinCode, double balance, double dailyLimit,
                   int failedAttempts, boolean locked) {
        this.accountNumber = accountNumber;
        this.cardNumber = cardNumber;
        this.holderName = holderName;
        this.accountType = accountType;
        this.branch = branch;
        this.ifscCode = ifscCode;
        this.pinCode = pinCode;
        this.balance = balance;
        this.dailyLimit = dailyLimit;
        this.failedAttempts = failedAttempts;
        this.locked = locked;
    }

    public String getAccountNumber() { return accountNumber; }
    public String getCardNumber() { return cardNumber; }
    public String getHolderName() { return holderName; }
    public String getAccountType() { return accountType; }
    public String getBranch() { return branch; }
    public String getIfscCode() { return ifscCode; }
    public String getPinCode() { return pinCode; }
    public double getBalance() { return balance; }
    public double getDailyLimit() { return dailyLimit; }
    public int getFailedAttempts() { return failedAttempts; }
    public boolean isLocked() { return locked; }

    public void setPinCode(String pinCode) { this.pinCode = pinCode; }
    public void setBalance(double balance) { this.balance = balance; }
    public void setFailedAttempts(int failedAttempts) { this.failedAttempts = failedAttempts; }
    public void setLocked(boolean locked) { this.locked = locked; }

    public String getMaskedCard() {
        if (cardNumber == null || cardNumber.length() < 4) return "****";
        return "**** **** **** " + cardNumber.substring(cardNumber.length() - 4);
    }
}`,
  },
  {
    path: 'src/com/atm/model/Transaction.java',
    fileName: 'Transaction.java',
    category: 'Model',
    language: 'java',
    summary: 'Represents a single deposit, withdrawal, or transfer record.',
    content: `package com.atm.model;

import java.sql.Timestamp;

/**
 * Model class representing an ATM transaction entry.
 */
public class Transaction {
    private int id;
    private String referenceId;
    private String accountNumber;
    private String type; // DEPOSIT, WITHDRAWAL, TRANSFER_OUT, TRANSFER_IN
    private double amount;
    private double balanceAfter;
    private String counterpartyAccount;
    private String description;
    private Timestamp createdAt;

    public Transaction(int id, String referenceId, String accountNumber, String type,
                       double amount, double balanceAfter, String counterpartyAccount,
                       String description, Timestamp createdAt) {
        this.id = id;
        this.referenceId = referenceId;
        this.accountNumber = accountNumber;
        this.type = type;
        this.amount = amount;
        this.balanceAfter = balanceAfter;
        this.counterpartyAccount = counterpartyAccount;
        this.description = description;
        this.createdAt = createdAt;
    }

    public int getId() { return id; }
    public String getReferenceId() { return referenceId; }
    public String getAccountNumber() { return accountNumber; }
    public String getType() { return type; }
    public double getAmount() { return amount; }
    public double getBalanceAfter() { return balanceAfter; }
    public String getCounterpartyAccount() { return counterpartyAccount; }
    public String getDescription() { return description; }
    public Timestamp getCreatedAt() { return createdAt; }
}`,
  },
  {
    path: 'src/com/atm/exception/InsufficientBalanceException.java',
    fileName: 'InsufficientBalanceException.java',
    category: 'Exception',
    language: 'java',
    summary: 'Custom checked exception thrown when a withdrawal or transfer exceeds balance.',
    content: `package com.atm.exception;

public class InsufficientBalanceException extends Exception {
    public InsufficientBalanceException(String message) {
        super(message);
    }
}`,
  },
  {
    path: 'src/com/atm/exception/InvalidAmountException.java',
    fileName: 'InvalidAmountException.java',
    category: 'Exception',
    language: 'java',
    summary: 'Custom checked exception for negative amounts, non-multiples of 100, or limit errors.',
    content: `package com.atm.exception;

public class InvalidAmountException extends Exception {
    public InvalidAmountException(String message) {
        super(message);
    }
}`,
  },
  {
    path: 'src/com/atm/exception/AuthenticationException.java',
    fileName: 'AuthenticationException.java',
    category: 'Exception',
    language: 'java',
    summary: 'Custom checked exception for invalid card/account number, wrong PIN, or locked card.',
    content: `package com.atm.exception;

public class AuthenticationException extends Exception {
    public AuthenticationException(String message) {
        super(message);
    }
}`,
  },
  {
    path: 'src/com/atm/dao/AccountDAO.java',
    fileName: 'AccountDAO.java',
    category: 'DAO',
    language: 'java',
    summary: 'Executes parameterized SQL queries (PreparedStatement) for account lookup, balance, PIN, and lockout updates.',
    content: `package com.atm.dao;

import com.atm.model.Account;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * Data Access Object (DAO) for the accounts table.
 * Always uses PreparedStatement to prevent SQL injection.
 */
public class AccountDAO {

    public Account findByIdentifier(Connection conn, String identifier) throws SQLException {
        String sql = "SELECT * FROM accounts WHERE account_number = ? OR card_number = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, identifier);
            ps.setString(2, identifier);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs);
                }
            }
        }
        return null;
    }

    public Account findByAccountNumberForUpdate(Connection conn, String accountNumber) throws SQLException {
        String sql = "SELECT * FROM accounts WHERE account_number = ? FOR UPDATE";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, accountNumber);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return mapRow(rs);
                }
            }
        }
        return null;
    }

    public void updateBalance(Connection conn, String accountNumber, double newBalance) throws SQLException {
        String sql = "UPDATE accounts SET balance = ? WHERE account_number = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setDouble(1, newBalance);
            ps.setString(2, accountNumber);
            ps.executeUpdate();
        }
    }

    public void updatePin(Connection conn, String accountNumber, String newPin) throws SQLException {
        String sql = "UPDATE accounts SET pin_code = ? WHERE account_number = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, newPin);
            ps.setString(2, accountNumber);
            ps.executeUpdate();
        }
    }

    public void updateLockStatus(Connection conn, String accountNumber, int attempts, boolean locked) throws SQLException {
        String sql = "UPDATE accounts SET failed_attempts = ?, is_locked = ? WHERE account_number = ?";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, attempts);
            ps.setBoolean(2, locked);
            ps.setString(3, accountNumber);
            ps.executeUpdate();
        }
    }

    private Account mapRow(ResultSet rs) throws SQLException {
        return new Account(
            rs.getString("account_number"),
            rs.getString("card_number"),
            rs.getString("holder_name"),
            rs.getString("account_type"),
            rs.getString("branch"),
            rs.getString("ifsc_code"),
            rs.getString("pin_code"),
            rs.getDouble("balance"),
            rs.getDouble("daily_limit"),
            rs.getInt("failed_attempts"),
            rs.getBoolean("is_locked")
        );
    }
}`,
  },
  {
    path: 'src/com/atm/dao/TransactionDAO.java',
    fileName: 'TransactionDAO.java',
    category: 'DAO',
    language: 'java',
    summary: 'Inserts new transactions and retrieves mini statements and daily withdrawal totals.',
    content: `package com.atm.dao;

import com.atm.model.Transaction;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * Data Access Object (DAO) for the transactions table.
 */
public class TransactionDAO {

    public void recordTransaction(Connection conn, String referenceId, String accountNumber,
                                  String txType, double amount, double balanceAfter,
                                  String counterpartyAccount, String description) throws SQLException {
        String sql = "INSERT INTO transactions "
                   + "(reference_id, account_number, tx_type, amount, balance_after, counterparty_account, description) "
                   + "VALUES (?, ?, ?, ?, ?, ?, ?)";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, referenceId);
            ps.setString(2, accountNumber);
            ps.setString(3, txType);
            ps.setDouble(4, amount);
            ps.setDouble(5, balanceAfter);
            ps.setString(6, counterpartyAccount);
            ps.setString(7, description);
            ps.executeUpdate();
        }
    }

    public List<Transaction> getMiniStatement(Connection conn, String accountNumber, int limit) throws SQLException {
        String sql = "SELECT * FROM transactions WHERE account_number = ? "
                   + "ORDER BY created_at DESC, id DESC LIMIT ?";
        List<Transaction> list = new ArrayList<>();
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, accountNumber);
            ps.setInt(2, limit);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    list.add(new Transaction(
                        rs.getInt("id"),
                        rs.getString("reference_id"),
                        rs.getString("account_number"),
                        rs.getString("tx_type"),
                        rs.getDouble("amount"),
                        rs.getDouble("balance_after"),
                        rs.getString("counterparty_account"),
                        rs.getString("description"),
                        rs.getTimestamp("created_at")
                    ));
                }
            }
        }
        return list;
    }

    public double getTodayWithdrawnAmount(Connection conn, String accountNumber) throws SQLException {
        String sql = "SELECT COALESCE(SUM(amount), 0) AS total "
                   + "FROM transactions "
                   + "WHERE account_number = ? AND tx_type = 'WITHDRAWAL' "
                   + "AND DATE(created_at) = CURDATE()";
        try (PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, accountNumber);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return rs.getDouble("total");
                }
            }
        }
        return 0.0;
    }
}`,
  },
  {
    path: 'src/com/atm/service/ATMService.java',
    fileName: 'ATMService.java',
    category: 'Service',
    language: 'java',
    summary: 'Core business logic layer: login lockout, deposit, withdrawal, atomic money transfer, PIN change, and mini statement.',
    content: `package com.atm.service;

import com.atm.config.DatabaseConnection;
import com.atm.dao.AccountDAO;
import com.atm.dao.TransactionDAO;
import com.atm.exception.AuthenticationException;
import com.atm.exception.InsufficientBalanceException;
import com.atm.exception.InvalidAmountException;
import com.atm.model.Account;
import com.atm.model.Transaction;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.List;
import java.util.Random;

/**
 * Service layer containing all ATM banking rules and JDBC transactions.
 */
public class ATMService {

    private static final int MAX_FAILED_ATTEMPTS = 3;
    private static final double MIN_DEPOSIT = 100.0;
    private static final double MAX_DEPOSIT = 100000.0;

    private final AccountDAO accountDAO = new AccountDAO();
    private final TransactionDAO transactionDAO = new TransactionDAO();
    private final Random random = new Random();

    private String generateReferenceId() {
        return "ATM" + (1000000 + random.nextInt(9000000));
    }

    // 1. User Login with 3-Attempt Lockout
    public Account login(String identifier, String pin)
            throws AuthenticationException, SQLException {
        if (identifier == null || identifier.isBlank()) {
            throw new AuthenticationException("Account or card number is required.");
        }
        if (pin == null || !pin.matches("\\\\d{4}")) {
            throw new AuthenticationException("PIN must be exactly 4 digits.");
        }

        try (Connection conn = DatabaseConnection.getConnection()) {
            Account account = accountDAO.findByIdentifier(conn, identifier.trim());
            if (account == null) {
                throw new AuthenticationException("Account not found.");
            }
            if (account.isLocked()) {
                throw new AuthenticationException("Card is locked due to 3 incorrect PIN attempts.");
            }

            if (!account.getPinCode().equals(pin.trim())) {
                int attempts = account.getFailedAttempts() + 1;
                boolean locked = attempts >= MAX_FAILED_ATTEMPTS;
                accountDAO.updateLockStatus(conn, account.getAccountNumber(), attempts, locked);
                throw new AuthenticationException(
                    locked
                        ? "Incorrect PIN. Card is now locked."
                        : "Incorrect PIN. Attempts remaining: " + (MAX_FAILED_ATTEMPTS - attempts)
                );
            }

            accountDAO.updateLockStatus(conn, account.getAccountNumber(), 0, false);
            account.setFailedAttempts(0);
            return account;
        }
    }

    // 2. Check Balance
    public double checkBalance(String accountNumber) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection()) {
            Account acc = accountDAO.findByIdentifier(conn, accountNumber);
            if (acc == null) {
                throw new SQLException("Account not found: " + accountNumber);
            }
            return acc.getBalance();
        }
    }

    // 3. Cash Deposit (Transactional)
    public double deposit(String accountNumber, double amount, String note)
            throws InvalidAmountException, SQLException {
        if (amount < MIN_DEPOSIT || amount > MAX_DEPOSIT) {
            throw new InvalidAmountException(
                "Deposit must be between Rs. 100 and Rs. 1,00,000."
            );
        }

        try (Connection conn = DatabaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Account acc = accountDAO.findByAccountNumberForUpdate(conn, accountNumber);
                double newBalance = acc.getBalance() + amount;
                accountDAO.updateBalance(conn, accountNumber, newBalance);
                transactionDAO.recordTransaction(
                    conn,
                    generateReferenceId(),
                    accountNumber,
                    "DEPOSIT",
                    amount,
                    newBalance,
                    null,
                    (note == null || note.isBlank()) ? "ATM cash deposit" : note.trim()
                );
                conn.commit();
                return newBalance;
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    // 4. Cash Withdrawal (Validates balance, Rs.100 multiples & daily limit)
    public double withdraw(String accountNumber, double amount, String note)
            throws InvalidAmountException, InsufficientBalanceException, SQLException {
        if (amount <= 0 || amount % 100 != 0) {
            throw new InvalidAmountException("Amount must be a positive multiple of Rs. 100.");
        }

        try (Connection conn = DatabaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Account acc = accountDAO.findByAccountNumberForUpdate(conn, accountNumber);
                if (amount > acc.getBalance()) {
                    throw new InsufficientBalanceException(
                        "Insufficient balance. Available: Rs. " + String.format("%.2f", acc.getBalance())
                    );
                }

                double withdrawnToday = transactionDAO.getTodayWithdrawnAmount(conn, accountNumber);
                if (withdrawnToday + amount > acc.getDailyLimit()) {
                    throw new InvalidAmountException(
                        "Daily withdrawal limit exceeded. Remaining today: Rs. "
                        + String.format("%.2f", Math.max(0, acc.getDailyLimit() - withdrawnToday))
                    );
                }

                double newBalance = acc.getBalance() - amount;
                accountDAO.updateBalance(conn, accountNumber, newBalance);
                transactionDAO.recordTransaction(
                    conn,
                    generateReferenceId(),
                    accountNumber,
                    "WITHDRAWAL",
                    amount,
                    newBalance,
                    null,
                    (note == null || note.isBlank()) ? "ATM cash withdrawal" : note.trim()
                );
                conn.commit();
                return newBalance;
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    // 5. Atomic Money Transfer between Demo Accounts
    public double transfer(String senderAccNo, String recipientAccNo, double amount, String note)
            throws InvalidAmountException, InsufficientBalanceException, SQLException {
        if (senderAccNo.equals(recipientAccNo)) {
            throw new InvalidAmountException("Cannot transfer to your own account.");
        }
        if (amount < 1) {
            throw new InvalidAmountException("Minimum transfer amount is Rs. 1.00.");
        }

        try (Connection conn = DatabaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            try {
                Account sender = accountDAO.findByAccountNumberForUpdate(conn, senderAccNo);
                Account recipient = accountDAO.findByAccountNumberForUpdate(conn, recipientAccNo);

                if (recipient == null) {
                    throw new InvalidAmountException("Recipient account not found: " + recipientAccNo);
                }
                if (amount > sender.getBalance()) {
                    throw new InsufficientBalanceException(
                        "Insufficient balance for transfer. Available: Rs. " + String.format("%.2f", sender.getBalance())
                    );
                }

                double senderNewBalance = sender.getBalance() - amount;
                double recipientNewBalance = recipient.getBalance() + amount;
                String ref = generateReferenceId();
                String remark = (note == null || note.isBlank()) ? "Account transfer" : note.trim();

                accountDAO.updateBalance(conn, senderAccNo, senderNewBalance);
                accountDAO.updateBalance(conn, recipientAccNo, recipientNewBalance);

                transactionDAO.recordTransaction(conn, ref, senderAccNo, "TRANSFER_OUT", amount, senderNewBalance, recipientAccNo, remark);
                transactionDAO.recordTransaction(conn, ref + "R", recipientAccNo, "TRANSFER_IN", amount, recipientNewBalance, senderAccNo, remark);

                conn.commit();
                return senderNewBalance;
            } catch (Exception e) {
                conn.rollback();
                throw e;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    // 6. Change PIN
    public void changePin(String accountNumber, String currentPin, String newPin)
            throws AuthenticationException, InvalidAmountException, SQLException {
        if (newPin == null || !newPin.matches("\\\\d{4}")) {
            throw new InvalidAmountException("New PIN must be exactly 4 numeric digits.");
        }
        if (newPin.equals(currentPin)) {
            throw new InvalidAmountException("New PIN must be different from current PIN.");
        }

        try (Connection conn = DatabaseConnection.getConnection()) {
            Account acc = accountDAO.findByIdentifier(conn, accountNumber);
            if (acc == null || !acc.getPinCode().equals(currentPin)) {
                throw new AuthenticationException("Current PIN is incorrect.");
            }
            accountDAO.updatePin(conn, accountNumber, newPin);
        }
    }

    // 7. Mini Statement
    public List<Transaction> getMiniStatement(String accountNumber, int limit) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection()) {
            return transactionDAO.getMiniStatement(conn, accountNumber, limit);
        }
    }
}`,
  },
  {
    path: 'src/com/atm/ATMApplication.java',
    fileName: 'ATMApplication.java',
    category: 'App',
    language: 'java',
    summary: 'Beginner-friendly interactive console application demonstrating loops, switch-case menus, and exception handling.',
    content: `package com.atm;

import com.atm.exception.AuthenticationException;
import com.atm.exception.InsufficientBalanceException;
import com.atm.exception.InvalidAmountException;
import com.atm.model.Account;
import com.atm.model.Transaction;
import com.atm.service.ATMService;

import java.sql.SQLException;
import java.util.List;
import java.util.Scanner;

/**
 * Console entry point for ATM Simulation System Using Java.
 * Ideal for college mini-project viva demonstration.
 */
public class ATMApplication {

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        ATMService atmService = new ATMService();

        System.out.println("========================================");
        System.out.println("   HORIZON BANK - ATM SIMULATION SYSTEM ");
        System.out.println("========================================");

        while (true) {
            System.out.print("\\nEnter Account/Card Number (or 'exit'): ");
            String identifier = scanner.nextLine().trim();
            if (identifier.equalsIgnoreCase("exit")) {
                System.out.println("Thank you for using Horizon Bank ATM.");
                break;
            }

            System.out.print("Enter 4-Digit PIN: ");
            String pin = scanner.nextLine().trim();

            try {
                Account activeAccount = atmService.login(identifier, pin);
                System.out.println("\\nWelcome, " + activeAccount.getHolderName() + "!");
                runSessionMenu(scanner, atmService, activeAccount);
            } catch (AuthenticationException e) {
                System.out.println("Login Failed: " + e.getMessage());
            } catch (SQLException e) {
                System.out.println("Database Error: " + e.getMessage());
            }
        }
        scanner.close();
    }

    private static void runSessionMenu(Scanner scanner, ATMService atmService, Account account) {
        boolean loggedIn = true;

        while (loggedIn) {
            System.out.println("\\n--- ATM MENU ---");
            System.out.println("1. Check Balance");
            System.out.println("2. Cash Deposit");
            System.out.println("3. Cash Withdrawal");
            System.out.println("4. Money Transfer");
            System.out.println("5. Change PIN");
            System.out.println("6. Mini Statement");
            System.out.println("7. Logout");
            System.out.print("Choose option (1-7): ");

            String choice = scanner.nextLine().trim();

            try {
                switch (choice) {
                    case "1" -> {
                        double bal = atmService.checkBalance(account.getAccountNumber());
                        System.out.printf("Available Balance: Rs. %.2f%n", bal);
                    }
                    case "2" -> {
                        System.out.print("Enter deposit amount (Rs.): ");
                        double amt = Double.parseDouble(scanner.nextLine().trim());
                        double newBal = atmService.deposit(account.getAccountNumber(), amt, "Console deposit");
                        System.out.printf("Deposit successful! Updated Balance: Rs. %.2f%n", newBal);
                    }
                    case "3" -> {
                        System.out.print("Enter withdrawal amount (multiples of 100): ");
                        double amt = Double.parseDouble(scanner.nextLine().trim());
                        double newBal = atmService.withdraw(account.getAccountNumber(), amt, "Console withdrawal");
                        System.out.printf("Please collect your cash. Remaining Balance: Rs. %.2f%n", newBal);
                    }
                    case "4" -> {
                        System.out.print("Enter recipient account number: ");
                        String recipient = scanner.nextLine().trim();
                        System.out.print("Enter transfer amount (Rs.): ");
                        double amt = Double.parseDouble(scanner.nextLine().trim());
                        double newBal = atmService.transfer(account.getAccountNumber(), recipient, amt, "Console transfer");
                        System.out.printf("Transfer successful! Remaining Balance: Rs. %.2f%n", newBal);
                    }
                    case "5" -> {
                        System.out.print("Enter current PIN: ");
                        String oldPin = scanner.nextLine().trim();
                        System.out.print("Enter new 4-digit PIN: ");
                        String newPin = scanner.nextLine().trim();
                        atmService.changePin(account.getAccountNumber(), oldPin, newPin);
                        System.out.println("PIN updated successfully!");
                    }
                    case "6" -> {
                        List<Transaction> txs = atmService.getMiniStatement(account.getAccountNumber(), 10);
                        System.out.println("\\n--- MINI STATEMENT ---");
                        if (txs.isEmpty()) {
                            System.out.println("No transactions found.");
                        } else {
                            for (Transaction tx : txs) {
                                System.out.printf("%s | %-12s | Rs. %9.2f | Bal: Rs. %9.2f | %s%n",
                                    tx.getReferenceId(), tx.getType(), tx.getAmount(), tx.getBalanceAfter(), tx.getDescription());
                            }
                        }
                    }
                    case "7" -> {
                        loggedIn = false;
                        System.out.println("Logged out safely. Please take your card.");
                    }
                    default -> System.out.println("Invalid option. Please enter a number between 1 and 7.");
                }
            } catch (NumberFormatException e) {
                System.out.println("Input Error: Please enter a valid numeric amount.");
            } catch (InvalidAmountException | InsufficientBalanceException | AuthenticationException e) {
                System.out.println("Transaction Declined: " + e.getMessage());
            } catch (SQLException e) {
                System.out.println("Database Error: " + e.getMessage());
            }
        }
    }
}`,
  },
  {
    path: 'src/com/atm/ATMServer.java',
    fileName: 'ATMServer.java',
    category: 'App',
    language: 'java',
    summary: 'Lightweight built-in Java HTTP REST server connecting HTML/CSS/JS frontend directly to ATMService + MySQL (no Spring Boot required).',
    content: `package com.atm;

import com.atm.model.Account;
import com.atm.model.Transaction;
import com.atm.service.ATMService;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Optional built-in HTTP server (JDK standard library) exposing REST endpoints
 * at http://localhost:8080/api/* for connecting an HTML/CSS/JS frontend to MySQL.
 */
public class ATMServer {

    private static final ATMService service = new ATMService();

    public static void main(String[] args) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(8080), 0);

        server.createContext("/api/login", ex -> handlePost(ex, body -> {
            Account acc = service.login(body.get("identifier"), body.get("pin"));
            return String.format(
                "{\\"ok\\":true,\\"accountNumber\\":\\"%s\\",\\"holderName\\":\\"%s\\",\\"maskedCard\\":\\"%s\\",\\"balance\\":%.2f}",
                acc.getAccountNumber(), escape(acc.getHolderName()), acc.getMaskedCard(), acc.getBalance()
            );
        }));

        server.createContext("/api/balance", ex -> handlePost(ex, body -> {
            double balance = service.checkBalance(body.get("accountNumber"));
            return String.format("{\\"ok\\":true,\\"balance\\":%.2f}", balance);
        }));

        server.createContext("/api/deposit", ex -> handlePost(ex, body -> {
            double amount = Double.parseDouble(body.get("amount"));
            double newBal = service.deposit(body.get("accountNumber"), amount, body.get("note"));
            return String.format("{\\"ok\\":true,\\"balance\\":%.2f}", newBal);
        }));

        server.createContext("/api/withdraw", ex -> handlePost(ex, body -> {
            double amount = Double.parseDouble(body.get("amount"));
            double newBal = service.withdraw(body.get("accountNumber"), amount, body.get("note"));
            return String.format("{\\"ok\\":true,\\"balance\\":%.2f}", newBal);
        }));

        server.createContext("/api/transfer", ex -> handlePost(ex, body -> {
            double amount = Double.parseDouble(body.get("amount"));
            double newBal = service.transfer(
                body.get("accountNumber"), body.get("recipient"), amount, body.get("note")
            );
            return String.format("{\\"ok\\":true,\\"balance\\":%.2f}", newBal);
        }));

        server.createContext("/api/change-pin", ex -> handlePost(ex, body -> {
            service.changePin(body.get("accountNumber"), body.get("currentPin"), body.get("newPin"));
            return "{\\"ok\\":true,\\"message\\":\\"PIN updated\\"}";
        }));

        server.createContext("/api/statement", ex -> handlePost(ex, body -> {
            List<Transaction> list = service.getMiniStatement(body.get("accountNumber"), 15);
            StringBuilder sb = new StringBuilder("[");
            for (int i = 0; i < list.size(); i++) {
                Transaction t = list.get(i);
                if (i > 0) sb.append(",");
                sb.append(String.format(
                    "{\\"ref\\":\\"%s\\",\\"type\\":\\"%s\\",\\"amount\\":%.2f,\\"balanceAfter\\":%.2f,\\"description\\":\\"%s\\"}",
                    t.getReferenceId(), t.getType(), t.getAmount(), t.getBalanceAfter(), escape(t.getDescription())
                ));
            }
            sb.append("]");
            return "{\\"ok\\":true,\\"transactions\\":" + sb + "}";
        }));

        server.start();
        System.out.println("ATM REST Server running at http://localhost:8080");
    }

    @FunctionalInterface
    interface ApiHandler {
        String handle(Map<String, String> params) throws Exception;
    }

    private static void handlePost(HttpExchange ex, ApiHandler handler) throws IOException {
        ex.getResponseHeaders().add("Access-Control-Allow-Origin", "*");
        ex.getResponseHeaders().add("Access-Control-Allow-Headers", "Content-Type");
        ex.getResponseHeaders().add("Content-Type", "application/json; charset=UTF-8");

        if ("OPTIONS".equalsIgnoreCase(ex.getRequestMethod())) {
            ex.sendResponseHeaders(204, -1);
            return;
        }

        try (InputStream is = ex.getRequestBody()) {
            String raw = new String(is.readAllBytes(), StandardCharsets.UTF_8);
            String json = handler.handle(parseFormBody(raw));
            sendJson(ex, 200, json);
        } catch (Exception e) {
            sendJson(ex, 400, "{\\"ok\\":false,\\"error\\":\\"" + escape(e.getMessage()) + "\\"}");
        }
    }

    private static void sendJson(HttpExchange ex, int status, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream os = ex.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static Map<String, String> parseFormBody(String raw) {
        Map<String, String> map = new HashMap<>();
        if (raw == null || raw.isBlank()) return map;
        for (String pair : raw.split("&")) {
            String[] kv = pair.split("=", 2);
            if (kv.length == 2) {
                map.put(kv[0], java.net.URLDecoder.decode(kv[1], StandardCharsets.UTF_8));
            }
        }
        return map;
    }

    private static String escape(String text) {
        return text == null ? "" : text.replace("\\\\", "\\\\\\\\").replace("\\"", "\\\\\\"");
    }
}`,
  },
  {
    path: 'README.md',
    fileName: 'README.md',
    category: 'Docs',
    language: 'markdown',
    summary: 'Complete VS Code project structure, MySQL setup, compilation, and execution instructions.',
    content: `# ATM Simulation System Using Java (College Mini-Project)

A beginner-friendly banking ATM simulation using Java, JDBC, MySQL, and a modern web interface.

## Folder Structure
\`\`\`
atm-simulation-java/
├── database/
│   └── schema.sql
├── lib/
│   └── mysql-connector-j-8.4.0.jar
├── src/
│   └── com/atm/
│       ├── config/DatabaseConnection.java
│       ├── model/Account.java
│       ├── model/Transaction.java
│       ├── exception/
│       │   ├── AuthenticationException.java
│       │   ├── InsufficientBalanceException.java
│       │   └── InvalidAmountException.java
│       ├── dao/
│       │   ├── AccountDAO.java
│       │   └── TransactionDAO.java
│       ├── service/ATMService.java
│       ├── ATMApplication.java   (Console Demo)
│       └── ATMServer.java        (HTTP API Demo)
└── README.md
\`\`\`

## Quick Start in VS Code
1. Install JDK 17+, MySQL Server 8+, and VS Code ("Extension Pack for Java").
2. Open MySQL Workbench and run \`database/schema.sql\`.
3. Download \`mysql-connector-j\` JAR and place it in \`lib/\`.
4. Update \`DB_USER\` and \`DB_PASSWORD\` in \`DatabaseConnection.java\`.
5. Compile (Windows PowerShell):
   \`\`\`powershell
   mkdir out
   javac -cp "lib/*" -d out (Get-ChildItem -Recurse src -Filter *.java | ForEach-Object { $_.FullName })
   \`\`\`
6. Run Console ATM:
   \`\`\`powershell
   java -cp "out;lib/*" com.atm.ATMApplication
   \`\`\`
   *(On macOS/Linux replace \`;\` with \`:\` in classpath.)*
7. Demo Login Credentials:
   - Account: \`1001002001\` | Card: \`4532891024814821\` | PIN: \`1234\`
   - Account: \`1001002002\` | Card: \`4532891037649104\` | PIN: \`4321\`
`,
  },
  {
    path: 'spring-boot/pom.xml',
    fileName: 'pom.xml',
    category: 'Spring Boot',
    language: 'xml',
    summary: 'Maven configuration adding Spring Boot Web, Spring Data JPA, Jakarta Validation, BCrypt (Spring Security Crypto), and MySQL Driver.',
    content: `<?xml version="1.0" encoding="UTF-8"?>
<project xmlns="http://maven.apache.org/POM/4.0.0"
         xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
         xsi:schemaLocation="http://maven.apache.org/POM/4.0.0
         https://maven.apache.org/xsd/maven-4.0.0.xsd">
    <modelVersion>4.0.0</modelVersion>

    <parent>
        <groupId>org.springframework.boot</groupId>
        <artifactId>spring-boot-starter-parent</artifactId>
        <version>3.3.5</version>
        <relativePath/>
    </parent>

    <groupId>com.atm</groupId>
    <artifactId>atm-simulation-backend</artifactId>
    <version>1.0.0</version>
    <name>ATM Simulation System</name>

    <properties>
        <java.version>17</java.version>
    </properties>

    <dependencies>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-web</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-data-jpa</artifactId>
        </dependency>
        <dependency>
            <groupId>org.springframework.boot</groupId>
            <artifactId>spring-boot-starter-validation</artifactId>
        </dependency>
        <!-- BCryptPasswordEncoder for secure ATM PIN encryption -->
        <dependency>
            <groupId>org.springframework.security</groupId>
            <artifactId>spring-security-crypto</artifactId>
        </dependency>
        <dependency>
            <groupId>com.mysql</groupId>
            <artifactId>mysql-connector-j</artifactId>
            <scope>runtime</scope>
        </dependency>
    </dependencies>

    <build>
        <plugins>
            <plugin>
                <groupId>org.springframework.boot</groupId>
                <artifactId>spring-boot-maven-plugin</artifactId>
            </plugin>
        </plugins>
    </build>
</project>`,
  },
  {
    path: 'spring-boot/src/main/resources/application.properties',
    fileName: 'application.properties',
    category: 'Spring Boot',
    language: 'properties',
    summary: 'Connects Spring Boot JPA to your local MySQL database.',
    content: `server.port=8080

# MySQL Connection (Update username & password for your local MySQL)
spring.datasource.url=jdbc:mysql://localhost:3306/atm_simulation_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=root
spring.datasource.password=your_mysql_password
spring.datasource.driver-class-name=com.mysql.cj.jdbc.Driver

# JPA / Hibernate
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true
spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.MySQLDialect`,
  },
  {
    path: 'spring-boot/src/main/java/com/atm/model/AccountEntity.java',
    fileName: 'AccountEntity.java',
    category: 'Spring Boot',
    language: 'java',
    summary: 'JPA Entity mapping the updated accounts table including customer profile fields and BCrypt pin_hash.',
    content: `package com.atm.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "accounts")
public class AccountEntity {

    @Id
    @Column(name = "account_number", length = 20, nullable = false, unique = true)
    private String accountNumber;

    @Column(name = "card_number", length = 16, nullable = false, unique = true)
    private String cardNumber;

    @Column(name = "holder_name", length = 100, nullable = false)
    private String holderName;

    @Column(name = "mobile_number", length = 15, nullable = false, unique = true)
    private String mobileNumber;

    @Column(name = "email", length = 120, nullable = false, unique = true)
    private String email;

    @Column(name = "address", length = 255, nullable = false)
    private String address;

    @Column(name = "date_of_birth", nullable = false)
    private LocalDate dateOfBirth;

    @Column(name = "account_type", length = 20, nullable = false)
    private String accountType = "Savings";

    @Column(name = "branch", length = 100, nullable = false)
    private String branch = "Main Digital Branch, Bengaluru";

    @Column(name = "ifsc_code", length = 15, nullable = false)
    private String ifscCode = "HRZN0001001";

    @Column(name = "pin_hash", length = 100, nullable = false)
    private String pinHash;

    @Column(name = "balance", precision = 12, scale = 2, nullable = false)
    private BigDecimal balance = BigDecimal.ZERO;

    @Column(name = "daily_limit", precision = 12, scale = 2, nullable = false)
    private BigDecimal dailyLimit = new BigDecimal("50000.00");

    @Column(name = "failed_attempts", nullable = false)
    private int failedAttempts = 0;

    @Column(name = "is_locked", nullable = false)
    private boolean locked = false;

    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public AccountEntity() {}

    // Getters and Setters
    public String getAccountNumber() { return accountNumber; }
    public void setAccountNumber(String accountNumber) { this.accountNumber = accountNumber; }
    public String getCardNumber() { return cardNumber; }
    public void setCardNumber(String cardNumber) { this.cardNumber = cardNumber; }
    public String getHolderName() { return holderName; }
    public void setHolderName(String holderName) { this.holderName = holderName; }
    public String getMobileNumber() { return mobileNumber; }
    public void setMobileNumber(String mobileNumber) { this.mobileNumber = mobileNumber; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public LocalDate getDateOfBirth() { return dateOfBirth; }
    public void setDateOfBirth(LocalDate dateOfBirth) { this.dateOfBirth = dateOfBirth; }
    public String getAccountType() { return accountType; }
    public void setAccountType(String accountType) { this.accountType = accountType; }
    public String getBranch() { return branch; }
    public void setBranch(String branch) { this.branch = branch; }
    public String getIfscCode() { return ifscCode; }
    public void setIfscCode(String ifscCode) { this.ifscCode = ifscCode; }
    public String getPinHash() { return pinHash; }
    public void setPinHash(String pinHash) { this.pinHash = pinHash; }
    public BigDecimal getBalance() { return balance; }
    public void setBalance(BigDecimal balance) { this.balance = balance; }
    public BigDecimal getDailyLimit() { return dailyLimit; }
    public void setDailyLimit(BigDecimal dailyLimit) { this.dailyLimit = dailyLimit; }
    public int getFailedAttempts() { return failedAttempts; }
    public void setFailedAttempts(int failedAttempts) { this.failedAttempts = failedAttempts; }
    public boolean isLocked() { return locked; }
    public void setLocked(boolean locked) { this.locked = locked; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}`,
  },
  {
    path: 'spring-boot/src/main/java/com/atm/dto/RegisterRequest.java',
    fileName: 'RegisterRequest.java',
    category: 'Spring Boot',
    language: 'java',
    summary: 'Validated request payload for creating a new account holder.',
    content: `package com.atm.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public record RegisterRequest(
    @NotBlank(message = "Full name is required")
    @Size(min = 3, max = 100, message = "Full name must be between 3 and 100 characters")
    String fullName,

    @NotBlank(message = "Mobile number is required")
    @Pattern(regexp = "^[6-9]\\\\d{9}$", message = "Enter a valid 10-digit mobile number")
    String mobileNumber,

    @NotBlank(message = "Email address is required")
    @Email(message = "Enter a valid email address")
    String email,

    @NotBlank(message = "Address is required")
    @Size(min = 8, max = 255, message = "Please enter a complete address")
    String address,

    @NotNull(message = "Date of birth is required")
    @Past(message = "Date of birth must be in the past")
    LocalDate dateOfBirth,

    @NotNull(message = "Initial deposit is required")
    @DecimalMin(value = "500.00", message = "Minimum initial deposit is Rs. 500.00")
    @DecimalMax(value = "500000.00", message = "Maximum initial deposit is Rs. 5,00,000.00")
    BigDecimal initialDeposit,

    @NotBlank(message = "ATM PIN is required")
    @Pattern(regexp = "^\\\\d{4}$", message = "ATM PIN must be exactly 4 numeric digits")
    String pin,

    @NotBlank(message = "Please confirm your ATM PIN")
    String confirmPin,

    String accountType
) {}`,
  },
  {
    path: 'spring-boot/src/main/java/com/atm/repository/AccountRepository.java',
    fileName: 'AccountRepository.java',
    category: 'Spring Boot',
    language: 'java',
    summary: 'Spring Data JPA repository enforcing unique account numbers, mobile numbers, and emails.',
    content: `package com.atm.repository;

import com.atm.model.AccountEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface AccountRepository extends JpaRepository<AccountEntity, String> {
    boolean existsByAccountNumber(String accountNumber);
    boolean existsByCardNumber(String cardNumber);
    boolean existsByMobileNumber(String mobileNumber);
    boolean existsByEmailIgnoreCase(String email);
    Optional<AccountEntity> findByAccountNumberOrCardNumber(String accountNumber, String cardNumber);
}`,
  },
  {
    path: 'spring-boot/src/main/java/com/atm/service/AccountRegistrationService.java',
    fileName: 'AccountRegistrationService.java',
    category: 'Spring Boot',
    language: 'java',
    summary: 'Generates unique account/card numbers, validates age & duplicates, hashes PIN with BCrypt, and persists opening deposit transaction.',
    content: `package com.atm.service;

import com.atm.dto.RegisterRequest;
import com.atm.model.AccountEntity;
import com.atm.repository.AccountRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.Period;

@Service
public class AccountRegistrationService {

    private final AccountRepository accountRepository;
    private final JdbcTemplate jdbcTemplate;
    private final BCryptPasswordEncoder pinEncoder = new BCryptPasswordEncoder();
    private final SecureRandom random = new SecureRandom();

    public AccountRegistrationService(AccountRepository accountRepository, JdbcTemplate jdbcTemplate) {
        this.accountRepository = accountRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional
    public AccountEntity registerAccount(RegisterRequest req) {
        if (!req.pin().equals(req.confirmPin())) {
            throw new IllegalArgumentException("ATM PIN and Confirm PIN do not match.");
        }
        if (req.pin().matches("^(\\\\d)\\\\1{3}$")) {
            throw new IllegalArgumentException("Please avoid repeated digits like 1111.");
        }
        if (Period.between(req.dateOfBirth(), LocalDate.now()).getYears() < 18) {
            throw new IllegalArgumentException("Account holder must be at least 18 years old.");
        }
        if (accountRepository.existsByMobileNumber(req.mobileNumber())) {
            throw new IllegalArgumentException("Mobile number is already registered.");
        }
        if (accountRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new IllegalArgumentException("Email address is already registered.");
        }

        String accountNumber = generateUniqueAccountNumber();
        String cardNumber = generateUniqueCardNumber();
        String type = (req.accountType() == null || req.accountType().isBlank()) ? "Savings" : req.accountType();

        AccountEntity account = new AccountEntity();
        account.setAccountNumber(accountNumber);
        account.setCardNumber(cardNumber);
        account.setHolderName(req.fullName().trim());
        account.setMobileNumber(req.mobileNumber().trim());
        account.setEmail(req.email().trim().toLowerCase());
        account.setAddress(req.address().trim());
        account.setDateOfBirth(req.dateOfBirth());
        account.setAccountType(type);
        account.setDailyLimit(type.equalsIgnoreCase("Current")
            ? new BigDecimal("100000.00")
            : new BigDecimal("50000.00"));

        // Encrypt ATM PIN securely using BCrypt before saving to MySQL
        account.setPinHash(pinEncoder.encode(req.pin()));
        account.setBalance(req.initialDeposit());

        AccountEntity saved = accountRepository.save(account);

        // Record initial opening deposit inside transactions table
        String refId = "ATM" + (1000000 + random.nextInt(9000000));
        jdbcTemplate.update(
            "INSERT INTO transactions (reference_id, account_number, tx_type, amount, balance_after, description) "
            + "VALUES (?, ?, 'DEPOSIT', ?, ?, ?)",
            refId, accountNumber, req.initialDeposit(), req.initialDeposit(), "Initial account opening deposit"
        );

        return saved;
    }

    public AccountEntity authenticateWithBcrypt(String identifier, String rawPin) {
        AccountEntity acc = accountRepository
            .findByAccountNumberOrCardNumber(identifier.trim(), identifier.trim())
            .orElseThrow(() -> new IllegalArgumentException("Account not found."));

        if (acc.isLocked()) {
            throw new IllegalArgumentException("Card is locked after 3 failed attempts.");
        }
        if (!pinEncoder.matches(rawPin, acc.getPinHash())) {
            int attempts = acc.getFailedAttempts() + 1;
            acc.setFailedAttempts(attempts);
            acc.setLocked(attempts >= 3);
            accountRepository.save(acc);
            throw new IllegalArgumentException("Incorrect ATM PIN.");
        }

        acc.setFailedAttempts(0);
        return accountRepository.save(acc);
    }

    private String generateUniqueAccountNumber() {
        String number;
        do {
            number = "1001" + (100000 + random.nextInt(900000));
        } while (accountRepository.existsByAccountNumber(number));
        return number;
    }

    private String generateUniqueCardNumber() {
        String card;
        do {
            long mid = 10000000L + Math.abs(random.nextLong() % 90000000L);
            int tail = 1000 + random.nextInt(9000);
            card = "4532" + mid + tail;
        } while (accountRepository.existsByCardNumber(card));
        return card;
    }
}`,
  },
  {
    path: 'spring-boot/src/main/java/com/atm/controller/AccountController.java',
    fileName: 'AccountController.java',
    category: 'Spring Boot',
    language: 'java',
    summary: 'REST Controller exposing /api/accounts/register, /api/auth/login (BCrypt), and GET /api/accounts/{accountNumber} for View Account Details.',
    content: `package com.atm.controller;

import com.atm.dto.RegisterRequest;
import com.atm.model.AccountEntity;
import com.atm.repository.AccountRepository;
import com.atm.service.AccountRegistrationService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class AccountController {

    private final AccountRegistrationService registrationService;
    private final AccountRepository accountRepository;

    public AccountController(AccountRegistrationService registrationService,
                             AccountRepository accountRepository) {
        this.registrationService = registrationService;
        this.accountRepository = accountRepository;
    }

    // 1. Register New Account Holder
    @PostMapping("/accounts/register")
    public ResponseEntity<?> register(@Valid @RequestBody RegisterRequest request) {
        try {
            AccountEntity created = registrationService.registerAccount(request);
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                "ok", true,
                "message", "Account created successfully!",
                "accountNumber", created.getAccountNumber(),
                "cardNumber", created.getCardNumber(),
                "holderName", created.getHolderName(),
                "balance", created.getBalance()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("ok", false, "error", e.getMessage()));
        }
    }

    // 2. Login using Account/Card Number + BCrypt PIN verification
    @PostMapping("/auth/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> payload) {
        try {
            AccountEntity acc = registrationService.authenticateWithBcrypt(
                payload.getOrDefault("identifier", ""),
                payload.getOrDefault("pin", "")
            );
            return ResponseEntity.ok(Map.of(
                "ok", true,
                "accountNumber", acc.getAccountNumber(),
                "holderName", acc.getHolderName(),
                "balance", acc.getBalance()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                .body(Map.of("ok", false, "error", e.getMessage()));
        }
    }

    // 3. View Account Details (never exposes pinHash!)
    @GetMapping("/accounts/{accountNumber}")
    public ResponseEntity<?> getAccountDetails(@PathVariable String accountNumber) {
        return accountRepository.findById(accountNumber)
            .map(acc -> ResponseEntity.ok(Map.of(
                "accountNumber", acc.getAccountNumber(),
                "holderName", acc.getHolderName(),
                "mobileNumber", acc.getMobileNumber(),
                "email", acc.getEmail(),
                "address", acc.getAddress(),
                "dateOfBirth", acc.getDateOfBirth(),
                "accountType", acc.getAccountType(),
                "branch", acc.getBranch(),
                "ifscCode", acc.getIfscCode(),
                "balance", acc.getBalance(),
                "dailyLimit", acc.getDailyLimit(),
                "createdAt", acc.getCreatedAt()
            )))
            .orElse(ResponseEntity.notFound().build());
    }
}`,
  },
  {
    path: 'spring-boot/frontend/register.html',
    fileName: 'register.html',
    category: 'Frontend',
    language: 'html',
    summary: 'Standalone responsive HTML/CSS/JS registration form wired directly to Spring Boot POST /api/accounts/register.',
    content: `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Create New Account - Horizon Bank ATM</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f4f6f9; color: #0f172a; margin: 0; padding: 24px; }
    .card { max-width: 560px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 28px; }
    h1 { margin: 0 0 6px; font-size: 22px; }
    label { display: block; font-size: 13px; font-weight: 600; margin: 14px 0 6px; }
    input, textarea, select { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 14px; }
    button { margin-top: 20px; width: 100%; padding: 12px; background: #1d4ed8; color: #fff; border: 0; border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer; }
    .msg { margin-top: 16px; padding: 12px; border-radius: 8px; font-size: 13px; display: none; }
    .ok { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }
    .err { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Create New ATM Account</h1>
    <p style="font-size:13px;color:#475569;margin:0 0 16px;">Account number is automatically generated by the Spring Boot backend.</p>
    <form id="regForm">
      <label>Full Name</label><input id="fullName" required />
      <label>Mobile Number (10 digits)</label><input id="mobileNumber" pattern="[6-9][0-9]{9}" required />
      <label>Email Address</label><input id="email" type="email" required />
      <label>Address</label><textarea id="address" rows="2" required></textarea>
      <label>Date of Birth</label><input id="dateOfBirth" type="date" required />
      <label>Initial Deposit (Min Rs. 500)</label><input id="initialDeposit" type="number" min="500" step="any" required />
      <label>Create 4-Digit ATM PIN</label><input id="pin" type="password" maxlength="4" pattern="[0-9]{4}" required />
      <label>Confirm ATM PIN</label><input id="confirmPin" type="password" maxlength="4" pattern="[0-9]{4}" required />
      <button type="submit">Create Account</button>
    </form>
    <div id="msg" class="msg"></div>
  </div>
  <script>
    document.getElementById('regForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const msg = document.getElementById('msg');
      const payload = {
        fullName: document.getElementById('fullName').value,
        mobileNumber: document.getElementById('mobileNumber').value,
        email: document.getElementById('email').value,
        address: document.getElementById('address').value,
        dateOfBirth: document.getElementById('dateOfBirth').value,
        initialDeposit: Number(document.getElementById('initialDeposit').value),
        pin: document.getElementById('pin').value,
        confirmPin: document.getElementById('confirmPin').value,
        accountType: 'Savings'
      };
      const res = await fetch('http://localhost:8080/api/accounts/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      msg.style.display = 'block';
      if (data.ok) {
        msg.className = 'msg ok';
        msg.textContent = 'Success! Your Account Number is: ' + data.accountNumber + '. You can now log in.';
      } else {
        msg.className = 'msg err';
        msg.textContent = data.error || 'Registration failed.';
      }
    });
  </script>
</body>
</html>`,
  },
];

export const VSCODE_STEPS = [
  {
    step: '01. Install Required Software',
    description:
      'Install JDK 17 or newer, MySQL Server 8 (with MySQL Workbench), and Visual Studio Code with the "Extension Pack for Java" extension.',
    command: 'java -version && javac -version',
  },
  {
    step: '02. Create the MySQL Database',
    description:
      'Open MySQL Workbench, connect to localhost, paste the contents of database/schema.sql, and execute it to create the atm_simulation_db database and 4 demo accounts.',
    command: 'mysql -u root -p < database/schema.sql',
  },
  {
    step: '03. Add MySQL Connector/J JAR',
    description:
      'Download the platform-independent MySQL Connector/J JAR from dev.mysql.com and save it inside a lib/ folder at the root of your project.',
    command: 'mkdir lib   # Place mysql-connector-j-8.4.0.jar here',
  },
  {
    step: '04. Update Database Credentials',
    description:
      'Open src/com/atm/config/DatabaseConnection.java and replace "your_mysql_password" with your local MySQL root password.',
    command: 'private static final String DB_PASSWORD = "your_mysql_password";',
  },
  {
    step: '05. Compile All Java Files',
    description:
      'From the VS Code integrated terminal inside atm-simulation-java/, compile every .java file into the out/ directory.',
    command: 'mkdir -p out && javac -cp "lib/*" -d out $(find src -name "*.java")',
  },
  {
    step: '06. Run the Console App or REST Server',
    description:
      'Launch ATMApplication for the interactive terminal demo, or ATMServer to serve REST endpoints at http://localhost:8080/api/* for your HTML/JS frontend.',
    command: 'java -cp "out:lib/*" com.atm.ATMApplication   # Use ; instead of : on Windows',
  },
  {
    step: '07. Run Spring Boot Registration Backend (BCrypt + JPA)',
    description:
      'Copy the spring-boot/ files into a Maven project, update application.properties with your MySQL password, and run with Maven in VS Code to enable POST /api/accounts/register with BCrypt PIN encryption.',
    command: 'mvn spring-boot:run',
  },
];

export const VIVA_QA = [
  {
    question: 'How is the ATM PIN encrypted during New Account Registration?',
    answer:
      'In Spring Boot, AccountRegistrationService uses BCryptPasswordEncoder.encode(rawPin) to generate a salted one-way BCrypt hash ($2a$10$...) stored in the pin_hash column. During login, pinEncoder.matches(enteredPin, acc.getPinHash()) verifies the PIN securely without ever storing plain-text PINs.',
  },
  {
    question: 'Why did you use PreparedStatement instead of Statement in JDBC?',
    answer:
      'PreparedStatement pre-compiles SQL queries and binds user inputs safely as parameters, which prevents SQL injection attacks and improves repeated query performance.',
  },
  {
    question: 'How does your Money Transfer prevent partial updates if an error occurs?',
    answer:
      'ATMService disables auto-commit (conn.setAutoCommit(false)), locks both account rows with SELECT ... FOR UPDATE, updates both balances and inserts both transaction records, then calls conn.commit(). If any step fails, conn.rollback() restores the previous state atomically.',
  },
  {
    question: 'Which OOP concepts are demonstrated in this mini-project?',
    answer:
      'Encapsulation (private fields with getters/setters in Account and Transaction), Abstraction & Separation of Concerns (DAO, Service, and Presentation layers), Custom Exceptions (InsufficientBalanceException, InvalidAmountException, AuthenticationException), and Modularity.',
  },
  {
    question: 'How do you prevent withdrawals greater than the available balance?',
    answer:
      'We enforce validation in three layers: the frontend warns immediately, ATMService checks amount > acc.getBalance() and throws InsufficientBalanceException, and MySQL enforces CHECK (balance >= 0) on the accounts table.',
  },
];
