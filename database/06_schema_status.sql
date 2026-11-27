-- 06_schema_status.sql
-- Read-only diagnostic for a partially executed setup. Safe to rerun.
SELECT SCHEMA_NAME
FROM INFORMATION_SCHEMA.SCHEMATA
WHERE SCHEMA_NAME = 'smart_parking_capstone';

SELECT TABLE_NAME, TABLE_TYPE
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'smart_parking_capstone'
ORDER BY TABLE_NAME;

-- Target-table check for recovery script 07. It must return zero rows before
-- running that script's CREATE TABLE statements.
SELECT TABLE_NAME AS STOP_EXISTING_TARGET_TABLE
FROM INFORMATION_SCHEMA.TABLES
WHERE TABLE_SCHEMA = 'smart_parking_capstone'
  AND TABLE_NAME IN ('payments','visitor_passes','violations');

-- Expected complete table list:
-- roles, users, vehicles, parking_zones, parking_slots, reservations,
-- parking_sessions, payments, visitor_passes, violations.
