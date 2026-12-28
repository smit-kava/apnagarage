import { z } from 'zod';

export const mobileSchema = z.string().trim().regex(/^[6-9]\d{9}$/, 'Enter a valid 10-digit Indian mobile number');

export const setupOwnerDto = z.object({
  garageId: z.coerce.number().int().positive(),
  username: z.string().regex(/^[a-zA-Z0-9_.-]{3,60}$/).default('Admin'),
  fullName: z.string().trim().min(2).max(150),
  mobile: mobileSchema,
  password: z.string().min(6).max(100)
});

export const loginDto = z.object({
  garageId: z.coerce.number().int().positive(),
  mobile: z.string().trim().min(3).max(60),
  password: z.string().min(1).max(100)
});

export const customerDto = z.object({
  fullName: z.string().trim().min(2).max(150),
  mobile: mobileSchema,
  address: z.string().trim().max(500).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  assignedMechanicId: z.coerce.number().int().positive().nullable().optional()
});

export const vehicleDto = z.object({
  customerId: z.coerce.number().int().positive(),
  registrationNumber: z.string().trim().min(4).max(20).transform(v => v.toUpperCase().replace(/\\s+/g, ' ')),
  vehicleType: z.enum(['BIKE', 'SCOOTER', 'OTHER']),
  brand: z.string().trim().max(80).optional().default(''),
  model: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  bikeImage: z.string().max(4_000_000).optional().nullable().default(null)
});

export const bookingDto = z.object({
  customerName: z.string().trim().min(2).max(150),
  customerMobile: mobileSchema,
  vehicleRegistration: z.string().trim().max(20).optional().default(''),
  vehicleType: z.enum(['BIKE', 'SCOOTER', 'OTHER']).default('OTHER'),
  serviceTypeId: z.coerce.number().int().positive().optional().nullable(),
  complaint: z.string().trim().max(2000).optional().default(''),
  preferredDate: z.string().date().optional().nullable(),
  bikeImage: z.string().max(4_000_000).optional().nullable().default(null)
});

export const verifyBookingOtpDto = z.object({
  otp: z.string().trim().regex(/^\d{6}$/, 'Enter a valid 6-digit OTP')
});

export const serviceOrderDto = z.object({
  customerId: z.coerce.number().int().positive(),
  vehicleId: z.coerce.number().int().positive(),
  serviceTypeId: z.coerce.number().int().positive().optional().nullable(),
  complaint: z.string().trim().max(2000).optional().default(''),
  bookingId: z.coerce.number().int().positive().optional().nullable()
});

export const statusDto = z.object({
  status: z.enum(['RECEIVED', 'IN_PROGRESS', 'READY', 'DELIVERED', 'CANCELLED']),
  note: z.string().trim().max(500).optional().default('')
});

export const invoiceItemDto = z.object({
  description: z.string().trim().min(1).max(200),
  quantity: z.coerce.number().positive().max(9999),
  unitPrice: z.coerce.number().min(0).max(10000000)
});

export const invoiceDto = z.object({
  serviceOrderId: z.coerce.number().int().positive(),
  discount: z.coerce.number().min(0).default(0),
  items: z.array(invoiceItemDto).min(1).max(50)
});

export const updateInvoiceDto = z.object({
  discount: z.coerce.number().min(0).default(0),
  items: z.array(invoiceItemDto).min(1).max(50)
});

export const paymentDto = z.object({
  amount: z.coerce.number().positive().max(10000000),
  paymentMethod: z.enum(['CASH', 'UPI']),
  referenceNumber: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(500).optional().default('')
});

export type CustomerInput = z.infer<typeof customerDto>;
export type VehicleInput = z.infer<typeof vehicleDto>;
export type BookingInput = z.infer<typeof bookingDto>;
