import { Request, Response } from 'express';
import { getPool, isUniqueConstraintError, sql, withTransaction } from '../config/db.js';
import { customerDto, vehicleDto } from '../dtos/schemas.js';
import { fail, ok } from '../utils/http.js';

type CustomerRow = {
  customer_id: unknown;
  full_name: string;
  mobile: string;
  address: string;
  assigned_mechanic_id: unknown;
  mechanic_name: string | null;
  created_at?: unknown;
};

async function attachVehicles(garageId: number, customers: CustomerRow[]) {
  if (!customers.length) return [];

  const pool = await getPool();
  const customerIds = customers.map((c) => Number(c.customer_id));
  const vehiclesRequest = pool.request().input('garageId', sql.BigInt, garageId);
  const idParams = customerIds.map((id, index) => {
    const paramName = `cid${index}`;
    vehiclesRequest.input(paramName, sql.BigInt, id);
    return `@${paramName}`;
  });

  const vehiclesResult = await vehiclesRequest.query(
    `SELECT vehicle_id, customer_id, registration_number, vehicle_type, brand, model, bike_image
     FROM dbo.vehicles
     WHERE garage_id = @garageId AND customer_id IN (${idParams.join(', ')})`
  );

  const vehiclesByCustomer = new Map<number, unknown[]>();
  for (const v of vehiclesResult.recordset) {
    const cid = Number(v.customer_id);
    const list = vehiclesByCustomer.get(cid) ?? [];
    list.push({
      vehicleId: Number(v.vehicle_id),
      registrationNumber: v.registration_number,
      vehicleType: v.vehicle_type,
      brand: v.brand,
      model: v.model,
      bikeImage: v.bike_image ?? null,
    });
    vehiclesByCustomer.set(cid, list);
  }

  return customers.map((c) => ({
    customer_id: Number(c.customer_id),
    full_name: c.full_name,
    mobile: c.mobile,
    address: c.address,
    assigned_mechanic_id:
      c.assigned_mechanic_id !== null && c.assigned_mechanic_id !== undefined
        ? Number(c.assigned_mechanic_id)
        : null,
    mechanic_name: c.mechanic_name ?? null,
    created_at: c.created_at ?? undefined,
    vehicles: vehiclesByCustomer.get(Number(c.customer_id)) ?? [],
  }));
}

export async function listCustomers(req: Request, res: Response) {
  const pool = await getPool();
  const result = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .query(
      `SELECT TOP (500)
         c.customer_id, c.full_name, c.mobile, c.address,
         c.assigned_mechanic_id, u.full_name AS mechanic_name, c.created_at
       FROM dbo.customers c
       LEFT JOIN dbo.app_users u ON u.garage_id = c.garage_id AND u.user_id = c.assigned_mechanic_id
       WHERE c.garage_id = @garageId
       ORDER BY c.created_at DESC`
    );

  return ok(res, await attachVehicles(req.user!.garageId, result.recordset));
}

export async function searchCustomers(req: Request, res: Response) {
  const q = String(req.query.q ?? '').trim();
  if (q.length < 2) return fail(res, 'Enter at least 2 characters');

  const pool = await getPool();
  const customersResult = await pool
    .request()
    .input('garageId', sql.BigInt, req.user!.garageId)
    .input('q', sql.NVarChar(152), `%${q}%`)
    .query(
      `SELECT TOP (50)
         c.customer_id, c.full_name, c.mobile, c.address,
         c.assigned_mechanic_id, u.full_name AS mechanic_name, c.created_at
       FROM dbo.customers c
       LEFT JOIN dbo.app_users u ON u.garage_id = c.garage_id AND u.user_id = c.assigned_mechanic_id
       WHERE c.garage_id = @garageId
         AND (c.mobile LIKE @q OR c.full_name LIKE @q)
       ORDER BY c.full_name`
    );

  return ok(res, await attachVehicles(req.user!.garageId, customersResult.recordset));
}

