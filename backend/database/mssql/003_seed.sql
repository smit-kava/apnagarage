SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

USE ApnaGarage;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.garages WHERE garage_id = 1)
BEGIN
  SET IDENTITY_INSERT dbo.garages ON;
  INSERT INTO dbo.garages (garage_id, garage_name, address, phone, currency, default_language)
  VALUES (1, N'Apna Garage', N'', N'', N'INR', N'gu');
  SET IDENTITY_INSERT dbo.garages OFF;
END
ELSE
BEGIN
  UPDATE dbo.garages
  SET garage_name = N'Apna Garage',
      currency = N'INR',
      default_language = N'gu',
      updated_at = SYSDATETIMEOFFSET()
  WHERE garage_id = 1;
END;
GO

INSERT INTO dbo.service_types (garage_id, name_gu, name_en, default_price, sort_order)
SELECT v.garage_id, v.name_gu, v.name_en, v.default_price, v.sort_order
FROM (
  VALUES
    (CAST(1 AS BIGINT), N'સામાન્ય સર્વિસ', N'General Service', CAST(0 AS DECIMAL(12,2)), CAST(1 AS SMALLINT)),
    (CAST(1 AS BIGINT), N'ઓઇલ બદલવું', N'Oil Change', CAST(0 AS DECIMAL(12,2)), CAST(2 AS SMALLINT)),
    (CAST(1 AS BIGINT), N'રિપેરિંગ', N'Repairing', CAST(0 AS DECIMAL(12,2)), CAST(3 AS SMALLINT))
) AS v(garage_id, name_gu, name_en, default_price, sort_order)
WHERE NOT EXISTS (
  SELECT 1
  FROM dbo.service_types st
  WHERE st.garage_id = v.garage_id AND st.name_gu = v.name_gu
);
GO

-- Default Admin (OWNER) account for initial sign-in (default password: Garage@12345!).
-- Change this password after first sign-in in production.
IF NOT EXISTS (
  SELECT 1
  FROM dbo.app_users
  WHERE garage_id = 1 AND role = N'OWNER'
)
BEGIN
  INSERT INTO dbo.app_users (garage_id, full_name, mobile, username, password_hash, role, is_active)
  VALUES (
    1,
    N'Admin',
    N'9638986705',
    N'Admin',
    N'$2a$12$tExWEBj7jxj7s3OIsj8ooOr2CWgkASMEBSO7u7nS9VLXmEALtSbum',
    N'OWNER',
    1
  );
END;
GO
