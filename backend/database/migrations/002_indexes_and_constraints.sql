BEGIN;
CREATE INDEX IF NOT EXISTS ix_customers_mobile ON customers (garage_id, mobile);
CREATE INDEX IF NOT EXISTS ix_customers_name ON customers (garage_id, lower(full_name));
CREATE INDEX IF NOT EXISTS ix_vehicles_customer ON vehicles (garage_id, customer_id);
CREATE INDEX IF NOT EXISTS ix_bookings_status_date ON bookings (garage_id, status, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_orders_status_date ON service_orders (garage_id, status, opened_at DESC);
CREATE INDEX IF NOT EXISTS ix_invoices_created ON invoices (garage_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ix_payments_invoice ON payments (garage_id, invoice_id, received_at DESC);
CREATE INDEX IF NOT EXISTS ix_expenses_date ON expenses (garage_id, expense_date DESC);
CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_booking
  ON service_orders (garage_id, booking_id) WHERE booking_id IS NOT NULL;
COMMIT;
