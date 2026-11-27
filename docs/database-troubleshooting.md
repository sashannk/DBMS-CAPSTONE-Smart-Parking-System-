# Partial MySQL setup troubleshooting

If `02_create_tables.sql` reports `Table 'roles' already exists`, it means at least one prior execution created that table. MySQL commits each `CREATE TABLE` statement, so an error later in the script does not roll back tables already created. Do not rerun the full script, drop the database, or use `DROP TABLE` as a quick fix.

Open `database/06_schema_status.sql` in MySQL Workbench and execute it. Share the schema name, table list, and any error text (never passwords). The next repair should add only missing tables after checking existing table definitions and foreign keys. If all ten expected tables exist, continue with `03_indexes.sql` only after checking whether those indexes already exist.
## Safe recovery after partial execution of table script

The reported `roles already exists` error indicates `02_create_tables.sql` was started after some or all of its first seven tables had already been created. MySQL DDL is not rolled back as one atomic script. Do not rerun `02_create_tables.sql` against this partial schema.

Based on the status screenshot, the first seven tables exist and the final three (`payments`, `visitor_passes`, `violations`) are absent. `07_repair_missing_tables.sql` creates only these three; its preflight query must return zero rows. If it returns any table names, stop and inspect rather than rerunning it.

After the repair succeeds, use Workbench's `SHOW INDEX`/`INFORMATION_SCHEMA.STATISTICS` checks before running `03_indexes.sql`; the original table creation file also creates indexes for primary/unique keys, and an earlier index script attempt may have partially succeeded. Check that each named `ix_*` index is absent before adding it. Only then load `04_sample_data.sql` (once) and run `05_verification_queries.sql`.
### Payment check constraint compatibility update

Some MySQL builds reject a CHECK condition that references the same column more than once. In the payment table definitions in scripts `02_create_tables.sql` and `07_repair_missing_tables.sql`, the exactly-one-target rule is now represented by two checks:

- `reservation_id IS NOT NULL OR session_id IS NOT NULL`
- `reservation_id IS NULL OR session_id IS NULL`

Together these require exactly one target, while each column appears once in each check.

The screenshot shows the failure occurred at `CREATE TABLE payments`. Before retrying repair script 07, run `06_schema_status.sql` and verify that its final target-table query returns zero rows. If it lists `payments`, `visitor_passes`, or `violations`, stop and report the list; do not rerun script 07. If it returns zero rows, rerun the updated script 07. A successful run will create the three missing tables.
### MySQL payment target constraint fix

The screenshots confirm only the first seven tables exist; all three repair target tables are absent. The failure was at `CREATE TABLE payments`, before the table was created. MySQL rejects the attempted CHECK due to foreign-key referential actions. Scripts `02` and `07` now omit that CHECK. After running `07` successfully, run `08_payment_target_triggers.sql` to enforce that every payment references exactly one reservation or session on insert and update. The foreign keys still ensure any referenced row exists.
### Current progress based on screenshots

The latest screenshot confirms all ten tables exist. It also shows the preflight query for the three repair tables returning all three names; that is expected after successful creation and means script 07 must not be run again.

Before continuing, run `09_index_status.sql`. If it lists any custom indexes, skip those same indexes in `10_add_missing_indexes.sql` (or run only the missing statements). Then run `08_payment_target_triggers.sql` once if it has not already succeeded. Finally run `11_sample_data_missing_only.sql`, which inserts the demo IDs only when they do not already exist, and run `05_verification_queries.sql`. The SQL has not been executed by the assistant; these instructions are based on the screenshots.
