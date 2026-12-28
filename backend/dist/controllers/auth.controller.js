import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPool, sql } from '../config/db.js';
import { loginDto, setupOwnerDto } from '../dtos/schemas.js';
import { fail, ok } from '../utils/http.js';
export async function setupOwner(req, res) {
    if (process.env.ALLOW_OWNER_SETUP !== 'true') {
        return fail(res, 'Owner setup is disabled', 403);
    }
    const parsed = setupOwnerDto.safeParse(req.body);
    if (!parsed.success) {
        return fail(res, parsed.error.issues[0]?.message ?? 'Invalid data');
    }
    const { garageId, username, fullName, mobile, password } = parsed.data;
    try {
        const pool = await getPool();
        const exists = await pool
            .request()
            .input('garageId', sql.BigInt, garageId)
            .query("SELECT TOP (1) 1 AS found FROM dbo.app_users WHERE garage_id = @garageId AND role = N'OWNER'");
        if (exists.recordset.length) {
            return fail(res, 'Owner already exists. Setup is closed.', 409);
        }
        const hash = await bcrypt.hash(password, 12);
        const result = await pool
            .request()
            .input('garageId', sql.BigInt, garageId)
            .input('fullName', sql.NVarChar(150), fullName)
            .input('mobile', sql.NVarChar(15), mobile)
            .input('passwordHash', sql.NVarChar(sql.MAX), hash)
            .input('username', sql.NVarChar(60), username)
            .query(`INSERT INTO dbo.app_users (garage_id, full_name, mobile, password_hash, role, username)
         OUTPUT INSERTED.user_id, INSERTED.garage_id, INSERTED.full_name, INSERTED.mobile, INSERTED.role
         VALUES (@garageId, @fullName, @mobile, @passwordHash, N'OWNER', @username)`);
        return ok(res, result.recordset[0], 'Owner account created', 201);
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Could not create owner account', 500);
    }
}
export async function login(req, res) {
    const parsed = loginDto.safeParse(req.body);
    if (!parsed.success) {
        return fail(res, parsed.error.issues[0]?.message ?? 'Invalid data');
    }
    const { garageId, mobile, password } = parsed.data;
    try {
        const pool = await getPool();
        const result = await pool
            .request()
            .input('garageId', sql.BigInt, garageId)
            .input('identifier', sql.NVarChar(60), mobile)
            .query(`SELECT user_id, garage_id, full_name, mobile, password_hash, role, is_active
         FROM dbo.app_users
         WHERE garage_id = @garageId AND (mobile = @identifier OR LOWER(username) = LOWER(@identifier))`);
        const user = result.recordset[0];
        if (!user || !(await bcrypt.compare(password, user.password_hash))) {
            return fail(res, 'Username/mobile or password is incorrect', 401);
        }
        if (!user.is_active) {
            return fail(res, 'Account is disabled or awaiting admin activation', 403);
        }
        const role = user.role === 'OWNER' ? 'OWNER' : 'STAFF';
        const secret = process.env.JWT_SECRET;
        if (!secret)
            throw new Error('JWT_SECRET missing');
        const token = jwt.sign({ userId: Number(user.user_id), garageId: Number(user.garage_id), role }, secret, { expiresIn: (process.env.JWT_EXPIRES_IN || '8h') });
        return ok(res, {
            token,
            user: {
                userId: Number(user.user_id),
                garageId: Number(user.garage_id),
                fullName: user.full_name,
                mobile: user.mobile,
                role,
            },
        }, 'Login successful');
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Login failed', 500);
    }
}
