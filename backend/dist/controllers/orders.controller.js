import { getPool, isUniqueConstraintError, sql, withTransaction } from '../config/db.js';
import { serviceOrderDto, statusDto } from '../dtos/schemas.js';
import { fail, ok } from '../utils/http.js';
export async function createOrder(req, res) {
    const parsed = serviceOrderDto.safeParse(req.body);
    if (!parsed.success)
        return fail(res, parsed.error.issues[0]?.message ?? 'Invalid service details');
    const d = parsed.data;
    try {
        const outcome = await withTransaction(async (tx) => {
            const check = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('customerId', sql.BigInt, d.customerId)
                .input('vehicleId', sql.BigInt, d.vehicleId)
                .query(`SELECT 1 AS found
           FROM dbo.customers c
           JOIN dbo.vehicles v ON v.customer_id = c.customer_id AND v.garage_id = c.garage_id
           WHERE c.garage_id = @garageId AND c.customer_id = @customerId AND v.vehicle_id = @vehicleId`);
            if (!check.recordset.length) {
                return { error: 'Customer or vehicle not found', statusCode: 404 };
            }
            const result = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('bookingId', sql.BigInt, d.bookingId ?? null)
                .input('customerId', sql.BigInt, d.customerId)
                .input('vehicleId', sql.BigInt, d.vehicleId)
                .input('serviceTypeId', sql.BigInt, d.serviceTypeId ?? null)
                .input('complaint', sql.NVarChar(sql.MAX), d.complaint)
                .query(`INSERT INTO dbo.service_orders (garage_id, booking_id, customer_id, vehicle_id, service_type_id, complaint)
           OUTPUT INSERTED.*
           VALUES (@garageId, @bookingId, @customerId, @vehicleId, @serviceTypeId, @complaint)`);
            const order = result.recordset[0];
            await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('orderId', sql.BigInt, order.service_order_id)
                .query(`INSERT INTO dbo.order_status_history (garage_id, service_order_id, new_status, note)
           VALUES (@garageId, @orderId, N'RECEIVED', N'Service started')`);
            return { data: order };
        });
        if ('error' in outcome && outcome.error) {
            return fail(res, outcome.error, outcome.statusCode);
        }
        return ok(res, { ...outcome.data, service_order_id: Number(outcome.data.service_order_id) }, 'Service started', 201);
    }
    catch (e) {
        if (isUniqueConstraintError(e)) {
            return fail(res, 'This booking already has a service order', 409);
        }
        console.error(e);
        return fail(res, 'Could not start service', 500);
    }
}
export async function listOrders(req, res) {
    const pool = await getPool();
    const result = await pool
        .request()
        .input('garageId', sql.BigInt, req.user.garageId)
        .query(`SELECT o.service_order_id, o.status, o.complaint, o.opened_at, c.full_name, c.mobile,
         v.registration_number, v.brand, v.model, st.name_gu AS service_name
       FROM dbo.service_orders o
       JOIN dbo.customers c ON c.customer_id = o.customer_id AND c.garage_id = o.garage_id
       JOIN dbo.vehicles v ON v.vehicle_id = o.vehicle_id AND v.garage_id = o.garage_id
       LEFT JOIN dbo.service_types st ON st.service_type_id = o.service_type_id AND st.garage_id = o.garage_id
       WHERE o.garage_id = @garageId AND o.status <> N'DELIVERED'
       ORDER BY o.opened_at DESC`);
    return ok(res, result.recordset.map((row) => ({
        ...row,
        service_order_id: Number(row.service_order_id),
    })));
}
export async function updateOrderStatus(req, res) {
    const id = Number(req.params.id);
    const parsed = statusDto.safeParse(req.body);
    if (!Number.isInteger(id) || id < 1)
        return fail(res, 'Invalid service order');
    if (!parsed.success)
        return fail(res, parsed.error.issues[0]?.message ?? 'Invalid status');
    try {
        const outcome = await withTransaction(async (tx) => {
            const old = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('id', sql.BigInt, id)
                .query(`SELECT status
           FROM dbo.service_orders WITH (UPDLOCK, HOLDLOCK)
           WHERE garage_id = @garageId AND service_order_id = @id`);
            if (!old.recordset.length) {
                return { error: 'Service order not found', statusCode: 404 };
            }
            await tx
                .request()
                .input('status', sql.NVarChar(24), parsed.data.status)
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('id', sql.BigInt, id)
                .query(`UPDATE dbo.service_orders
           SET status = @status,
               completed_at = CASE WHEN @status IN (N'READY', N'DELIVERED') THEN SYSDATETIMEOFFSET() ELSE completed_at END
           WHERE garage_id = @garageId AND service_order_id = @id`);
            await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('id', sql.BigInt, id)
                .input('oldStatus', sql.NVarChar(24), old.recordset[0].status)
                .input('newStatus', sql.NVarChar(24), parsed.data.status)
                .input('note', sql.NVarChar(sql.MAX), parsed.data.note)
                .query(`INSERT INTO dbo.order_status_history (garage_id, service_order_id, old_status, new_status, note)
           VALUES (@garageId, @id, @oldStatus, @newStatus, @note)`);
            return { data: { serviceOrderId: id, status: parsed.data.status } };
        });
        if ('error' in outcome && outcome.error) {
            return fail(res, outcome.error, outcome.statusCode);
        }
        return ok(res, outcome.data, 'Status updated');
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Could not update status', 500);
    }
}
