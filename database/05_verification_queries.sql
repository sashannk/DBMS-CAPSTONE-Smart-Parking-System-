-- 05_verification_queries.sql
USE smart_parking_capstone;

SHOW TABLES;

SELECT 'roles' AS table_name, COUNT(*) AS row_count FROM roles
UNION ALL SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'vehicles', COUNT(*) FROM vehicles
UNION ALL SELECT 'parking_zones', COUNT(*) FROM parking_zones
UNION ALL SELECT 'parking_slots', COUNT(*) FROM parking_slots
UNION ALL SELECT 'reservations', COUNT(*) FROM reservations
UNION ALL SELECT 'parking_sessions', COUNT(*) FROM parking_sessions
UNION ALL SELECT 'payments', COUNT(*) FROM payments
UNION ALL SELECT 'visitor_passes', COUNT(*) FROM visitor_passes
UNION ALL SELECT 'violations', COUNT(*) FROM violations;

SELECT r.reservation_id, u.full_name, v.registration_number,
       z.zone_name, s.slot_code, r.start_at, r.end_at, r.status, r.quoted_total
FROM reservations r
JOIN users u ON u.user_id = r.user_id
JOIN vehicles v ON v.vehicle_id = r.vehicle_id
JOIN parking_slots s ON s.slot_id = r.slot_id
JOIN parking_zones z ON z.zone_id = s.zone_id
ORDER BY r.start_at, r.reservation_id;

SELECT p.payment_id, p.amount, p.currency, p.payment_status,
       r.reservation_id, ps.session_id
FROM payments p
LEFT JOIN reservations r ON r.reservation_id = p.reservation_id
LEFT JOIN parking_sessions ps ON ps.session_id = p.session_id
ORDER BY p.payment_id;

-- Check for overlapping active reservation pairs. Expected result: zero rows.
SELECT a.reservation_id AS reservation_a, b.reservation_id AS reservation_b,
       a.slot_id, a.start_at, a.end_at, b.start_at, b.end_at
FROM reservations a
JOIN reservations b
  ON b.slot_id = a.slot_id
 AND b.reservation_id > a.reservation_id
 AND a.start_at < b.end_at
 AND b.start_at < a.end_at
WHERE a.status IN ('pending','confirmed','checked_in')
  AND b.status IN ('pending','confirmed','checked_in');

-- Show index definitions for review.
SHOW INDEX FROM reservations;
