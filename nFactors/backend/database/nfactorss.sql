-- =====================================================================
--  nFactors : schéma de la base de données (MySQL / MariaDB)
--  Import : phpMyAdmin > Importer, ou  mysql -u root < database/nfactorss.sql
-- =====================================================================

CREATE DATABASE IF NOT EXISTS nfactorss
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nfactorss;

-- ---------------------------------------------------------------------
--  Utilisateurs
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom           VARCHAR(100) NOT NULL,
  prenom        VARCHAR(100) NOT NULL,
  whatsapp      VARCHAR(20)  NOT NULL COMMENT 'Format international, ex : +22997000000',
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL COMMENT 'Hash bcrypt/argon (password_hash), jamais le mot de passe en clair',
  created_at    DATETIME     NOT NULL,
  updated_at    DATETIME     NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_whatsapp (whatsapp)
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
--  Codes OTP (connexion et réinitialisation de mot de passe)
--  Le code est stocké haché : même avec la base, on ne peut pas le lire.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS otp_codes (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  purpose    ENUM('login','reset_password') NOT NULL,
  code_hash  VARCHAR(255) NOT NULL,
  attempts   TINYINT UNSIGNED NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (id),
  KEY idx_otp_user_purpose (user_id, purpose, created_at),
  CONSTRAINT fk_otp_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------
--  Historique des authentifications
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS login_history (
  id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id    INT UNSIGNED NOT NULL,
  ip_address VARCHAR(45)  NOT NULL COMMENT 'Adresse IP de connexion (IPv4 ou IPv6)',
  user_agent VARCHAR(255) NULL     COMMENT 'Navigateur / appareil',
  status     ENUM('success','password_failed','otp_failed','password_reset') NOT NULL,
  created_at DATETIME     NOT NULL COMMENT 'Date et heure de la tentative',
  PRIMARY KEY (id),
  KEY idx_history_user_date (user_id, created_at),
  CONSTRAINT fk_history_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;
