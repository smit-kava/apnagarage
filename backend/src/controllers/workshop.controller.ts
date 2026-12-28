import type { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  getPool,
  isForeignKeyError,
  isUniqueConstraintError,
  sql,
  withTransaction,
} from '../config/db.js';
import { fail, ok } from '../utils/http.js';
import {
  translateToLanguage,
  type SupportedLanguage,
} from '../services/translate.service.js';

export const ownerOnly = (req: Request, res: Response, next: NextFunction) =>
  req.user?.role === 'OWNER' ? next() : fail(res, 'Admin access required', 403);

const identity = z.object({
  garageId: z.coerce.number().int().positive(),
  username: z.string().trim().regex(/^[a-zA-Z0-9_.-]{3,60}$/),
  fullName: z.string().trim().min(2).max(150),
  mobile: z.string().regex(/^[6-9]\d{9}$/),
  password: z.string().min(6).max(100),
  specialization: z.string().trim().max(150).default(''),
});

export async function registerMechanic(req: Request, res: Response) {
  const p = identity.safeParse(req.body);
  if (!p.success) return fail(res, 'Check registration details');
  const d = p.data;
  const hash = await bcrypt.hash(d.password, 12);

  try {
    const userId = await withTransaction(async (tx) => {
      const user = await tx
        .request()
        .input('garageId', sql.BigInt, d.garageId)
        .input('username', sql.NVarChar(60), d.username)
        .input('fullName', sql.NVarChar(150), d.fullName)
        .input('mobile', sql.NVarChar(15), d.mobile)
        .input('passwordHash', sql.NVarChar(sql.MAX), hash)
        .query(
          `INSERT INTO dbo.app_users (garage_id, username, full_name, mobile, password_hash, role, is_active)
           OUTPUT INSERTED.user_id
           VALUES (@garageId, @username, @fullName, @mobile, @passwordHash, N'STAFF', 0)`
        );

      const newUserId = user.recordset[0].user_id;
      await tx
        .request()
        .input('garageId', sql.BigInt, d.garageId)
        .input('userId', sql.BigInt, newUserId)
        .input('specialization', sql.NVarChar(150), d.specialization)
        .query(
          'INSERT INTO dbo.mechanic_profiles (garage_id, user_id, specialization) VALUES (@garageId, @userId, @specialization)'
        );

      return newUserId;
    });

    return ok(res, { userId: Number(userId) }, 'Awaiting admin approval', 201);
  } catch (e) {
    if (isUniqueConstraintError(e)) return fail(res, 'Username or mobile already registered', 409);
    if (isForeignKeyError(e)) return fail(res, 'Garage not found', 404);
    throw e;
  }
}

export async function listMechanics(req: Request, res: Response) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .query(
      `SELECT
         u.user_id, u.username, u.full_name, u.mobile, u.is_active, u.created_at,
         COALESCE(p.specialization, N'') AS specialization,
         SUM(CASE WHEN j.status = N'WORKING' THEN 1 ELSE 0 END) AS working,
         SUM(CASE WHEN j.status = N'COMPLETED' THEN 1 ELSE 0 END) AS completed
       FROM dbo.app_users u
       LEFT JOIN dbo.mechanic_profiles p ON p.garage_id = u.garage_id AND p.user_id = u.user_id
       LEFT JOIN dbo.mechanic_jobs j ON j.garage_id = u.garage_id AND j.mechanic_id = u.user_id
       WHERE u.garage_id = @garageId AND u.role = N'STAFF'
       GROUP BY u.user_id, u.username, u.full_name, u.mobile, u.is_active, u.created_at, p.specialization
       ORDER BY u.created_at DESC`
    );
  return ok(
    res,
    r.recordset.map((row) => ({
      ...row,
      user_id: String(row.user_id),
      is_active: Boolean(row.is_active),
      working: Number(row.working ?? 0),
      completed: Number(row.completed ?? 0),
    }))
  );
}

