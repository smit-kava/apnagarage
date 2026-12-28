import type { TranslationKey } from '../i18n/resources';

export type VehicleType = 'BIKE' | 'SCOOTER' | 'OTHER';

export type OrderStatus =
  | 'RECEIVED'
  | 'IN_PROGRESS'
  | 'READY'
  | 'DELIVERED'
  | 'CANCELLED';

export type PaymentMethod = 'CASH' | 'UPI';

export type UserRole = 'OWNER' | 'STAFF';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface AuthUserData {
  userId: number;
  garageId: number;
  fullName: string;
  mobile?: string;
  role: UserRole;
}

export interface LoginPayload {
  garageId: number;
  mobile: string;
  password: string;
}

export interface LoginResult {
  token: string;
  user: AuthUserData;
}

export interface VehicleData {
  vehicleId: number;
  registrationNumber: string;
  vehicleType: VehicleType;
  brand: string;
  model: string;
  bikeImage?: string | null;
}

export interface CustomerData {
  customer_id: number;
  full_name: string;
  mobile: string;
  address: string;
  assigned_mechanic_id?: number | null;
  mechanic_name?: string | null;
  created_at?: string;
  vehicles?: VehicleData[];
}

export interface SaveCustomerPayload {
  fullName: string;
  mobile: string;
  address?: string;
  notes?: string;
  assignedMechanicId?: number | null;
}

export interface ServiceTypeData {
  id: number;
  name_gu: string;
  name_en: string;
}

export interface OrderData {
  service_order_id: number;
  status: OrderStatus;
  complaint: string;
  full_name: string;
  mobile: string;
  registration_number: string;
  brand: string;
  model: string;
  service_name: string | null;
  bike_image?: string | null;
}

export interface BookingData {
  booking_id: number;
  customer_name: string;
  customer_mobile: string;
  vehicle_registration: string;
  vehicle_type?: VehicleType;
  complaint?: string;
  bike_image?: string | null;
  preferred_date?: string | null;
  status: string;
  otp_verified?: boolean;
  source?: string;
  created_at?: string;
}

export interface CreateBookingPayload {
  customerName: string;
  customerMobile: string;
  vehicleRegistration: string;
  vehicleType: VehicleType;
  serviceTypeId: number | null;
  complaint: string;
  preferredDate: string | null;
  bikeImage?: string | null;
}

export interface PublicBookingResult {
  booking_id: number;
  customer_name: string;
  customer_mobile: string;
  vehicle_registration: string;
  status: string;
  otp_verified: boolean;
  otp_expires_in_seconds: number;
  created_at: string;
}

export interface VerifyBookingOtpResult {
  booking_id: number;
  status: string;
  otp_verified: boolean;
}

export interface InvoiceItemData {
  invoice_item_id: number;
  description: string;
  quantity: string;
  unit_price: string;
  line_total: string;
}

export interface InvoiceData {
  invoice_id: number;
  service_order_id?: number;
  invoice_number: string;
  subtotal?: string;
  discount?: string;
  total: string;
  paid: string;
  balance: string;
  created_at?: string;
  order_status?: OrderStatus;
  customer_name?: string;
  customer_mobile?: string;
  registration_number?: string;
  vehicle_brand?: string;
  vehicle_model?: string;
  items?: InvoiceItemData[];
}

