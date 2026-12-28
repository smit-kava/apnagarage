SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE ApnaGarage;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_customers_mobile' AND object_id = OBJECT_ID(N'dbo.customers'))
  CREATE INDEX ix_customers_mobile ON dbo.customers (garage_id, mobile);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_customers_name' AND object_id = OBJECT_ID(N'dbo.customers'))
  CREATE INDEX ix_customers_name ON dbo.customers (garage_id, full_name);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_customers_mechanic' AND object_id = OBJECT_ID(N'dbo.customers'))
  CREATE INDEX ix_customers_mechanic ON dbo.customers (garage_id, assigned_mechanic_id);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_vehicles_customer' AND object_id = OBJECT_ID(N'dbo.vehicles'))
  CREATE INDEX ix_vehicles_customer ON dbo.vehicles (garage_id, customer_id);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_bookings_status_date' AND object_id = OBJECT_ID(N'dbo.bookings'))
  CREATE INDEX ix_bookings_status_date ON dbo.bookings (garage_id, status, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_booking_otps_lookup' AND object_id = OBJECT_ID(N'dbo.booking_otps'))
  CREATE INDEX ix_booking_otps_lookup ON dbo.booking_otps (booking_id, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_orders_status_date' AND object_id = OBJECT_ID(N'dbo.service_orders'))
  CREATE INDEX ix_orders_status_date ON dbo.service_orders (garage_id, status, opened_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_invoices_created' AND object_id = OBJECT_ID(N'dbo.invoices'))
  CREATE INDEX ix_invoices_created ON dbo.invoices (garage_id, created_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_payments_invoice' AND object_id = OBJECT_ID(N'dbo.payments'))
  CREATE INDEX ix_payments_invoice ON dbo.payments (garage_id, invoice_id, received_at DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_expenses_date' AND object_id = OBJECT_ID(N'dbo.expenses'))
  CREATE INDEX ix_expenses_date ON dbo.expenses (garage_id, expense_date DESC);
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ux_orders_booking' AND object_id = OBJECT_ID(N'dbo.service_orders'))
  CREATE UNIQUE INDEX ux_orders_booking ON dbo.service_orders (garage_id, booking_id) WHERE booking_id IS NOT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ux_users_username' AND object_id = OBJECT_ID(N'dbo.app_users'))
  CREATE UNIQUE INDEX ux_users_username ON dbo.app_users (garage_id, username) WHERE username IS NOT NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ux_machine_code' AND object_id = OBJECT_ID(N'dbo.workshop_machines'))
  CREATE UNIQUE INDEX ux_machine_code ON dbo.workshop_machines (garage_id, code) WHERE deleted_at IS NULL;
GO

IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'ix_mechanic_jobs' AND object_id = OBJECT_ID(N'dbo.mechanic_jobs'))
  CREATE INDEX ix_mechanic_jobs ON dbo.mechanic_jobs (garage_id, mechanic_id, created_at DESC);
GO
