import { getPool, sql, withTransaction } from '../config/db.js';
import { bookingDto, verifyBookingOtpDto } from '../dtos/schemas.js';
import { generateOtp, getOtpExpiryMinutes, getOtpResendCooldownSeconds, hashOtp, sendBookingOtp, verifyOtpHash, } from '../services/sms.service.js';
import { fail, ok } from '../utils/http.js';
const MAX_OTP_ATTEMPTS = 5;
export async function createPublicBooking(req, res) {
    const parsed = bookingDto.safeParse(req.body);
    if (!parsed.success) {
        return fail(res, parsed.error.issues[0]?.message ?? 'Please check the booking details');
    }
    const b = parsed.data;
    const expiryMinutes = getOtpExpiryMinutes();
    try {
        const booking = await withTransaction(async (tx) => {
            const insertResult = await tx
                .request()
                .input('customerName', sql.NVarChar(150), b.customerName)
                .input('customerMobile', sql.NVarChar(15), b.customerMobile)
                .input('vehicleRegistration', sql.NVarChar(20), b.vehicleRegistration)
                .input('vehicleType', sql.NVarChar(20), b.vehicleType)
                .input('serviceTypeId', sql.BigInt, b.serviceTypeId ?? null)
                .input('complaint', sql.NVarChar(sql.MAX), b.complaint)
                .input('preferredDate', sql.NVarChar(10), b.preferredDate ?? null)
                .query(`INSERT INTO dbo.bookings (
             garage_id, customer_name, customer_mobile, vehicle_registration,
             vehicle_type, service_type_id, complaint, preferred_date, source, status, otp_verified
           )
           OUTPUT
             INSERTED.booking_id,
             INSERTED.customer_name,
             INSERTED.customer_mobile,
             INSERTED.vehicle_registration,
             INSERTED.status,
             INSERTED.otp_verified,
             INSERTED.created_at
           VALUES (
             1, @customerName, @customerMobile, @vehicleRegistration,
             @vehicleType, @serviceTypeId, @complaint, TRY_CAST(@preferredDate AS DATE),
             N'ONLINE', N'PENDING_OTP', 0
           )`);
            const created = insertResult.recordset[0];
            const bookingId = Number(created.booking_id);
            const otp = generateOtp();
            const otpHash = hashOtp(bookingId, b.customerMobile, otp);
            await tx
                .request()
                .input('garageId', sql.BigInt, 1)
                .input('bookingId', sql.BigInt, bookingId)
                .input('mobile', sql.NVarChar(15), b.customerMobile)
                .input('otpHash', sql.NVarChar(128), otpHash)
                .input('expiryMinutes', sql.Int, expiryMinutes)
                .query(`INSERT INTO dbo.booking_otps (garage_id, booking_id, mobile, otp_hash, expires_at)
           VALUES (@garageId, @bookingId, @mobile, @otpHash, DATEADD(MINUTE, @expiryMinutes, SYSDATETIMEOFFSET()))`);
            await sendBookingOtp({
                bookingId,
                mobile: b.customerMobile,
                customerName: b.customerName,
                otp,
            });
            return {
                ...created,
                booking_id: bookingId,
                otp_verified: Boolean(created.otp_verified),
                otp_expires_in_seconds: expiryMinutes * 60,
            };
        });
        return ok(res, booking, 'OTP sent to mobile number', 201);
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Booking could not be submitted', 500);
    }
}
export async function verifyPublicBookingOtp(req, res) {
    const bookingId = Number(req.params.bookingId);
    if (!Number.isInteger(bookingId) || bookingId < 1) {
        return fail(res, 'Invalid booking ID');
    }
    const parsed = verifyBookingOtpDto.safeParse(req.body);
    if (!parsed.success) {
        return fail(res, parsed.error.issues[0]?.message ?? 'Enter a valid 6-digit OTP');
    }
    try {
        const outcome = await withTransaction(async (tx) => {
            const bookingRes = await tx
                .request()
                .input('bookingId', sql.BigInt, bookingId)
                .query(`SELECT booking_id, customer_mobile, status, otp_verified
           FROM dbo.bookings WITH (UPDLOCK, HOLDLOCK)
           WHERE booking_id = @bookingId`);
            if (!bookingRes.recordset.length) {
                return { error: 'Booking not found', statusCode: 404 };
            }
            const booking = bookingRes.recordset[0];
            if (booking.otp_verified || booking.status !== 'PENDING_OTP') {
                return { error: 'Booking is already verified', statusCode: 409 };
            }
            const otpRes = await tx
                .request()
                .input('bookingId', sql.BigInt, bookingId)
                .query(`SELECT TOP (1) otp_id, otp_hash, attempts, expires_at
           FROM dbo.booking_otps WITH (UPDLOCK, HOLDLOCK)
           WHERE booking_id = @bookingId AND verified_at IS NULL
           ORDER BY created_at DESC`);
            if (!otpRes.recordset.length) {
                return { error: 'OTP not found. Please request a new OTP.', statusCode: 400 };
            }
            const otpRow = otpRes.recordset[0];
            if (new Date(otpRow.expires_at).getTime() < Date.now()) {
                return { error: 'OTP has expired. Please request a new OTP.', statusCode: 400 };
            }
            if (Number(otpRow.attempts) >= MAX_OTP_ATTEMPTS) {
                return { error: 'Too many invalid OTP attempts. Please request a new OTP.', statusCode: 429 };
            }
            const matched = verifyOtpHash(bookingId, booking.customer_mobile, parsed.data.otp, otpRow.otp_hash);
            if (!matched) {
                await tx
                    .request()
                    .input('otpId', sql.BigInt, otpRow.otp_id)
                    .query('UPDATE dbo.booking_otps SET attempts = attempts + 1 WHERE otp_id = @otpId');
                return { error: 'Incorrect OTP. Please try again.', statusCode: 400 };
            }
            await tx
                .request()
                .input('otpId', sql.BigInt, otpRow.otp_id)
                .query('UPDATE dbo.booking_otps SET verified_at = SYSDATETIMEOFFSET() WHERE otp_id = @otpId');
            const updatedRes = await tx
                .request()
                .input('bookingId', sql.BigInt, bookingId)
                .query(`UPDATE dbo.bookings
           SET status = N'BOOKED', otp_verified = 1, updated_at = SYSDATETIMEOFFSET()
           OUTPUT INSERTED.booking_id, INSERTED.status, INSERTED.otp_verified
           WHERE booking_id = @bookingId`);
            return { data: updatedRes.recordset[0] };
        });
        if ('error' in outcome && outcome.error) {
            return fail(res, outcome.error, outcome.statusCode);
        }
        return ok(res, {
            booking_id: Number(outcome.data.booking_id),
            status: outcome.data.status,
            otp_verified: Boolean(outcome.data.otp_verified),
        }, 'બુકિંગ નોંધાઈ ગયું છે');
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Could not verify OTP', 500);
    }
}
export async function resendPublicBookingOtp(req, res) {
    const bookingId = Number(req.params.bookingId);
    if (!Number.isInteger(bookingId) || bookingId < 1) {
        return fail(res, 'Invalid booking ID');
    }
    const expiryMinutes = getOtpExpiryMinutes();
    const cooldownSeconds = getOtpResendCooldownSeconds();
    try {
        const outcome = await withTransaction(async (tx) => {
            const bookingRes = await tx
                .request()
                .input('bookingId', sql.BigInt, bookingId)
                .query(`SELECT booking_id, garage_id, customer_name, customer_mobile, status, otp_verified
           FROM dbo.bookings WITH (UPDLOCK, HOLDLOCK)
           WHERE booking_id = @bookingId`);
            if (!bookingRes.recordset.length) {
                return { error: 'Booking not found', statusCode: 404 };
            }
            const booking = bookingRes.recordset[0];
            if (booking.otp_verified || booking.status !== 'PENDING_OTP') {
                return { error: 'Booking is already verified', statusCode: 409 };
            }
            const latestOtpRes = await tx
                .request()
                .input('bookingId', sql.BigInt, bookingId)
                .query(`SELECT TOP (1) created_at
           FROM dbo.booking_otps
           WHERE booking_id = @bookingId
           ORDER BY created_at DESC`);
            if (latestOtpRes.recordset.length) {
                const elapsedSeconds = (Date.now() - new Date(latestOtpRes.recordset[0].created_at).getTime()) / 1000;
                if (elapsedSeconds < cooldownSeconds) {
                    const waitSeconds = Math.ceil(cooldownSeconds - elapsedSeconds);
                    return {
                        error: `Please wait ${waitSeconds} seconds before requesting another OTP`,
                        statusCode: 429,
                    };
                }
            }
            const otp = generateOtp();
            const otpHash = hashOtp(bookingId, booking.customer_mobile, otp);
            await tx
                .request()
                .input('garageId', sql.BigInt, booking.garage_id)
                .input('bookingId', sql.BigInt, bookingId)
                .input('mobile', sql.NVarChar(15), booking.customer_mobile)
                .input('otpHash', sql.NVarChar(128), otpHash)
                .input('expiryMinutes', sql.Int, expiryMinutes)
                .query(`INSERT INTO dbo.booking_otps (garage_id, booking_id, mobile, otp_hash, expires_at)
           VALUES (@garageId, @bookingId, @mobile, @otpHash, DATEADD(MINUTE, @expiryMinutes, SYSDATETIMEOFFSET()))`);
            await sendBookingOtp({
                bookingId,
                mobile: booking.customer_mobile,
                customerName: booking.customer_name,
                otp,
            });
            return {
                data: {
                    booking_id: bookingId,
                    status: booking.status,
                    otp_expires_in_seconds: expiryMinutes * 60,
                },
            };
        });
        if ('error' in outcome && outcome.error) {
            return fail(res, outcome.error, outcome.statusCode);
        }
        return ok(res, outcome.data, 'OTP resent to mobile number');
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Could not resend OTP', 500);
    }
}
export async function listBookings(req, res) {
    const pool = await getPool();
    const result = await pool
        .request()
        .input('garageId', sql.BigInt, req.user.garageId)
        .query(`SELECT TOP (100)
         booking_id, customer_name, customer_mobile, vehicle_registration,
         vehicle_type, complaint, preferred_date, status, otp_verified, source, created_at
       FROM dbo.bookings
       WHERE garage_id = @garageId
       ORDER BY created_at DESC`);
    return ok(res, result.recordset.map((row) => ({
        ...row,
        booking_id: Number(row.booking_id),
        otp_verified: Boolean(row.otp_verified),
    })));
}