export async function updateMechanic(req: Request, res: Response) {
  const id = z.coerce.number().int().positive().safeParse(req.params.id);
  const p = z
    .object({
      fullName: z.string().trim().min(2).max(150),
      username: z.string().regex(/^[a-zA-Z0-9_.-]{3,60}$/),
      mobile: z.string().regex(/^[6-9]\d{9}$/),
      specialization: z.string().max(150),
      isActive: z.boolean(),
    })
    .safeParse(req.body);
  if (!id.success || !p.success) return fail(res, 'Invalid mechanic details');
  const d = p.data;

  try {
    const updatedUser = await withTransaction(async (tx) => {
      const r = await tx
        .request()
        .input('fullName', sql.NVarChar(150), d.fullName)
        .input('username', sql.NVarChar(60), d.username)
        .input('mobile', sql.NVarChar(15), d.mobile)
        .input('isActive', sql.Bit, d.isActive ? 1 : 0)
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('userId', sql.BigInt, id.data)
        .query(
          `UPDATE dbo.app_users
           SET full_name = @fullName, username = @username, mobile = @mobile, is_active = @isActive
           OUTPUT INSERTED.user_id
           WHERE garage_id = @garageId AND user_id = @userId AND role = N'STAFF'`
        );
      if (!r.recordset.length) return null;

      const specUpdate = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('userId', sql.BigInt, id.data)
        .input('specialization', sql.NVarChar(150), d.specialization)
        .query(
          `UPDATE dbo.mechanic_profiles
           SET specialization = @specialization
           WHERE garage_id = @garageId AND user_id = @userId`
        );

      if (specUpdate.rowsAffected[0] === 0) {
        await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('userId', sql.BigInt, id.data)
          .input('specialization', sql.NVarChar(150), d.specialization)
          .query(
            'INSERT INTO dbo.mechanic_profiles (garage_id, user_id, specialization) VALUES (@garageId, @userId, @specialization)'
          );
      }

      return r.recordset[0];
    });

    return updatedUser ? ok(res, updatedUser) : fail(res, 'Mechanic not found', 404);
  } catch (e) {
    if (isUniqueConstraintError(e)) return fail(res, 'Username or mobile already exists', 409);
    throw e;
  }
}

const machine = z.object({
  name: z.string().trim().min(2).max(150),
  code: z.string().trim().min(1).max(60),
  condition: z.enum(['AVAILABLE', 'IN_USE', 'MAINTENANCE']),
  notes: z.string().max(2000).default(''),
});

export async function listMachines(req: Request, res: Response) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .query(
      'SELECT * FROM dbo.workshop_machines WHERE garage_id = @garageId AND deleted_at IS NULL ORDER BY name'
    );
  return ok(
    res,
    r.recordset.map((row) => ({ ...row, machine_id: String(row.machine_id) }))
  );
}

export async function saveMachine(req: Request, res: Response) {
  const p = machine.safeParse(req.body);
  if (!p.success) return fail(res, 'Invalid machine details');
  const d = p.data;
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  if (id && !/^\d+$/.test(id)) return fail(res, 'Invalid machine ID');

  try {
    const pool = await getPool();
    const request = pool
      .request()
      .input('name', sql.NVarChar(150), d.name)
      .input('code', sql.NVarChar(60), d.code)
      .input('condition', sql.NVarChar(20), d.condition)
      .input('notes', sql.NVarChar(sql.MAX), d.notes)
      .input('garageId', sql.BigInt, req.user!.garageId);

    const r = id
      ? await request
          .input('machineId', sql.BigInt, Number(id))
          .query(
            `UPDATE dbo.workshop_machines
             SET name = @name, code = @code, condition = @condition, notes = @notes, updated_at = SYSDATETIMEOFFSET()
             OUTPUT INSERTED.*
             WHERE garage_id = @garageId AND machine_id = @machineId AND deleted_at IS NULL`
          )
      : await request.query(
          `INSERT INTO dbo.workshop_machines (name, code, condition, notes, garage_id)
           OUTPUT INSERTED.*
           VALUES (@name, @code, @condition, @notes, @garageId)`
        );

    return r.recordset.length
      ? ok(res, { ...r.recordset[0], machine_id: String(r.recordset[0].machine_id) })
      : fail(res, 'Machine not found', 404);
  } catch (e) {
    if (isUniqueConstraintError(e)) return fail(res, 'Machine code already exists', 409);
    throw e;
  }
}

export async function deleteMachine(req: Request, res: Response) {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  if (!/^\d+$/.test(id)) return fail(res, 'Invalid machine ID');
  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .input('machineId', sql.BigInt, Number(id))
    .query(
      `UPDATE dbo.workshop_machines
       SET deleted_at = SYSDATETIMEOFFSET()
       OUTPUT INSERTED.machine_id
       WHERE garage_id = @garageId AND machine_id = @machineId AND deleted_at IS NULL`
    );
  return r.recordset.length ? ok(res, r.recordset[0]) : fail(res, 'Machine not found', 404);
}

