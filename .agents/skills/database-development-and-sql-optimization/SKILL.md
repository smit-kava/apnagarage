---
name: database-development-and-sql-optimization
description: >-
  Use this skill when designing tables, writing SSMS migration scripts, or
  optimizing T-SQL queries in Microsoft SQL Server for Apna Garage.
---

# Database Development and SQL Optimization

## Activation Criteria
- Adding columns/tables/indexes in `backend/database/mssql/` or tuning slow `mssql` queries.

## Instructions
1. Review existing scripts (`001_schema.sql` onward) to match `BIGINT`, `NVARCHAR`, `DATETIMEOFFSET(7)`, and `FK_*`/`UQ_*`/`CK_*` naming conventions.
2. Write idempotent T-SQL migrations (`IF OBJECT_ID(...) IS NULL` / `IF COL_LENGTH(...) IS NULL`) in a new numbered file (`00N_<name>.sql`).
3. Ensure every multi-tenant table includes `garage_id` with foreign keys and supporting composite indexes.
4. Select only required columns, avoid `SELECT *` on hot paths, and use `TOP` / `OFFSET-FETCH` for large lists.

## Constraints
- Never execute `DROP`, `TRUNCATE`, or unapproved destructive SQL statements.
- Always parameterize queries in TypeScript controllers using `sql.<Type>`.

## Verification Steps
- Verify column names and types match both the `.sql` script and TypeScript `mssql` queries.
- Test the migration script idempotently in SSMS or `sqlcmd` against a non-production DB.
