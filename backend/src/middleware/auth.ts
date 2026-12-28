import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { getPool, sql } from '../config/db.js';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Login required', data: null });
  }
  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET missing');
    const payload = jwt.verify(header.slice(7), secret) as {
      userId: number;
      garageId: number;
      role: 'OWNER' | 'STAFF';
    };
    const pool = await getPool();
    const result = await pool
      .request()
      .input('userId', sql.BigInt, payload.userId)
      .input('garageId', sql.BigInt, payload.garageId)
      .query(
        `SELECT role
         FROM dbo.app_users
         WHERE user_id = @userId AND garage_id = @garageId AND is_active = 1 AND role IN (N'OWNER', N'STAFF')`
      );
    if (!result.recordset.length) {
      return res.status(401).json({ success: false, message: 'Account disabled', data: null });
    }
    payload.role = result.recordset[0].role;
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid or expired session', data: null });
  }
}