export async function listJobs(req: Request, res: Response) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .input('isOwner', sql.Bit, req.user!.role === 'OWNER' ? 1 : 0)
    .input('userId', sql.BigInt, req.user!.userId)
    .query(
      `SELECT TOP (200) j.*, u.full_name, m.name AS machine_name
       FROM dbo.mechanic_jobs j
       JOIN dbo.app_users u ON u.user_id = j.mechanic_id AND u.garage_id = j.garage_id
       LEFT JOIN dbo.workshop_machines m ON m.machine_id = j.machine_id AND m.garage_id = j.garage_id
       WHERE j.garage_id = @garageId AND (@isOwner = 1 OR j.mechanic_id = @userId)
       ORDER BY j.created_at DESC`
    );
  return ok(
    res,
    r.recordset.map((row) => ({
      ...row,
      job_id: String(row.job_id),
      mechanic_id: String(row.mechanic_id),
    }))
  );
}

export async function assignJob(req: Request, res: Response) {
  const p = z
    .object({
      mechanicId: z.coerce.number().int().positive(),
      machineId: z.coerce.number().int().positive().nullable(),
      title: z.string().trim().min(2).max(200),
    })
    .safeParse(req.body);
  if (!p.success) return fail(res, 'Invalid job details');
  const d = p.data;

  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .input('mechanicId', sql.BigInt, d.mechanicId)
    .input('machineId', sql.BigInt, d.machineId ?? null)
    .input('title', sql.NVarChar(200), d.title)
    .query(
      `INSERT INTO dbo.mechanic_jobs (garage_id, mechanic_id, machine_id, title)
       OUTPUT INSERTED.*
       SELECT @garageId, @mechanicId, @machineId, @title
       WHERE EXISTS (
         SELECT 1 FROM dbo.app_users
         WHERE garage_id = @garageId AND user_id = @mechanicId AND role = N'STAFF' AND is_active = 1
       )
       AND (
         @machineId IS NULL OR EXISTS (
           SELECT 1 FROM dbo.workshop_machines
           WHERE garage_id = @garageId AND machine_id = @machineId AND deleted_at IS NULL AND condition <> N'MAINTENANCE'
         )
       )`
    );

  return r.recordset.length
    ? ok(res, { ...r.recordset[0], job_id: String(r.recordset[0].job_id) }, 'Assigned', 201)
    : fail(res, 'Active mechanic or available machine not found', 400);
}

export async function updateJob(req: Request, res: Response) {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  const p = z.enum(['WORKING', 'COMPLETED']).safeParse(req.body.status);
  if (!p.success || !/^\d+$/.test(id)) return fail(res, 'Invalid job status');

  const pool = await getPool();
  const r = await pool
    .request()
    .input('status', sql.NVarChar(20), p.data)
    .input('garageId', sql.BigInt, req.user!.garageId)
    .input('jobId', sql.BigInt, Number(id))
    .input('isOwner', sql.Bit, req.user!.role === 'OWNER' ? 1 : 0)
    .input('userId', sql.BigInt, req.user!.userId)
    .query(
      `UPDATE dbo.mechanic_jobs
       SET status = @status,
           started_at = CASE WHEN @status = N'WORKING' THEN SYSDATETIMEOFFSET() ELSE started_at END,
           completed_at = CASE WHEN @status = N'COMPLETED' THEN SYSDATETIMEOFFSET() ELSE completed_at END
       OUTPUT INSERTED.*
       WHERE garage_id = @garageId AND job_id = @jobId
         AND (@isOwner = 1 OR mechanic_id = @userId)
         AND ((status = N'ASSIGNED' AND @status = N'WORKING') OR (status = N'WORKING' AND @status = N'COMPLETED'))`
    );

  return r.recordset.length
    ? ok(res, { ...r.recordset[0], job_id: String(r.recordset[0].job_id) })
    : fail(res, 'Job not found or transition unavailable', 409);
}

