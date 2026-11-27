-- 11_sample_data_missing_only.sql
-- Safe to rerun: inserts the same fictional sample keys only when absent.
-- Existing rows with these primary keys are left unchanged.
USE smart_parking_capstone;

INSERT INTO roles (role_id, role_name, description) VALUES
 (1,'customer','Registered parking customer'),
 (2,'attendant','Parking operations attendant'),
 (3,'admin','System administrator')
ON DUPLICATE KEY UPDATE role_id = VALUES(role_id);

INSERT INTO users (user_id, role_id, full_name, email, password_hash, phone) VALUES
 (1,1,'Aarav Mehta','aarav.mehta@example.test','DEMO_HASH_REPLACE_BEFORE_LOGIN','+91-90000-10001'),
 (2,1,'Diya Nair','diya.nair@example.test','DEMO_HASH_REPLACE_BEFORE_LOGIN','+91-90000-10002'),
 (3,1,'Kabir Shah','kabir.shah@example.test','DEMO_HASH_REPLACE_BEFORE_LOGIN','+91-90000-10003'),
 (4,2,'Riya Patel','riya.patel@example.test','DEMO_HASH_REPLACE_BEFORE_LOGIN','+91-90000-10004'),
 (5,3,'Dev Kulkarni','dev.kulkarni@example.test','DEMO_HASH_REPLACE_BEFORE_LOGIN','+91-90000-10005')
ON DUPLICATE KEY UPDATE user_id = VALUES(user_id);

INSERT INTO vehicles (vehicle_id,user_id,registration_number,make,model,color,vehicle_type) VALUES
 (1,1,'MH12AB1001','Tata','Nexon','Blue','car'),
 (2,2,'MH12CD2002','Honda','City','Silver','car'),
 (3,3,'MH14EF3003','Ather','450X','White','motorcycle'),
 (4,1,'MH12GH4004','Hyundai','i20','Red','car')
ON DUPLICATE KEY UPDATE vehicle_id = VALUES(vehicle_id);

INSERT INTO parking_zones (zone_id,zone_code,zone_name,address,timezone_name) VALUES
 (1,'CAMPUS-A','North Campus Garage','University North Gate, Pune','Asia/Kolkata'),
 (2,'CAMPUS-B','Library Parking','Central Library, Pune','Asia/Kolkata'),
 (3,'CITY-C','Civic Centre Lot','Civic Centre, Pune','Asia/Kolkata')
ON DUPLICATE KEY UPDATE zone_id = VALUES(zone_id);

INSERT INTO parking_slots (slot_id,zone_id,slot_code,slot_type,hourly_rate) VALUES
 (1,1,'A-001','standard',30.00),(2,1,'A-002','accessible',25.00),
 (3,1,'A-003','electric',40.00),(4,1,'A-004','motorcycle',12.00),
 (5,2,'B-001','standard',25.00),(6,2,'B-002','visitor',30.00),
 (7,2,'B-003','electric',35.00),(8,3,'C-001','standard',20.00),
 (9,3,'C-002','accessible',20.00),(10,3,'C-003','motorcycle',10.00)
ON DUPLICATE KEY UPDATE slot_id = VALUES(slot_id);

INSERT INTO reservations (reservation_id,user_id,vehicle_id,slot_id,start_at,end_at,status,quoted_total) VALUES
 (1,1,1,1,'2030-05-12 09:00:00','2030-05-12 11:00:00','confirmed',60.00),
 (2,2,2,2,'2030-05-12 09:30:00','2030-05-12 12:30:00','confirmed',75.00),
 (3,3,3,4,'2030-05-12 10:00:00','2030-05-12 13:00:00','confirmed',36.00),
 (4,1,4,5,'2030-05-13 14:00:00','2030-05-13 16:00:00','cancelled',50.00),
 (5,2,2,7,'2030-05-14 08:00:00','2030-05-14 10:00:00','completed',70.00)
ON DUPLICATE KEY UPDATE reservation_id = VALUES(reservation_id);

INSERT INTO parking_sessions (session_id,reservation_id,vehicle_id,slot_id,checked_in_by,checked_out_by,entry_at,exit_at,session_status,amount_due) VALUES
 (1,5,2,7,4,4,'2030-05-14 08:05:00','2030-05-14 09:50:00','closed',70.00),
 (2,NULL,1,8,4,NULL,'2030-05-15 12:10:00',NULL,'open',NULL)
ON DUPLICATE KEY UPDATE session_id = VALUES(session_id);

INSERT INTO payments (payment_id,reservation_id,session_id,amount,currency,payment_method,payment_status,provider_reference,paid_at) VALUES
 (1,1,NULL,60.00,'INR','upi','succeeded','DEMO-PAY-2030-0001','2030-05-12 08:50:00'),
 (2,2,NULL,75.00,'INR','card','pending','DEMO-PAY-2030-0002',NULL),
 (3,NULL,1,70.00,'INR','cash','succeeded','DEMO-PAY-2030-0003','2030-05-14 09:50:00')
ON DUPLICATE KEY UPDATE payment_id = VALUES(payment_id);

INSERT INTO visitor_passes (visitor_pass_id,host_user_id,zone_id,visitor_name,vehicle_registration,valid_from,valid_until,pass_status,pass_code) VALUES
 (1,1,1,'Mira Mehta','MH12JK5005','2030-05-16 10:00:00','2030-05-16 18:00:00','issued','00000000-0000-4000-8000-000000000001')
ON DUPLICATE KEY UPDATE visitor_pass_id = VALUES(visitor_pass_id);

INSERT INTO violations (violation_id,session_id,vehicle_id,recorded_by,violation_type,details,fine_amount,violation_status,occurred_at) VALUES
 (1,2,1,4,'unauthorized_parking','Demo record: vehicle parked without a matching reservation.',250.00,'open','2030-05-15 12:20:00')
ON DUPLICATE KEY UPDATE violation_id = VALUES(violation_id);
