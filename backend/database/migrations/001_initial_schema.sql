BEGIN;

CREATE TABLE IF NOT EXISTS garages (
  garage_id BIGSERIAL PRIMARY KEY,
  garage_name VARCHAR(150) NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  phone VARCHAR(20) NOT NULL DEFAULT '',
  currency CHAR(3) NOT NULL DEFAULT 'INR',
  default_language VARCHAR(5) NOT NULL DEFAULT 'gu',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_users (
  user_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'OWNER' CHECK (role IN ('OWNER','STAFF')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (garage_id, mobile),
  UNIQUE (garage_id, user_id)
);

CREATE TABLE IF NOT EXISTS customers (
  customer_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (garage_id, mobile),
  UNIQUE (garage_id, customer_id)
);

CREATE TABLE IF NOT EXISTS vehicles (
  vehicle_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  customer_id BIGINT NOT NULL,
  registration_number VARCHAR(20) NOT NULL,
  vehicle_type VARCHAR(20) NOT NULL CHECK (vehicle_type IN ('BIKE','SCOOTER','OTHER')),
  brand VARCHAR(80) NOT NULL DEFAULT '',
  model VARCHAR(100) NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (garage_id, registration_number),
  FOREIGN KEY (garage_id, customer_id) REFERENCES customers(garage_id, customer_id),
  UNIQUE (garage_id, vehicle_id)
);

CREATE TABLE IF NOT EXISTS service_types (
  service_type_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  name_gu VARCHAR(100) NOT NULL,
  name_en VARCHAR(100) NOT NULL,
  default_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (default_price >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  UNIQUE (garage_id, name_gu),
  UNIQUE (garage_id, service_type_id)
);

CREATE TABLE IF NOT EXISTS bookings (
  booking_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  customer_id BIGINT,
  vehicle_id BIGINT,
  customer_name VARCHAR(150) NOT NULL,
  customer_mobile VARCHAR(15) NOT NULL,
  vehicle_registration VARCHAR(20) NOT NULL DEFAULT '',
  vehicle_type VARCHAR(20) NOT NULL DEFAULT 'OTHER' CHECK (vehicle_type IN ('BIKE','SCOOTER','OTHER')),
  service_type_id BIGINT,
  complaint TEXT NOT NULL DEFAULT '',
  preferred_date DATE,
  source VARCHAR(20) NOT NULL DEFAULT 'WALK_IN' CHECK (source IN ('ONLINE','PHONE','WALK_IN')),
  status VARCHAR(24) NOT NULL DEFAULT 'BOOKED' CHECK (status IN ('BOOKED','RECEIVED','IN_PROGRESS','READY','DELIVERED','CANCELLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (garage_id, customer_id) REFERENCES customers(garage_id, customer_id),
  FOREIGN KEY (garage_id, vehicle_id) REFERENCES vehicles(garage_id, vehicle_id),
  FOREIGN KEY (garage_id, service_type_id) REFERENCES service_types(garage_id, service_type_id)
);

CREATE TABLE IF NOT EXISTS service_orders (
  service_order_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  booking_id BIGINT,
  customer_id BIGINT NOT NULL,
  vehicle_id BIGINT NOT NULL,
  service_type_id BIGINT,
  complaint TEXT NOT NULL DEFAULT '',
  status VARCHAR(24) NOT NULL DEFAULT 'RECEIVED' CHECK (status IN ('RECEIVED','IN_PROGRESS','READY','DELIVERED','CANCELLED')),
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ,
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (garage_id, customer_id) REFERENCES customers(garage_id, customer_id),
  FOREIGN KEY (garage_id, vehicle_id) REFERENCES vehicles(garage_id, vehicle_id),
  FOREIGN KEY (garage_id, service_type_id) REFERENCES service_types(garage_id, service_type_id),
  FOREIGN KEY (booking_id) REFERENCES bookings(booking_id),
  UNIQUE (garage_id, service_order_id)
);

CREATE TABLE IF NOT EXISTS invoices (
  invoice_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  service_order_id BIGINT NOT NULL,
  invoice_number VARCHAR(40) NOT NULL,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  total NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (garage_id, invoice_number),
  UNIQUE (garage_id, service_order_id),
  FOREIGN KEY (garage_id, service_order_id) REFERENCES service_orders(garage_id, service_order_id),
  UNIQUE (garage_id, invoice_id)
);

CREATE TABLE IF NOT EXISTS invoice_items (
  invoice_item_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL,
  invoice_id BIGINT NOT NULL,
  description VARCHAR(200) NOT NULL,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  line_total NUMERIC(12,2) NOT NULL CHECK (line_total >= 0),
  FOREIGN KEY (garage_id, invoice_id) REFERENCES invoices(garage_id, invoice_id)
);

CREATE TABLE IF NOT EXISTS payments (
  payment_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL,
  invoice_id BIGINT NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  payment_method VARCHAR(10) NOT NULL CHECK (payment_method IN ('CASH','UPI')),
  reference_number VARCHAR(100) NOT NULL DEFAULT '',
  received_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (garage_id, invoice_id) REFERENCES invoices(garage_id, invoice_id)
);

CREATE TABLE IF NOT EXISTS expenses (
  expense_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  description VARCHAR(200) NOT NULL,
  amount NUMERIC(12,2) NOT NULL CHECK (amount > 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method VARCHAR(10) CHECK (payment_method IN ('CASH','UPI')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_status_history (
  history_id BIGSERIAL PRIMARY KEY,
  garage_id BIGINT NOT NULL REFERENCES garages(garage_id),
  service_order_id BIGINT NOT NULL,
  old_status VARCHAR(24),
  new_status VARCHAR(24) NOT NULL,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  note TEXT NOT NULL DEFAULT '',
  FOREIGN KEY (garage_id, service_order_id) REFERENCES service_orders(garage_id, service_order_id)
);

COMMIT;