export async function createCustomer(req: Request, res: Response) {
  const parsed = customerDto.safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.issues[0]?.message ?? 'Invalid customer details');
  const { fullName, mobile, address, notes, assignedMechanicId } = parsed.data;
  const isOwner = req.user!.role === 'OWNER';

  try {
    const outcome = await withTransaction(async (tx) => {
      const targetMechanicId: number | null | undefined = isOwner
        ? assignedMechanicId
        : req.user!.userId;

      if (isOwner && targetMechanicId !== undefined && targetMechanicId !== null) {
        const mechanicCheck = await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('mechanicId', sql.BigInt, targetMechanicId)
          .query(
            `SELECT 1 AS found
             FROM dbo.app_users
             WHERE garage_id = @garageId AND user_id = @mechanicId AND role = N'STAFF' AND is_active = 1`
          );
        if (!mechanicCheck.recordset.length) {
          return { error: 'Assigned mechanic not found or inactive', statusCode: 400 as const };
        }
      }

      const existingRes = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('mobile', sql.NVarChar(15), mobile)
        .query(
          `SELECT customer_id, assigned_mechanic_id
           FROM dbo.customers WITH (UPDLOCK, HOLDLOCK)
           WHERE garage_id = @garageId AND mobile = @mobile`
        );

      if (existingRes.recordset.length) {
        const existing = existingRes.recordset[0];
        const existingMechanicId =
          existing.assigned_mechanic_id !== null && existing.assigned_mechanic_id !== undefined
            ? Number(existing.assigned_mechanic_id)
            : null;

        const nextMechanicId = isOwner
          ? targetMechanicId !== undefined
            ? targetMechanicId
            : existingMechanicId
          : existingMechanicId ?? req.user!.userId;

        const updated = await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('customerId', sql.BigInt, existing.customer_id)
          .input('fullName', sql.NVarChar(150), fullName)
          .input('address', sql.NVarChar(sql.MAX), address)
          .input('notes', sql.NVarChar(sql.MAX), notes)
          .input('assignedMechanicId', sql.BigInt, nextMechanicId)
          .query(
            `UPDATE dbo.customers
             SET full_name = @fullName,
                 address = @address,
                 notes = @notes,
                 assigned_mechanic_id = @assignedMechanicId,
                 updated_at = SYSDATETIMEOFFSET()
             OUTPUT INSERTED.customer_id, INSERTED.full_name, INSERTED.mobile, INSERTED.address, INSERTED.assigned_mechanic_id
             WHERE garage_id = @garageId AND customer_id = @customerId`
          );

        return { data: updated.recordset[0] };
      }

      const inserted = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('fullName', sql.NVarChar(150), fullName)
        .input('mobile', sql.NVarChar(15), mobile)
        .input('address', sql.NVarChar(sql.MAX), address)
        .input('notes', sql.NVarChar(sql.MAX), notes)
        .input('assignedMechanicId', sql.BigInt, targetMechanicId ?? null)
        .query(
          `INSERT INTO dbo.customers (garage_id, full_name, mobile, address, notes, assigned_mechanic_id)
           OUTPUT INSERTED.customer_id, INSERTED.full_name, INSERTED.mobile, INSERTED.address, INSERTED.assigned_mechanic_id
           VALUES (@garageId, @fullName, @mobile, @address, @notes, @assignedMechanicId)`
        );

      return { data: inserted.recordset[0] };
    });

    if ('error' in outcome && outcome.error) {
      return fail(res, outcome.error, outcome.statusCode);
    }

    const row = outcome.data;
    return ok(
      res,
      {
        ...row,
        customer_id: Number(row.customer_id),
        assigned_mechanic_id:
          row.assigned_mechanic_id !== null && row.assigned_mechanic_id !== undefined
            ? Number(row.assigned_mechanic_id)
            : null,
      },
      'Customer saved',
      201
    );
  } catch (e) {
    console.error(e);
    return fail(res, 'Could not save customer', 500);
  }
}

export async function updateCustomer(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return fail(res, 'Invalid customer');
  const parsed = customerDto.safeParse(req.body);
  if (!parsed.success) {
    return fail(res, parsed.error.issues[0]?.message ?? 'Invalid customer details');
  }
  const { fullName, mobile, address, notes, assignedMechanicId } = parsed.data;
  const isOwner = req.user!.role === 'OWNER';

  try {
    const pool = await getPool();
    if (isOwner && assignedMechanicId !== undefined && assignedMechanicId !== null) {
      const mechanicCheck = await pool
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('mechanicId', sql.BigInt, assignedMechanicId)
        .query(
          `SELECT 1 AS found
           FROM dbo.app_users
           WHERE garage_id = @garageId AND user_id = @mechanicId AND role = N'STAFF' AND is_active = 1`
        );
      if (!mechanicCheck.recordset.length) {
        return fail(res, 'Assigned mechanic not found or inactive', 400);
      }
    }

    const request = pool
      .request()
      .input('garageId', sql.BigInt, req.user!.garageId)
      .input('customerId', sql.BigInt, id)
      .input('fullName', sql.NVarChar(150), fullName)
      .input('mobile', sql.NVarChar(15), mobile)
      .input('address', sql.NVarChar(sql.MAX), address)
      .input('notes', sql.NVarChar(sql.MAX), notes);

    const updateMechanicClause =
      isOwner && assignedMechanicId !== undefined
        ? ', assigned_mechanic_id = @assignedMechanicId'
        : '';

    if (isOwner && assignedMechanicId !== undefined) {
      request.input('assignedMechanicId', sql.BigInt, assignedMechanicId);
    }

    const result = await request.query(
      `UPDATE dbo.customers
       SET full_name = @fullName,
           mobile = @mobile,
           address = @address,
           notes = @notes${updateMechanicClause},
           updated_at = SYSDATETIMEOFFSET()
       OUTPUT INSERTED.customer_id, INSERTED.full_name, INSERTED.mobile, INSERTED.address, INSERTED.assigned_mechanic_id
       WHERE garage_id = @garageId AND customer_id = @customerId`
    );

    if (!result.recordset.length) return fail(res, 'Customer not found', 404);

    const row = result.recordset[0];
    return ok(
      res,
      {
        ...row,
        customer_id: Number(row.customer_id),
        assigned_mechanic_id:
          row.assigned_mechanic_id !== null && row.assigned_mechanic_id !== undefined
            ? Number(row.assigned_mechanic_id)
            : null,
      },
      'Customer updated'
    );
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      return fail(res, 'Mobile number already exists', 409);
    }
    console.error(e);
    return fail(res, 'Could not update customer', 500);
  }
}

