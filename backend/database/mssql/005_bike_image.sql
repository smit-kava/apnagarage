SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE ApnaGarage;
GO

IF COL_LENGTH(N'dbo.vehicles', N'bike_image') IS NULL
BEGIN
  ALTER TABLE dbo.vehicles
    ADD bike_image NVARCHAR(MAX) NULL;
END;
GO

IF COL_LENGTH(N'dbo.bookings', N'bike_image') IS NULL
BEGIN
  ALTER TABLE dbo.bookings
    ADD bike_image NVARCHAR(MAX) NULL;
END;
GO

-- Verify columns exist (NVARCHAR(MAX) returns -1, not NULL)
SELECT
  COL_LENGTH(N'dbo.vehicles', N'bike_image') AS vehicle_bike_image_col,
  COL_LENGTH(N'dbo.bookings', N'bike_image') AS booking_bike_image_col;
GO
