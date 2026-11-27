-- 07_repair_missing_tables.sql
-- For the reported partial setup only: seven core tables already exist, while
-- payments, visitor_passes and violations are absent. This script checks all
-- three first, then creates only those missing tables. It never drops or alters
-- an existing object. Stop if the preflight SELECT reports any existing target.
USE smart_parking_capstone;

SELECT TABLE_NAME AS STOP_EXISTING_TARGET_TABLE
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('payments','visitor_passes','violations');

-- If the query above returned any rows, STOP and inspect before proceeding.
-- If it returned zero rows, run the CREATE TABLE statements below.

CREATE TABLE payments (
  payment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  reservation_id BIGINT UNSIGNED NULL,
  session_id BIGINT UNSIGNED NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  payment_method ENUM('cash','card','upi','online','other') NOT NULL,
  payment_status ENUM('pending','succeeded','failed','refunded') NOT NULL DEFAULT 'pending',
  provider_reference VARCHAR(100) NULL,
  paid_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (payment_id),

  CONSTRAINT chk_payment_amount CHECK (amount >= 0),
  CONSTRAINT uq_payment_provider_reference UNIQUE (provider_reference),
  CONSTRAINT fk_payment_reservation FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_payment_session FOREIGN KEY (session_id) REFERENCES parking_sessions(session_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE visitor_passes (
  visitor_pass_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  host_user_id BIGINT UNSIGNED NOT NULL,
  zone_id BIGINT UNSIGNED NOT NULL,
  visitor_name VARCHAR(120) NOT NULL,
  vehicle_registration VARCHAR(20) NULL,
  valid_from DATETIME NOT NULL,
  valid_until DATETIME NOT NULL,
  pass_status ENUM('issued','used','expired','revoked') NOT NULL DEFAULT 'issued',
  pass_code CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (visitor_pass_id),
  CONSTRAINT uq_visitor_pass_code UNIQUE (pass_code),
  CONSTRAINT chk_visitor_pass_window CHECK (valid_until > valid_from),
  CONSTRAINT fk_pass_host FOREIGN KEY (host_user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_pass_zone FOREIGN KEY (zone_id) REFERENCES parking_zones(zone_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE violations (
  violation_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  session_id BIGINT UNSIGNED NULL,
  vehicle_id BIGINT UNSIGNED NOT NULL,
  recorded_by BIGINT UNSIGNED NULL,
  violation_type ENUM('overstay','unauthorized_parking','payment_issue','other') NOT NULL,
  details VARCHAR(500) NULL,
  fine_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  violation_status ENUM('open','appealed','paid','waived','resolved') NOT NULL DEFAULT 'open',
  occurred_at DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (violation_id),
  CONSTRAINT chk_violation_fine CHECK (fine_amount >= 0),
  CONSTRAINT fk_violation_session FOREIGN KEY (session_id) REFERENCES parking_sessions(session_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_violation_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_violation_recorder FOREIGN KEY (recorded_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;


