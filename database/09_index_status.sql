-- 09_index_status.sql
-- Read-only check: shows whether each custom index from 03 already exists.
SELECT TABLE_NAME, INDEX_NAME
FROM INFORMATION_SCHEMA.STATISTICS
WHERE TABLE_SCHEMA = 'smart_parking_capstone'
  AND INDEX_NAME IN (
    'ix_users_role_status','ix_vehicles_user','ix_slots_zone_active_type',
    'ix_reservations_slot_window_status','ix_reservations_user_created',
    'ix_reservations_vehicle','ix_sessions_slot_entry_status',
    'ix_sessions_vehicle_entry','ix_payments_status_created',
    'ix_passes_zone_window_status','ix_violations_vehicle_status','ix_violations_time'
  )
GROUP BY TABLE_NAME, INDEX_NAME
ORDER BY TABLE_NAME, INDEX_NAME;
