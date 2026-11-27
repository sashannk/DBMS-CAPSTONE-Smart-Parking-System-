-- 10_add_missing_indexes.sql
-- Add only indexes absent from the current database.
-- First run 09_index_status.sql. This script assumes none of its named indexes exist.
-- If any appear in the status query, remove/skip the matching CREATE INDEX line.
USE smart_parking_capstone;

CREATE INDEX ix_users_role_status ON users(role_id, account_status);
CREATE INDEX ix_vehicles_user ON vehicles(user_id);
CREATE INDEX ix_slots_zone_active_type ON parking_slots(zone_id, is_active, slot_type);
CREATE INDEX ix_reservations_slot_window_status ON reservations(slot_id, start_at, end_at, status);
CREATE INDEX ix_reservations_user_created ON reservations(user_id, created_at);
CREATE INDEX ix_reservations_vehicle ON reservations(vehicle_id);
CREATE INDEX ix_sessions_slot_entry_status ON parking_sessions(slot_id, entry_at, session_status);
CREATE INDEX ix_sessions_vehicle_entry ON parking_sessions(vehicle_id, entry_at);
CREATE INDEX ix_payments_status_created ON payments(payment_status, created_at);
CREATE INDEX ix_passes_zone_window_status ON visitor_passes(zone_id, valid_from, valid_until, pass_status);
CREATE INDEX ix_violations_vehicle_status ON violations(vehicle_id, violation_status);
CREATE INDEX ix_violations_time ON violations(occurred_at);
