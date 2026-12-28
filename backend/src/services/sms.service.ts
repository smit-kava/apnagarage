import crypto from 'node:crypto';

export type BookingOtpDispatchParams = {
  bookingId: number;
  mobile: string;
  customerName: string;
  otp: string;
};

function getOtpSecret(): string {
  return process.env.OTP_SECRET || process.env.JWT_SECRET || 'apna-garage-dev-otp-secret';
}

export function getOtpExpiryMinutes(): number {
  const value = Number(process.env.OTP_EXPIRY_MINUTES || 10);
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 10;
}

export function getOtpResendCooldownSeconds(): number {
  const value = Number(process.env.OTP_RESEND_COOLDOWN_SECONDS || 60);
  return Number.isFinite(value) && value >= 0 ? Math.floor(value) : 60;
}

export function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtp(bookingId: number, mobile: string, otp: string): string {
  return crypto
    .createHmac('sha256', getOtpSecret())
    .update(`${bookingId}:${mobile}:${otp}`)
    .digest('hex');
}

export function verifyOtpHash(
  bookingId: number,
  mobile: string,
  otp: string,
  expectedHash: string
): boolean {
  const actualHex = hashOtp(bookingId, mobile, otp);
  const actual = Buffer.from(actualHex, 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export async function sendBookingOtp(params: BookingOtpDispatchParams): Promise<void> {
  const expiryMinutes = getOtpExpiryMinutes();
  const message = `Apna Garage: Your OTP for booking #${params.bookingId} is ${params.otp}. Valid for ${expiryMinutes} minutes.`;
  const provider = (process.env.SMS_PROVIDER || 'console').toLowerCase();

  if (provider === 'http') {
    const apiUrl = process.env.SMS_API_URL?.trim();
    if (!apiUrl) {
      throw new Error('SMS_API_URL is required when SMS_PROVIDER=http');
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const apiKey = process.env.SMS_API_KEY?.trim();
    if (apiKey) {
      headers.Authorization = `Bearer ${apiKey}`;
    }

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        to: params.mobile,
        senderId: process.env.SMS_SENDER_ID || 'APNAGRG',
        message,
        otp: params.otp,
        bookingId: params.bookingId,
        customerName: params.customerName,
      }),
    });

    if (!response.ok) {
      throw new Error(`SMS gateway responded with HTTP ${response.status}`);
    }
    return;
  }

  console.info(
    `[SMS OTP] bookingId=${params.bookingId} mobile=${params.mobile} otp=${params.otp} (expires in ${expiryMinutes}m)`
  );
}