export interface CreateInvoicePayload {
  serviceOrderId: number;
  discount: number;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export interface UpdateInvoicePayload {
  discount: number;
  items: Array<{
    description: string;
    quantity: number;
    unitPrice: number;
  }>;
}

export interface RecordPaymentPayload {
  amount: number;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

// Backward-compatible type aliases for existing imports
export type Vehicle = VehicleData;
export type Customer = CustomerData;
export type ServiceType = ServiceTypeData;
export type Order = OrderData;
export type Booking = BookingData;
export type Invoice = InvoiceData;

/**
 * Shared validation patterns and static option lists used across forms.
 */
export const VALIDATION_RULES = {
  MOBILE_REGEX: /^[6-9]\d{9}$/,
  OTP_REGEX: /^\d{6}$/,
  USERNAME_REGEX: /^[a-zA-Z0-9_.-]{3,60}$/,
  MIN_PASSWORD_LENGTH: 6,
  RESEND_COOLDOWN_SECONDS: 60,
} as const;

export const VEHICLE_TYPE_OPTIONS: ReadonlyArray<{
  value: VehicleType;
  labelKey: TranslationKey;
}> = [
    { value: 'BIKE', labelKey: 'bike' },
    { value: 'SCOOTER', labelKey: 'scooter' },
    { value: 'OTHER', labelKey: 'other' },
  ];

export const ORDER_STATUS_OPTIONS: ReadonlyArray<{
  value: OrderStatus;
  labelKey: TranslationKey;
}> = [
    { value: 'RECEIVED', labelKey: 'received' },
    { value: 'IN_PROGRESS', labelKey: 'inProgress' },
    { value: 'READY', labelKey: 'ready' },
    { value: 'DELIVERED', labelKey: 'delivered' },
    { value: 'CANCELLED', labelKey: 'cancelled' },
  ];

export const PAYMENT_METHOD_OPTIONS: ReadonlyArray<{
  value: PaymentMethod;
  labelKey: TranslationKey;
}> = [
    { value: 'CASH', labelKey: 'cash' },
    { value: 'UPI', labelKey: 'upi' },
  ];

/**
 * Domain model classes encapsulating formatting, normalization, and payload building.
 */
export class VehicleModel implements VehicleData {
  readonly vehicleId: number;
  readonly registrationNumber: string;
  readonly vehicleType: VehicleType;
  readonly brand: string;
  readonly model: string;
  readonly bikeImage: string | null;

  constructor(data: VehicleData) {
    this.vehicleId = data.vehicleId;
    this.registrationNumber = data.registrationNumber;
    this.vehicleType = data.vehicleType;
    this.brand = data.brand;
    this.model = data.model;
    this.bikeImage = data.bikeImage ?? null;
  }

  get displayTitle(): string {
    return `${this.registrationNumber} · ${this.brand} ${this.model}`.trim();
  }

  static normalizeRegistration(value: string): string {
    return value.replace(/\s+/g, '').toUpperCase();
  }
}

export class CustomerModel implements CustomerData {
  readonly customer_id: number;
  readonly full_name: string;
  readonly mobile: string;
  readonly address: string;
  readonly assigned_mechanic_id: number | null;
  readonly mechanic_name: string | null;
  readonly created_at?: string;
  readonly vehicles: VehicleModel[];

  constructor(data: CustomerData) {
    this.customer_id = data.customer_id;
    this.full_name = data.full_name;
    this.mobile = data.mobile;
    this.address = data.address;
    this.assigned_mechanic_id = data.assigned_mechanic_id ?? null;
    this.mechanic_name = data.mechanic_name ?? null;
    this.created_at = data.created_at;
    this.vehicles = (data.vehicles ?? []).map((v) => new VehicleModel(v));
  }

  get isAssigned(): boolean {
    return this.assigned_mechanic_id !== null;
  }

  findVehicleByRegistration(registration: string): VehicleModel | undefined {
    const normalized = VehicleModel.normalizeRegistration(registration);
    return this.vehicles.find(
      (v) => VehicleModel.normalizeRegistration(v.registrationNumber) === normalized
    );
  }

