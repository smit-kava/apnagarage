SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE ApnaGarage;
GO

IF COL_LENGTH(N'dbo.customers', N'assigned_mechanic_id') IS NULL
BEGIN
  ALTER TABLE dbo.customers
    ADD assigned_mechanic_id BIGINT NULL;
END;
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.foreign_keys
  WHERE name = N'FK_customers_assigned_mechanic'
    AND parent_object_id = OBJECT_ID(N'dbo.customers')
)
BEGIN
  ALTER TABLE dbo.customers
    ADD CONSTRAINT FK_customers_assigned_mechanic
    FOREIGN KEY (garage_id, assigned_mechanic_id)
    REFERENCES dbo.app_users (garage_id, user_id);
END;
GO

IF NOT EXISTS (
  SELECT 1
  FROM sys.indexes
  WHERE name = N'ix_customers_mechanic'
    AND object_id = OBJECT_ID(N'dbo.customers')
)
BEGIN
  CREATE INDEX ix_customers_mechanic ON dbo.customers (garage_id, assigned_mechanic_id);
END;
GO
