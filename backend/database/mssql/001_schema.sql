SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF DB_ID(N'ApnaGarage') IS NULL
BEGIN
  CREATE DATABASE ApnaGarage;
END;
GO

USE ApnaGarage;
GO

IF OBJECT_ID(N'dbo.garages', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.garages (
    garage_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_name NVARCHAR(150) NOT NULL,
    address NVARCHAR(MAX) NOT NULL CONSTRAINT DF_garages_address DEFAULT N'',
    phone NVARCHAR(20) NOT NULL CONSTRAINT DF_garages_phone DEFAULT N'',
    currency NCHAR(3) NOT NULL CONSTRAINT DF_garages_currency DEFAULT N'INR',
    default_language NVARCHAR(5) NOT NULL CONSTRAINT DF_garages_lang DEFAULT N'gu',
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_garages_created_at DEFAULT SYSDATETIMEOFFSET(),
    updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_garages_updated_at DEFAULT SYSDATETIMEOFFSET()
  );
END;
GO

IF OBJECT_ID(N'dbo.app_users', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.app_users (
    user_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    full_name NVARCHAR(150) NOT NULL,
    mobile NVARCHAR(15) NOT NULL,
    username NVARCHAR(60) NULL,
    password_hash NVARCHAR(MAX) NOT NULL,
    role NVARCHAR(20) NOT NULL CONSTRAINT DF_app_users_role DEFAULT N'OWNER',
    is_active BIT NOT NULL CONSTRAINT DF_app_users_is_active DEFAULT 1,
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_app_users_created_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_app_users_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT CK_app_users_role CHECK (role IN (N'OWNER', N'STAFF')),
    CONSTRAINT UQ_app_users_garage_mobile UNIQUE (garage_id, mobile),
    CONSTRAINT UQ_app_users_garage_user UNIQUE (garage_id, user_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.customers', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.customers (
    customer_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    assigned_mechanic_id BIGINT NULL,
    full_name NVARCHAR(150) NOT NULL,
    mobile NVARCHAR(15) NOT NULL,
    address NVARCHAR(MAX) NOT NULL CONSTRAINT DF_customers_address DEFAULT N'',
    notes NVARCHAR(MAX) NOT NULL CONSTRAINT DF_customers_notes DEFAULT N'',
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_customers_created_at DEFAULT SYSDATETIMEOFFSET(),
    updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_customers_updated_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_customers_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_customers_assigned_mechanic FOREIGN KEY (garage_id, assigned_mechanic_id) REFERENCES dbo.app_users (garage_id, user_id),
    CONSTRAINT UQ_customers_garage_mobile UNIQUE (garage_id, mobile),
    CONSTRAINT UQ_customers_garage_customer UNIQUE (garage_id, customer_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.vehicles', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.vehicles (
    vehicle_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    customer_id BIGINT NOT NULL,
    registration_number NVARCHAR(20) NOT NULL,
    vehicle_type NVARCHAR(20) NOT NULL,
    brand NVARCHAR(80) NOT NULL CONSTRAINT DF_vehicles_brand DEFAULT N'',
    model NVARCHAR(100) NOT NULL CONSTRAINT DF_vehicles_model DEFAULT N'',
    notes NVARCHAR(MAX) NOT NULL CONSTRAINT DF_vehicles_notes DEFAULT N'',
    bike_image NVARCHAR(MAX) NULL,
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_vehicles_created_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_vehicles_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_vehicles_customer FOREIGN KEY (garage_id, customer_id) REFERENCES dbo.customers (garage_id, customer_id),
    CONSTRAINT CK_vehicles_type CHECK (vehicle_type IN (N'BIKE', N'SCOOTER', N'OTHER')),
    CONSTRAINT UQ_vehicles_garage_reg UNIQUE (garage_id, registration_number),
    CONSTRAINT UQ_vehicles_garage_vehicle UNIQUE (garage_id, vehicle_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.service_types', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.service_types (
    service_type_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    name_gu NVARCHAR(100) NOT NULL,
    name_en NVARCHAR(100) NOT NULL,
    default_price DECIMAL(12,2) NOT NULL CONSTRAINT DF_service_types_price DEFAULT 0,
    is_active BIT NOT NULL CONSTRAINT DF_service_types_active DEFAULT 1,
    sort_order SMALLINT NOT NULL CONSTRAINT DF_service_types_sort DEFAULT 0,
    CONSTRAINT FK_service_types_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT CK_service_types_price CHECK (default_price >= 0),
    CONSTRAINT UQ_service_types_garage_name_gu UNIQUE (garage_id, name_gu),
    CONSTRAINT UQ_service_types_garage_id UNIQUE (garage_id, service_type_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.bookings', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.bookings (
    booking_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    customer_id BIGINT NULL,
    vehicle_id BIGINT NULL,
    customer_name NVARCHAR(150) NOT NULL,
    customer_mobile NVARCHAR(15) NOT NULL,
    vehicle_registration NVARCHAR(20) NOT NULL CONSTRAINT DF_bookings_reg DEFAULT N'',
    vehicle_type NVARCHAR(20) NOT NULL CONSTRAINT DF_bookings_type DEFAULT N'OTHER',
    service_type_id BIGINT NULL,
    complaint NVARCHAR(MAX) NOT NULL CONSTRAINT DF_bookings_complaint DEFAULT N'',
    bike_image NVARCHAR(MAX) NULL,
    preferred_date DATE NULL,
    source NVARCHAR(20) NOT NULL CONSTRAINT DF_bookings_source DEFAULT N'WALK_IN',
    status NVARCHAR(24) NOT NULL CONSTRAINT DF_bookings_status DEFAULT N'BOOKED',
    otp_verified BIT NOT NULL CONSTRAINT DF_bookings_otp_verified DEFAULT 0,
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_bookings_created_at DEFAULT SYSDATETIMEOFFSET(),
    updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_bookings_updated_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_bookings_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_bookings_customer FOREIGN KEY (garage_id, customer_id) REFERENCES dbo.customers (garage_id, customer_id),
    CONSTRAINT FK_bookings_vehicle FOREIGN KEY (garage_id, vehicle_id) REFERENCES dbo.vehicles (garage_id, vehicle_id),
    CONSTRAINT FK_bookings_service_type FOREIGN KEY (garage_id, service_type_id) REFERENCES dbo.service_types (garage_id, service_type_id),
    CONSTRAINT CK_bookings_vehicle_type CHECK (vehicle_type IN (N'BIKE', N'SCOOTER', N'OTHER')),
    CONSTRAINT CK_bookings_source CHECK (source IN (N'ONLINE', N'PHONE', N'WALK_IN')),
    CONSTRAINT CK_bookings_status CHECK (status IN (N'PENDING_OTP', N'BOOKED', N'RECEIVED', N'IN_PROGRESS', N'READY', N'DELIVERED', N'CANCELLED'))
  );
END;
GO

IF OBJECT_ID(N'dbo.booking_otps', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.booking_otps (
    otp_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    booking_id BIGINT NOT NULL,
    mobile NVARCHAR(15) NOT NULL,
    otp_hash NVARCHAR(128) NOT NULL,
    attempts INT NOT NULL CONSTRAINT DF_booking_otps_attempts DEFAULT 0,
    expires_at DATETIMEOFFSET(7) NOT NULL,
    verified_at DATETIMEOFFSET(7) NULL,
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_booking_otps_created_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_booking_otps_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_booking_otps_booking FOREIGN KEY (booking_id) REFERENCES dbo.bookings (booking_id),
    CONSTRAINT CK_booking_otps_attempts CHECK (attempts >= 0)
  );
END;
GO

IF OBJECT_ID(N'dbo.service_orders', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.service_orders (
    service_order_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    booking_id BIGINT NULL,
    customer_id BIGINT NOT NULL,
    vehicle_id BIGINT NOT NULL,
    service_type_id BIGINT NULL,
    complaint NVARCHAR(MAX) NOT NULL CONSTRAINT DF_service_orders_complaint DEFAULT N'',
    status NVARCHAR(24) NOT NULL CONSTRAINT DF_service_orders_status DEFAULT N'RECEIVED',
    opened_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_service_orders_opened_at DEFAULT SYSDATETIMEOFFSET(),
    completed_at DATETIMEOFFSET(7) NULL,
    notes NVARCHAR(MAX) NOT NULL CONSTRAINT DF_service_orders_notes DEFAULT N'',
    CONSTRAINT FK_service_orders_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_service_orders_customer FOREIGN KEY (garage_id, customer_id) REFERENCES dbo.customers (garage_id, customer_id),
    CONSTRAINT FK_service_orders_vehicle FOREIGN KEY (garage_id, vehicle_id) REFERENCES dbo.vehicles (garage_id, vehicle_id),
    CONSTRAINT FK_service_orders_service_type FOREIGN KEY (garage_id, service_type_id) REFERENCES dbo.service_types (garage_id, service_type_id),
    CONSTRAINT FK_service_orders_booking FOREIGN KEY (booking_id) REFERENCES dbo.bookings (booking_id),
    CONSTRAINT CK_service_orders_status CHECK (status IN (N'RECEIVED', N'IN_PROGRESS', N'READY', N'DELIVERED', N'CANCELLED')),
    CONSTRAINT UQ_service_orders_garage_order UNIQUE (garage_id, service_order_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.invoices', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.invoices (
    invoice_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    service_order_id BIGINT NOT NULL,
    invoice_number NVARCHAR(40) NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL CONSTRAINT DF_invoices_subtotal DEFAULT 0,
    discount DECIMAL(12,2) NOT NULL CONSTRAINT DF_invoices_discount DEFAULT 0,
    total DECIMAL(12,2) NOT NULL CONSTRAINT DF_invoices_total DEFAULT 0,
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_invoices_created_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_invoices_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_invoices_service_order FOREIGN KEY (garage_id, service_order_id) REFERENCES dbo.service_orders (garage_id, service_order_id),
    CONSTRAINT CK_invoices_subtotal CHECK (subtotal >= 0),
    CONSTRAINT CK_invoices_discount CHECK (discount >= 0),
    CONSTRAINT CK_invoices_total CHECK (total >= 0),
    CONSTRAINT UQ_invoices_garage_number UNIQUE (garage_id, invoice_number),
    CONSTRAINT UQ_invoices_garage_order UNIQUE (garage_id, service_order_id),
    CONSTRAINT UQ_invoices_garage_invoice UNIQUE (garage_id, invoice_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.invoice_items', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.invoice_items (
    invoice_item_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    invoice_id BIGINT NOT NULL,
    description NVARCHAR(200) NOT NULL,
    quantity DECIMAL(10,2) NOT NULL CONSTRAINT DF_invoice_items_qty DEFAULT 1,
    unit_price DECIMAL(12,2) NOT NULL CONSTRAINT DF_invoice_items_price DEFAULT 0,
    line_total DECIMAL(12,2) NOT NULL,
    CONSTRAINT FK_invoice_items_invoice FOREIGN KEY (garage_id, invoice_id) REFERENCES dbo.invoices (garage_id, invoice_id),
    CONSTRAINT CK_invoice_items_qty CHECK (quantity > 0),
    CONSTRAINT CK_invoice_items_price CHECK (unit_price >= 0),
    CONSTRAINT CK_invoice_items_total CHECK (line_total >= 0)
  );
END;
GO

IF OBJECT_ID(N'dbo.payments', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.payments (
    payment_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    invoice_id BIGINT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    payment_method NVARCHAR(10) NOT NULL,
    reference_number NVARCHAR(100) NOT NULL CONSTRAINT DF_payments_ref DEFAULT N'',
    received_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_payments_received_at DEFAULT SYSDATETIMEOFFSET(),
    notes NVARCHAR(MAX) NOT NULL CONSTRAINT DF_payments_notes DEFAULT N'',
    CONSTRAINT FK_payments_invoice FOREIGN KEY (garage_id, invoice_id) REFERENCES dbo.invoices (garage_id, invoice_id),
    CONSTRAINT CK_payments_amount CHECK (amount > 0),
    CONSTRAINT CK_payments_method CHECK (payment_method IN (N'CASH', N'UPI'))
  );
END;
GO

IF OBJECT_ID(N'dbo.expenses', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.expenses (
    expense_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    description NVARCHAR(200) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    expense_date DATE NOT NULL CONSTRAINT DF_expenses_date DEFAULT CAST(GETDATE() AS DATE),
    payment_method NVARCHAR(10) NULL,
    notes NVARCHAR(MAX) NOT NULL CONSTRAINT DF_expenses_notes DEFAULT N'',
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_expenses_created_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_expenses_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT CK_expenses_amount CHECK (amount > 0),
    CONSTRAINT CK_expenses_method CHECK (payment_method IN (N'CASH', N'UPI'))
  );
END;
GO

IF OBJECT_ID(N'dbo.order_status_history', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.order_status_history (
    history_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    service_order_id BIGINT NOT NULL,
    old_status NVARCHAR(24) NULL,
    new_status NVARCHAR(24) NOT NULL,
    changed_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_order_history_changed_at DEFAULT SYSDATETIMEOFFSET(),
    note NVARCHAR(MAX) NOT NULL CONSTRAINT DF_order_history_note DEFAULT N'',
    CONSTRAINT FK_order_history_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT FK_order_history_order FOREIGN KEY (garage_id, service_order_id) REFERENCES dbo.service_orders (garage_id, service_order_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.mechanic_profiles', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.mechanic_profiles (
    garage_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    specialization NVARCHAR(150) NOT NULL CONSTRAINT DF_mechanic_profiles_spec DEFAULT N'',
    CONSTRAINT PK_mechanic_profiles PRIMARY KEY (garage_id, user_id),
    CONSTRAINT FK_mechanic_profiles_user FOREIGN KEY (garage_id, user_id) REFERENCES dbo.app_users (garage_id, user_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.workshop_machines', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.workshop_machines (
    machine_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    name NVARCHAR(150) NOT NULL,
    code NVARCHAR(60) NOT NULL,
    condition NVARCHAR(20) NOT NULL CONSTRAINT DF_workshop_machines_condition DEFAULT N'AVAILABLE',
    notes NVARCHAR(MAX) NOT NULL CONSTRAINT DF_workshop_machines_notes DEFAULT N'',
    deleted_at DATETIMEOFFSET(7) NULL,
    updated_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_workshop_machines_updated_at DEFAULT SYSDATETIMEOFFSET(),
    CONSTRAINT FK_workshop_machines_garage FOREIGN KEY (garage_id) REFERENCES dbo.garages (garage_id),
    CONSTRAINT CK_workshop_machines_condition CHECK (condition IN (N'AVAILABLE', N'IN_USE', N'MAINTENANCE')),
    CONSTRAINT UQ_workshop_machines_garage_machine UNIQUE (garage_id, machine_id)
  );
END;
GO

IF OBJECT_ID(N'dbo.mechanic_jobs', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.mechanic_jobs (
    job_id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    garage_id BIGINT NOT NULL,
    mechanic_id BIGINT NOT NULL,
    machine_id BIGINT NULL,
    title NVARCHAR(200) NOT NULL,
    status NVARCHAR(20) NOT NULL CONSTRAINT DF_mechanic_jobs_status DEFAULT N'ASSIGNED',
    created_at DATETIMEOFFSET(7) NOT NULL CONSTRAINT DF_mechanic_jobs_created_at DEFAULT SYSDATETIMEOFFSET(),
    started_at DATETIMEOFFSET(7) NULL,
    completed_at DATETIMEOFFSET(7) NULL,
    CONSTRAINT FK_mechanic_jobs_mechanic FOREIGN KEY (garage_id, mechanic_id) REFERENCES dbo.app_users (garage_id, user_id),
    CONSTRAINT FK_mechanic_jobs_machine FOREIGN KEY (garage_id, machine_id) REFERENCES dbo.workshop_machines (garage_id, machine_id),
    CONSTRAINT CK_mechanic_jobs_status CHECK (status IN (N'ASSIGNED', N'WORKING', N'COMPLETED'))
  );
END;
GO