export async function directory(req: Request, res: Response) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .query(
      `SELECT
         CAST(u.user_id AS NVARCHAR(30)) AS id,
         u.full_name AS name,
         u.username,
         u.mobile,
         N'MECHANIC' AS kind,
         u.is_active AS active,
         COALESCE(p.specialization, N'') AS specialization,
         N'' AS address,
         CAST(NULL AS NVARCHAR(30)) AS assigned_mechanic_id,
         CAST(NULL AS NVARCHAR(150)) AS mechanic_name
       FROM dbo.app_users u
       LEFT JOIN dbo.mechanic_profiles p ON p.garage_id = u.garage_id AND p.user_id = u.user_id
       WHERE u.garage_id = @garageId AND u.role = N'STAFF'
       UNION ALL
       SELECT
         CAST(c.customer_id AS NVARCHAR(30)) AS id,
         c.full_name AS name,
         NULL AS username,
         c.mobile,
         N'CUSTOMER' AS kind,
         CAST(1 AS BIT) AS active,
         N'' AS specialization,
         c.address,
         CAST(c.assigned_mechanic_id AS NVARCHAR(30)) AS assigned_mechanic_id,
         m.full_name AS mechanic_name
       FROM dbo.customers c
       LEFT JOIN dbo.app_users m ON m.garage_id = c.garage_id AND m.user_id = c.assigned_mechanic_id
       WHERE c.garage_id = @garageId
       ORDER BY name`
    );
  return ok(
    res,
    r.recordset.map((row) => ({
      ...row,
      active: Boolean(row.active),
    }))
  );
}

export async function addDirectoryUser(req: Request, res: Response) {
  const p = z
    .object({
      kind: z.enum(['MECHANIC', 'CUSTOMER']),
      name: z.string().trim().min(2).max(150),
      mobile: z.string().regex(/^[6-9]\d{9}$/),
      username: z.string().regex(/^[a-zA-Z0-9_.-]{3,60}$/).optional(),
      password: z.string().min(6).max(100).optional(),
      specialization: z.string().max(150).default(''),
      address: z.string().max(500).default(''),
      assignedMechanicId: z.coerce.number().int().positive().nullable().optional(),
    })
    .safeParse(req.body);
  if (!p.success) return fail(res, 'Invalid user details');
  const d = p.data;
  if (d.kind === 'MECHANIC' && (!d.username || !d.password)) {
    return fail(res, 'Username and password required');
  }

  try {
    const outcome = await withTransaction(async (tx) => {
      if (d.kind === 'CUSTOMER') {
        const mechanicId = d.assignedMechanicId ?? null;
        if (mechanicId !== null) {
          const mechCheck = await tx
            .request()
            .input('garageId', sql.BigInt, req.user!.garageId)
            .input('mechanicId', sql.BigInt, mechanicId)
            .query(
              `SELECT 1 AS found
               FROM dbo.app_users
               WHERE garage_id = @garageId AND user_id = @mechanicId AND role = N'STAFF' AND is_active = 1`
            );
          if (!mechCheck.recordset.length) {
            return { error: 'Assigned mechanic not found or inactive', statusCode: 400 as const };
          }
        }

        const r = await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('name', sql.NVarChar(150), d.name)
          .input('mobile', sql.NVarChar(15), d.mobile)
          .input('address', sql.NVarChar(sql.MAX), d.address)
          .input('assignedMechanicId', sql.BigInt, mechanicId)
          .query(
            `INSERT INTO dbo.customers (garage_id, full_name, mobile, address, assigned_mechanic_id)
             OUTPUT INSERTED.customer_id
             VALUES (@garageId, @name, @mobile, @address, @assignedMechanicId)`
          );
        return { data: r.recordset[0] };
      }

      const hash = await bcrypt.hash(d.password!, 12);
      const r = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('name', sql.NVarChar(150), d.name)
        .input('mobile', sql.NVarChar(15), d.mobile)
        .input('username', sql.NVarChar(60), d.username!)
        .input('passwordHash', sql.NVarChar(sql.MAX), hash)
        .query(
          `INSERT INTO dbo.app_users (garage_id, full_name, mobile, username, password_hash, role, is_active)
           OUTPUT INSERTED.user_id
           VALUES (@garageId, @name, @mobile, @username, @passwordHash, N'STAFF', 1)`
        );

      await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('userId', sql.BigInt, r.recordset[0].user_id)
        .input('specialization', sql.NVarChar(150), d.specialization)
        .query(
          'INSERT INTO dbo.mechanic_profiles (garage_id, user_id, specialization) VALUES (@garageId, @userId, @specialization)'
        );

      return { data: r.recordset[0] };
    });

    if ('error' in outcome && outcome.error) {
      return fail(res, outcome.error, outcome.statusCode);
    }

    return ok(res, outcome.data, 'User added', 201);
  } catch (e) {
    if (isUniqueConstraintError(e)) return fail(res, 'User already exists', 409);
    throw e;
  }
}

