# Database Setup

## SQL Server / SSMS (Active)

1. Ensure SQL Server has **SQL Server and Windows Authentication mode (Mixed Mode)** and **TCP/IP (port 1433)** enabled in SQL Server Configuration Manager.
2. Run the scripts in `backend/database/mssql/` inside SQL Server Management Studio (SSMS) in ascending order:
   - `mssql/001_schema.sql` — Creates the `ApnaGarage` database, tables, constraints, and `booking_otps` OTP table.
   - `mssql/002_indexes.sql` — Creates filtered unique indexes and query indexes.
   - `mssql/003_seed.sql` — Seeds default garage (`garage_id = 1`), initial service types (Gujarati & English), and the default Admin (`OWNER`) user.
   - `mssql/004_customer_mechanic_link.sql` — Adds `assigned_mechanic_id` on `dbo.customers` for 1 Mechanic → Many Customers assignment.

All three scripts are idempotent and safe to re-run. Always back up the database before applying changes to an existing production database.

## Backend Environment & Admin Sign-In

- Configure `backend/.env` (see `backend/.env.example`) with `DB_SERVER`, `DB_PORT`, `DB_NAME=ApnaGarage`, `DB_USER`, and `DB_PASSWORD`.
- Seeded Admin credentials created by `mssql/003_seed.sql`:
  - Garage ID: `1`
  - Username / Mobile: `Admin` or `9638986705`
  - Initial password: `Garage@12345!` (change in production)
- Admin (`OWNER`) creates Mechanics (`STAFF`) in the User Directory, and both Admin and active Mechanics can sign in via `/login`.

## Legacy PostgreSQL scripts

Reference PostgreSQL scripts remain in `migrations/` and `seed/`.
