-- 08_payment_target_triggers.sql
-- MySQL disallows the payment target CHECK constraint in combination with
-- foreign-key referential actions here. Enforce exactly one target using triggers.
USE smart_parking_capstone;

DELIMITER $$
CREATE TRIGGER bi_payments_exactly_one_target
BEFORE INSERT ON payments
FOR EACH ROW
BEGIN
  IF ((NEW.reservation_id IS NULL AND NEW.session_id IS NULL) OR
      (NEW.reservation_id IS NOT NULL AND NEW.session_id IS NOT NULL)) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A payment must reference exactly one reservation or parking session';
  END IF;
END$$

CREATE TRIGGER bu_payments_exactly_one_target
BEFORE UPDATE ON payments
FOR EACH ROW
BEGIN
  IF ((NEW.reservation_id IS NULL AND NEW.session_id IS NULL) OR
      (NEW.reservation_id IS NOT NULL AND NEW.session_id IS NOT NULL)) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A payment must reference exactly one reservation or parking session';
  END IF;
END$$
DELIMITER ;
