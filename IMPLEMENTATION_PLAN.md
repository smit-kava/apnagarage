# Apna Garage — Implementation plan

## Product decisions
- Small local garage; no customer account or app install required for first booking.
- Customers can call, walk in, or submit a simple public booking form.
- Owner/admin PWA is Gujarati-first and designed for a phone.
- Owner's daily home screen has four primary actions: નવી સર્વિસ, ગ્રાહક શોધો, ચાલુ કામ, બિલ બનાવો.
- Only configured services: સામાન્ય સર્વિસ, ઓઇલ બદલવું, રિપેરિંગ.
- Only payment methods: CASH and UPI.
- Billing is a simple itemized invoice; no GST calculations until business requirements confirm them.

## Customer journey
1. Customer sees garage sign/QR code or receives booking link by WhatsApp.
2. Opens booking page in browser; no app install or account creation.
3. Enters name, mobile, vehicle number/type, service and optional complaint.
4. Booking is saved as ONLINE.
5. Owner sees booking in admin and calls customer to confirm.
6. Customer brings vehicle; owner creates/links customer and vehicle records and starts service.

For phone/walk-in customers, owner enters their details in the admin PWA. Search existing customer by mobile first to avoid duplicates.

## Owner journey
1. Login with owner mobile and password.
2. Search by mobile or customer name.
3. Existing customer: select saved vehicle; new customer: add customer then vehicle.
4. Select service and record complaint; create service order.
5. Update status: RECEIVED → IN_PROGRESS → READY → DELIVERED.
6. Create simple invoice with labour/parts rows and optional discount.
7. Record one or more Cash/UPI payments. Show paid and remaining balance.

## Screens
- Login
- Gujarati dashboard
- New service / customer lookup
- Customer detail and vehicles
- Add customer
- Add vehicle
- Bookings list
- Active service orders and status actions
- Invoice creation and invoice history
- Settings (garage name/address/phone/service list)

## API groups
- Auth: POST /auth/setup-owner (one-time), POST /auth/login
- Public: GET /public/service-types, POST /public/bookings
- Customers: GET /customers/search?q=, POST /customers
- Vehicles: POST /vehicles
- Bookings: GET /bookings
- Service orders: GET/POST /service-orders, PATCH /service-orders/:id/status
- Billing: GET/POST /invoices, POST /invoices/:invoiceId/payments
- Health: GET /health
- Swagger: /api-docs

## Data and security rules
- Every private query is scoped by authenticated garage_id.
- Public booking only creates a booking; it must not reveal customer records.
- Normalize Indian mobile numbers before insert/search.
- Enforce one customer mobile per garage and one registration number per garage.
- Never expose password_hash. Hash passwords with bcrypt.
- Turn off ALLOW_OWNER_SETUP after initial owner creation.
- Use HTTPS in production, rotate JWT secret, set strict CORS, add backups and test restore.
- PWA caches static app assets only; do not cache private API responses.
- Invoice totals are snapshots; payment rows are append-only. Corrections should be represented by adjustment/refund workflow, not silent edits.
- Validate customer/vehicle/garage relationships in transactions.

## Phases
### Phase 1 — usable owner MVP
Authentication, customer lookup, add customer/vehicle, create service, active work status.
### Phase 2 — billing
Invoice items, discount, Cash/UPI payments, outstanding balance and print-friendly invoice.
### Phase 3 — customer convenience
Public booking, QR code, click-to-call/WhatsApp, booking confirmation process.
### Phase 4 — reliability
PWA install, offline-safe unsent draft indicator, backup/restore, security review, real-device testing.

## Acceptance tests
- Existing mobile search finds the right customer and all their vehicles.
- New mobile creates one customer; duplicate mobile does not create duplicate customer.
- Duplicate registration is rejected.
- A customer can book without creating an account.
- Public booking does not disclose private customer data.
- Owner can start a service and move it through statuses.
- Invoice cannot be created twice for the same order.
- Partial Cash/UPI payment updates balance correctly; overpayment is rejected.
- Reloading PWA does not expose private records offline.