export async function deleteCustomer(req: Request, res: Response) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) return fail(res, 'Invalid customer');

  try {
    const outcome = await withTransaction(async (tx) => {
      const exists = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('customerId', sql.BigInt, id)
        .query(
          'SELECT 1 AS found FROM dbo.customers WHERE garage_id = @garageId AND customer_id = @customerId'
        );
      if (!exists.recordset.length) {
        return { error: 'Customer not found', statusCode: 404 as const };
      }

      const refs = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('customerId', sql.BigInt, id)
        .query(
          `SELECT TOP (1) 1 AS has_refs
           FROM dbo.service_orders
           WHERE garage_id = @garageId AND customer_id = @customerId
           UNION ALL
           SELECT TOP (1) 1 AS has_refs
           FROM dbo.bookings
           WHERE garage_id = @garageId AND customer_id = @customerId`
        );
      if (refs.recordset.length) {
        return {
          error: 'Cannot delete customer with existing service orders or bookings',
          statusCode: 409 as const,
        };
      }

      await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('customerId', sql.BigInt, id)
        .query(
          'DELETE FROM dbo.vehicles WHERE garage_id = @garageId AND customer_id = @customerId'
        );

      await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('customerId', sql.BigInt, id)
        .query(
          'DELETE FROM dbo.customers WHERE garage_id = @garageId AND customer_id = @customerId'
        );

      return { data: { customer_id: id } };
    });

    if ('error' in outcome && outcome.error) {
      return fail(res, outcome.error, outcome.statusCode);
    }

    return ok(res, outcome.data, 'Customer deleted');
  } catch (e) {
    console.error(e);
    return fail(res, 'Could not delete customer', 500);
  }
}

export async function createVehicle(req: Request, res: Response) {
  const parsed = vehicleDto.safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.issues[0]?.message ?? 'Invalid vehicle details');
  const v = parsed.data;
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input('garageId', sql.BigInt, req.user!.garageId)
      .input('customerId', sql.BigInt, v.customerId)
      .input('registrationNumber', sql.NVarChar(20), v.registrationNumber)
      .input('vehicleType', sql.NVarChar(20), v.vehicleType)
      .input('brand', sql.NVarChar(80), v.brand)
      .input('model', sql.NVarChar(100), v.model)
      .input('notes', sql.NVarChar(sql.MAX), v.notes)
      .input('bikeImage', sql.NVarChar(sql.MAX), v.bikeImage ?? null)
      .query(
        `INSERT INTO dbo.vehicles (garage_id, customer_id, registration_number, vehicle_type, brand, model, notes, bike_image)
         OUTPUT INSERTED.vehicle_id, INSERTED.customer_id, INSERTED.registration_number, INSERTED.vehicle_type, INSERTED.brand, INSERTED.model, INSERTED.bike_image
         VALUES (@garageId, @customerId, @registrationNumber, @vehicleType, @brand, @model, @notes, @bikeImage)`
      );
    const row = result.recordset[0];
    return ok(
      res,
      { ...row, vehicle_id: Number(row.vehicle_id), customer_id: Number(row.customer_id) },
      'Vehicle saved',
      201
    );
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      return fail(res, 'This vehicle number is already registered', 409);
    }
    console.error(e);
    return fail(res, 'Could not save vehicle', 500);
  }
}