export async function updateDirectoryCustomer(req: Request, res: Response) {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  const p = z
    .object({
      name: z.string().trim().min(2).max(150),
      mobile: z.string().regex(/^[6-9]\d{9}$/),
      address: z.string().max(500).default(''),
      assignedMechanicId: z.coerce.number().int().positive().nullable().optional(),
    })
    .safeParse(req.body);
  if (!p.success || !/^\d+$/.test(id)) return fail(res, 'Invalid customer');

  try {
    const pool = await getPool();
    const mechanicId = p.data.assignedMechanicId ?? null;
    if (mechanicId !== null) {
      const mechCheck = await pool
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('mechanicId', sql.BigInt, mechanicId)
        .query(
          `SELECT 1 AS found
           FROM dbo.app_users
           WHERE garage_id = @garageId AND user_id = @mechanicId AND role = N'STAFF' AND is_active = 1`
        );
      if (!mechCheck.recordset.length) {
        return fail(res, 'Assigned mechanic not found or inactive', 400);
      }
    }

    const r = await pool
      .request()
      .input('name', sql.NVarChar(150), p.data.name)
      .input('mobile', sql.NVarChar(15), p.data.mobile)
      .input('address', sql.NVarChar(sql.MAX), p.data.address)
      .input('assignedMechanicId', sql.BigInt, mechanicId)
      .input('garageId', sql.BigInt, req.user!.garageId)
      .input('customerId', sql.BigInt, Number(id))
      .query(
        `UPDATE dbo.customers
         SET full_name = @name,
             mobile = @mobile,
             address = @address,
             assigned_mechanic_id = @assignedMechanicId,
             updated_at = SYSDATETIMEOFFSET()
         OUTPUT INSERTED.customer_id
         WHERE garage_id = @garageId AND customer_id = @customerId`
      );
    return r.recordset.length ? ok(res, r.recordset[0]) : fail(res, 'Customer not found', 404);
  } catch (e) {
    if (isUniqueConstraintError(e)) return fail(res, 'Mobile already exists', 409);
    throw e;
  }
}

export async function getGarageProfile(req: Request, res: Response) {
  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .query(
      `SELECT garage_id, garage_name, phone, address
       FROM dbo.garages
       WHERE garage_id = @garageId`
    );
  if (!r.recordset.length) return fail(res, 'Garage not found', 404);
  const row = r.recordset[0];
  const rawLang = String(req.query.lang ?? '').toLowerCase();
  const targetLang: SupportedLanguage | null =
    rawLang === 'en' || rawLang === 'gu' || rawLang === 'hi' ? rawLang : null;

  const [translatedName, translatedAddress] = targetLang
    ? await Promise.all([
        translateToLanguage(String(row.garage_name || ''), targetLang),
        translateToLanguage(String(row.address || ''), targetLang),
      ])
    : [row.garage_name, row.address];

  return ok(res, {
    garage_id: Number(row.garage_id),
    garage_name: row.garage_name,
    phone: row.phone,
    address: row.address,
    translated_name: translatedName,
    translated_address: translatedAddress,
  });
}

export async function updateGarageProfile(req: Request, res: Response) {
  const p = z
    .object({
      garageName: z.string().trim().min(2).max(150),
      phone: z.string().trim().max(20).default(''),
      address: z.string().trim().max(500).default(''),
    })
    .safeParse(req.body);
  if (!p.success) return fail(res, 'Invalid shop details');

  const pool = await getPool();
  const r = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .input('garageName', sql.NVarChar(150), p.data.garageName)
    .input('phone', sql.NVarChar(20), p.data.phone)
    .input('address', sql.NVarChar(sql.MAX), p.data.address)
    .query(
      `UPDATE dbo.garages
       SET garage_name = @garageName,
           phone = @phone,
           address = @address,
           updated_at = SYSDATETIMEOFFSET()
       OUTPUT INSERTED.garage_id, INSERTED.garage_name, INSERTED.phone, INSERTED.address
       WHERE garage_id = @garageId`
    );

  if (!r.recordset.length) return fail(res, 'Garage not found', 404);
  const row = r.recordset[0];
  return ok(
    res,
    {
      garage_id: Number(row.garage_id),
      garage_name: row.garage_name,
      phone: row.phone,
      address: row.address,
    },
    'Shop details saved'
  );
}
