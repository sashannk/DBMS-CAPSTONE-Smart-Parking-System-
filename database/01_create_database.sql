-- 01_create_database.sql
-- Run this first. It refuses to continue if the database already exists.
-- This protects an existing project database from accidental reuse or overwrite.

SET @database_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.SCHEMATA
  WHERE SCHEMA_NAME = 'smart_parking_capstone'
);

SET @create_database_sql := IF(
  @database_exists = 0,
  'CREATE DATABASE smart_parking_capstone CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci',
  'SELECT ''STOP: smart_parking_capstone already exists. No database was changed. Ask the project owner before reusing it.'' AS message'
);

PREPARE create_database_stmt FROM @create_database_sql;
EXECUTE create_database_stmt;
DEALLOCATE PREPARE create_database_stmt;

-- If the STOP message appeared, do not run later scripts until the owner chooses
-- an explicit reuse plan. This script never drops or alters an existing schema.
