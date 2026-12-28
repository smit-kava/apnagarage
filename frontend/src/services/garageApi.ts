import type { DirectoryUser, Job, Machine, Mechanic } from '../features/workshop/types';
import {
  BookingModel,
  CustomerModel,
  InvoiceModel,
  type BookingData,
  type CreateBookingPayload,
  type CreateInvoicePayload,
  type CustomerData,
  type InvoiceData,
  type LoginPayload,
  type LoginResult,
  type OrderData,
  type OrderStatus,
  type PublicBookingResult,
  type RecordPaymentPayload,
  type SaveCustomerPayload,
  type ServiceTypeData,
  type UpdateInvoicePayload,
  type VehicleType,
  type VerifyBookingOtpResult,
} from '../types';
import { apiClient } from './api';

export const authApi = {
  login: (payload: LoginPayload) =>
    apiClient.post<LoginResult>('/auth/login', payload),
};

export const bookingApi = {
  getPublicGarage: () =>
    apiClient.get<{ garage_name: string; phone: string; address: string }>(
      '/public/garage'
    ),

  getServiceTypes: () =>
    apiClient.get<ServiceTypeData[]>('/public/service-types'),

  createPublicBooking: (payload: CreateBookingPayload) =>
    apiClient.post<PublicBookingResult>('/public/bookings', payload),

  verifyOtp: (bookingId: number, otp: string) =>
    apiClient.post<VerifyBookingOtpResult>(
      `/public/bookings/${bookingId}/verify-otp`,
      { otp }
    ),

  resendOtp: (bookingId: number) =>
    apiClient.post<PublicBookingResult>(
      `/public/bookings/${bookingId}/resend-otp`,
      {}
    ),

  listBookings: async () => {
    const rows = await apiClient.get<BookingData[]>('/bookings');
    return rows.map((row) => new BookingModel(row));
  },
};

export const customerApi = {
  list: async () => {
    const rows = await apiClient.get<CustomerData[]>('/customers');
    return rows.map((row) => new CustomerModel(row));
  },

  search: async (query: string) => {
    const rows = await apiClient.get<CustomerData[]>('/customers/search', {
      q: query,
    });
    return rows.map((row) => new CustomerModel(row));
  },

  save: async (payload: SaveCustomerPayload) => {
    const saved = await apiClient.post<CustomerData>('/customers', payload);
    return new CustomerModel(saved);
  },

  update: async (customerId: number, payload: SaveCustomerPayload) => {
    const updated = await apiClient.patch<CustomerData>(
      `/customers/${customerId}`,
      payload
    );
    return new CustomerModel(updated);
  },

  delete: (customerId: number) =>
    apiClient.delete<{ customer_id: number }>(`/customers/${customerId}`),

  createVehicle: (payload: {
    customerId: number;
    registrationNumber: string;
    vehicleType: VehicleType;
    brand: string;
    model: string;
    bikeImage?: string | null;
  }) => apiClient.post<{ vehicle_id: number }>('/vehicles', payload),
};

export const serviceOrderApi = {
  list: () => apiClient.get<OrderData[]>('/service-orders'),

  create: (payload: {
    customerId: number;
    vehicleId: number;
    complaint: string;
    serviceTypeId?: number | null;
    bookingId?: number | null;
  }) => apiClient.post('/service-orders', payload),

  updateStatus: (orderId: number, status: OrderStatus) =>
    apiClient.patch(`/service-orders/${orderId}/status`, { status }),
};

export const billingApi = {
  listInvoices: async () => {
    const rows = await apiClient.get<InvoiceData[]>('/invoices');
    return rows.map((row) => new InvoiceModel(row));
  },

  createInvoice: (payload: CreateInvoicePayload) =>
    apiClient.post('/invoices', payload),

  updateInvoice: (invoiceId: number, payload: UpdateInvoicePayload) =>
    apiClient.patch(`/invoices/${invoiceId}`, payload),

  recordPayment: (invoiceId: number, payload: RecordPaymentPayload) =>
    apiClient.post(`/invoices/${invoiceId}/payments`, payload),
};

export interface GarageProfileData {
  garage_id: number;
  garage_name: string;
  phone: string;
  address: string;
  translated_name?: string;
  translated_address?: string;
}

export const garageApi = {
  getProfile: (lang?: string) =>
    apiClient.get<GarageProfileData>('/garage', lang ? { lang } : undefined),

  updateProfile: (payload: {
    garageName: string;
    phone: string;
    address: string;
  }) => apiClient.patch<GarageProfileData>('/garage', payload),
};

export const workshopApi = {
  listDirectory: () => apiClient.get<DirectoryUser[]>('/workshop/directory'),

  addDirectoryUser: (payload: Record<string, unknown>) =>
    apiClient.post('/workshop/directory', payload),

  updateDirectoryCustomer: (
    customerId: string,
    payload: {
      name: string;
      mobile: string;
      address: string;
      assignedMechanicId: number | null;
    }
  ) => apiClient.patch(`/workshop/directory/customers/${customerId}`, payload),

  listMechanics: () => apiClient.get<Mechanic[]>('/workshop/mechanics'),

  updateMechanic: (
    mechanicId: string,
    payload: {
      fullName: string;
      mobile: string;
      username: string;
      specialization: string;
      isActive: boolean;
    }
  ) => apiClient.patch(`/workshop/mechanics/${mechanicId}`, payload),

  listMachines: () => apiClient.get<Machine[]>('/workshop/machines'),

  saveMachine: (
    machineId: string | null,
    payload: {
      name: string;
      code: string;
      condition: Machine['condition'];
      notes: string;
    }
  ) =>
    machineId
      ? apiClient.patch(`/workshop/machines/${machineId}`, payload)
      : apiClient.post('/workshop/machines', payload),

  deleteMachine: (machineId: string) =>
    apiClient.delete(`/workshop/machines/${machineId}`),

  listJobs: () => apiClient.get<Job[]>('/workshop/jobs'),

  assignJob: (payload: {
    mechanicId: number;
    machineId: number | null;
    title: string;
  }) => apiClient.post('/workshop/jobs', payload),

  updateJobStatus: (jobId: string, status: 'WORKING' | 'COMPLETED') =>
    apiClient.patch(`/workshop/jobs/${jobId}`, { status }),
};
