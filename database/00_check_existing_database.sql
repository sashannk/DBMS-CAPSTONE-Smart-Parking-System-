# Database existence check (read-only)
# Run from an authenticated MySQL Workbench SQL editor or local authorized client.
SELECT SCHEMA_NAME
FROM INFORMATION_SCHEMA.SCHEMATA
WHERE SCHEMA_NAME = 'smart_parking_capstone';

# Interpret carefully:
# - One row means STOP. Do not run creation scripts until the owner explicitly
#   decides whether to reuse this schema; never drop it by default.
# - No rows means the target is absent and create-only scripts may be run.
# - Connection/authentication failure means existence is UNKNOWN; do not create.
