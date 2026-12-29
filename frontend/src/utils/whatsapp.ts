import type { VehicleType } from '../types';

export interface BookingPrefillParams {
  name?: string;
  mobile?: string;
  plate?: string;
  vehicleType?: VehicleType;
}

export function buildPublicBookingUrl(prefill?: BookingPrefillParams): string {
  const baseUrl = `${window.location.origin}/book`;
  if (!prefill) return baseUrl;

  const params = new URLSearchParams();
  if (prefill.name?.trim()) params.set('name', prefill.name.trim());
  if (prefill.mobile?.trim()) {
    const digits = prefill.mobile.replace(/\D/g, '').slice(-10);
    if (digits) params.set('mobile', digits);
  }
  if (prefill.plate?.trim()) params.set('plate', prefill.plate.trim());
  if (prefill.vehicleType) params.set('type', prefill.vehicleType);

  const qs = params.toString();
  return qs ? `${baseUrl}?${qs}` : baseUrl;
}

export function formatWhatsappPhone(mobile?: string | null): string {
  const digits = (mobile ?? '').replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  return digits;
}

export function buildWhatsappBookingInviteUrl(options: {
  bookingUrl: string;
  shopName?: string | null;
  customerName?: string | null;
  customerMobile?: string | null;
}): string {
  const shop = options.shopName?.trim() || 'Apna Garage';
  const greeting = options.customerName?.trim()
    ? `Namaste ${options.customerName.trim()}!`
    : 'Namaste!';

  const message = `${greeting} Book your bike service at ${shop} using this link:\n${options.bookingUrl}`;
  const targetPhone = formatWhatsappPhone(options.customerMobile);
  const base = targetPhone ? `https://wa.me/${targetPhone}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(message)}`;
}
