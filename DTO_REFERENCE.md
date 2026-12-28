# API DTO reference

The executable Zod schemas live in `backend/src/dtos/schemas.ts`.

| DTO | Fields |
|---|---|
| SetupOwnerDto | garageId, fullName, mobile, password |
| LoginDto | garageId, mobile, password |
| CustomerDto | fullName, mobile, address?, notes? |
| VehicleDto | customerId, registrationNumber, vehicleType, brand?, model?, notes? |
| PublicBookingDto | customerName, customerMobile, vehicleRegistration?, vehicleType, serviceTypeId?, complaint?, preferredDate? |
| ServiceOrderDto | customerId, vehicleId, serviceTypeId?, complaint?, bookingId? |
| UpdateStatusDto | status, note? |
| InvoiceDto | serviceOrderId, discount, items[{description, quantity, unitPrice}] |
| PaymentDto | amount, paymentMethod(CASH/UPI), referenceNumber?, notes? |

All money is INR numeric with two decimal places in PostgreSQL. Do not accept totals from the browser; the API calculates invoice totals.