  static buildPayload(input: {
    fullName: string;
    mobile: string;
    address?: string;
    notes?: string;
    assignedMechanicId?: string | number | null;
  }): SaveCustomerPayload {
    const mechanicId =
      input.assignedMechanicId === undefined
        ? undefined
        : input.assignedMechanicId === '' || input.assignedMechanicId === null
          ? null
          : Number(input.assignedMechanicId);

    return {
      fullName: input.fullName.trim(),
      mobile: input.mobile.trim(),
      address: input.address?.trim() ?? '',
      notes: input.notes?.trim() ?? '',
      ...(mechanicId !== undefined ? { assignedMechanicId: mechanicId } : {}),
    };
  }
}

export class BookingModel implements BookingData {
  readonly booking_id: number;
  readonly customer_name: string;
  readonly customer_mobile: string;
  readonly vehicle_registration: string;
  readonly vehicle_type?: VehicleType;
  readonly complaint?: string;
  readonly bike_image?: string | null;
  readonly preferred_date?: string | null;
  readonly status: string;
  readonly otp_verified: boolean;
  readonly source?: string;
  readonly created_at?: string;

  constructor(data: BookingData) {
    this.booking_id = data.booking_id;
    this.customer_name = data.customer_name;
    this.customer_mobile = data.customer_mobile;
    this.vehicle_registration = data.vehicle_registration;
    this.vehicle_type = data.vehicle_type;
    this.complaint = data.complaint;
    this.bike_image = data.bike_image ?? null;
    this.preferred_date = data.preferred_date;
    this.status = data.status;
    this.otp_verified = Boolean(data.otp_verified);
    this.source = data.source;
    this.created_at = data.created_at;
  }

  get isPendingOtp(): boolean {
    return this.status === 'PENDING_OTP';
  }

  get formattedPreferredDate(): string | null {
    return this.preferred_date ? String(this.preferred_date).slice(0, 10) : null;
  }

  static todayIsoDate(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  static buildPayload(input: {
    customerName: string;
    customerMobile: string;
    vehicleRegistration: string;
    vehicleType: VehicleType;
    serviceTypeId: string;
    preferredDate: string;
    complaint: string;
    bikeImage?: string | null;
  }): CreateBookingPayload {
    return {
      customerName: input.customerName.trim(),
      customerMobile: input.customerMobile.trim(),
      vehicleRegistration: input.vehicleRegistration.trim().toUpperCase(),
      vehicleType: input.vehicleType,
      serviceTypeId: input.serviceTypeId ? Number(input.serviceTypeId) : null,
      preferredDate: input.preferredDate || null,
      complaint: input.complaint.trim(),
      bikeImage: input.bikeImage ?? null,
    };
  }
}

export class InvoiceModel implements InvoiceData {
  readonly invoice_id: number;
  readonly service_order_id?: number;
  readonly invoice_number: string;
  readonly subtotal: string;
  readonly discount: string;
  readonly total: string;
  readonly paid: string;
  readonly balance: string;
  readonly created_at?: string;
  readonly order_status?: OrderStatus;
  readonly customer_name?: string;
  readonly customer_mobile?: string;
  readonly registration_number?: string;
  readonly vehicle_brand?: string;
  readonly vehicle_model?: string;
  readonly items: InvoiceItemData[];

  constructor(data: InvoiceData) {
    this.invoice_id = data.invoice_id;
    this.service_order_id = data.service_order_id;
    this.invoice_number = data.invoice_number;
    this.subtotal = data.subtotal ?? data.total;
    this.discount = data.discount ?? '0';
    this.total = data.total;
    this.paid = data.paid;
    this.balance = data.balance;
    this.created_at = data.created_at;
    this.order_status = data.order_status;
    this.customer_name = data.customer_name;
    this.customer_mobile = data.customer_mobile;
    this.registration_number = data.registration_number;
    this.vehicle_brand = data.vehicle_brand;
    this.vehicle_model = data.vehicle_model;
    this.items = data.items ?? [];
  }

  get remainingBalance(): number {
    return Number(this.balance);
  }

  get isFullyPaid(): boolean {
    return this.remainingBalance <= 0;
  }

  get isReadyForDelivery(): boolean {
    return this.order_status === 'READY';
  }
}
