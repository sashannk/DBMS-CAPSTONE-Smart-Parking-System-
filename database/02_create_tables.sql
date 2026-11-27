-- 02_create_tables.sql
-- Requires a newly created smart_parking_capstone database from script 01.
USE smart_parking_capstone;

CREATE TABLE roles (
  role_id SMALLINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_name VARCHAR(40) NOT NULL,
  description VARCHAR(255) NULL,
  PRIMARY KEY (role_id),
  CONSTRAINT uq_roles_name UNIQUE (role_name)
) ENGINE=InnoDB;

CREATE TABLE users (
  user_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id SMALLINT UNSIGNED NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30) NULL,
  account_status ENUM('active','suspended','pending') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(role_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE vehicles (
  vehicle_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  registration_number VARCHAR(20) NOT NULL,
  make VARCHAR(60) NULL,
  model VARCHAR(60) NULL,
  color VARCHAR(40) NULL,
  vehicle_type ENUM('car','motorcycle','van','accessible','other') NOT NULL DEFAULT 'car',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (vehicle_id),
  CONSTRAINT uq_vehicles_registration UNIQUE (registration_number),
  CONSTRAINT fk_vehicles_user FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE parking_zones (
  zone_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  zone_code VARCHAR(20) NOT NULL,
  zone_name VARCHAR(100) NOT NULL,
  address VARCHAR(255) NOT NULL,
  timezone_name VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (zone_id),
  CONSTRAINT uq_zones_code UNIQUE (zone_code)
) ENGINE=InnoDB;

CREATE TABLE parking_slots (
  slot_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  zone_id BIGINT UNSIGNED NOT NULL,
  slot_code VARCHAR(20) NOT NULL,
  slot_type ENUM('standard','accessible','electric','motorcycle','visitor') NOT NULL DEFAULT 'standard',
  hourly_rate DECIMAL(9,2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (slot_id),
  CONSTRAINT uq_slots_zone_code UNIQUE (zone_id, slot_code),
  CONSTRAINT chk_slots_hourly_rate CHECK (hourly_rate >= 0),
  CONSTRAINT fk_slots_zone FOREIGN KEY (zone_id) REFERENCES parking_zones(zone_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE reservations (
  reservation_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  vehicle_id BIGINT UNSIGNED NOT NULL,
  slot_id BIGINT UNSIGNED NOT NULL,
  start_at DATETIME NOT NULL,
  end_at DATETIME NOT NULL,
  status ENUM('pending','confirmed','checked_in','completed','cancelled','no_show') NOT NULL DEFAULT 'confirmed',
  quoted_total DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  cancelled_at DATETIME NULL,
  PRIMARY KEY (reservation_id),
  CONSTRAINT chk_reservation_window CHECK (end_at > start_at),
  CONSTRAINT chk_reservation_total CHECK (quoted_total >= 0),
  CONSTRAINT fk_reservation_user FOREIGN KEY (user_id) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_reservation_slot FOREIGN KEY (slot_id) REFERENCES parking_slots(slot_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE parking_sessions (
  session_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  reservation_id BIGINT UNSIGNED NULL,
  vehicle_id BIGINT UNSIGNED NOT NULL,
  slot_id BIGINT UNSIGNED NOT NULL,
  checked_in_by BIGINT UNSIGNED NULL,
  checked_out_by BIGINT UNSIGNED NULL,
  entry_at DATETIME NOT NULL,
  exit_at DATETIME NULL,
  session_status ENUM('open','closed','overstay','void') NOT NULL DEFAULT 'open',
  amount_due DECIMAL(10,2) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (session_id),
  CONSTRAINT chk_session_window CHECK (exit_at IS NULL OR exit_at > entry_at),
  CONSTRAINT chk_session_amount CHECK (amount_due IS NULL OR amount_due >= 0),
  CONSTRAINT fk_session_reservation FOREIGN KEY (reservation_id) REFERENCES reservations(reservation_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_session_vehicle FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_session_slot FOREIGN KEY (slot_id) REFERENCES parking_slots(slot_id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_session_checkin_user FOREIGN KEY (checked_in_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_session_checkout_user FOREIGN KEY (checked_out_by) REFERENCES users(user_id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB;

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


