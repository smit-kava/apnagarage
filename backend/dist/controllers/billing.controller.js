import { getPool, isUniqueConstraintError, sql, withTransaction } from '../config/db.js';
import { invoiceDto, paymentDto } from '../dtos/schemas.js';
import { fail, ok } from '../utils/http.js';
export async function createInvoice(req, res) {
    const parsed = invoiceDto.safeParse(req.body);
    if (!parsed.success)
        return fail(res, parsed.error.issues[0]?.message ?? 'Invalid invoice');
    const d = parsed.data;
    const subtotal = d.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
    if (d.discount > subtotal)
        return fail(res, 'Discount cannot exceed subtotal');
    const total = Number((subtotal - d.discount).toFixed(2));
    try {
        const outcome = await withTransaction(async (tx) => {
            const order = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('serviceOrderId', sql.BigInt, d.serviceOrderId)
                .query('SELECT 1 AS found FROM dbo.service_orders WHERE garage_id = @garageId AND service_order_id = @serviceOrderId');
            if (!order.recordset.length) {
                return { error: 'Service order not found', statusCode: 404 };
            }
            const invoiceNumber = `AG-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
            const inv = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('serviceOrderId', sql.BigInt, d.serviceOrderId)
                .input('invoiceNumber', sql.NVarChar(40), invoiceNumber)
                .input('subtotal', sql.Decimal(12, 2), Number(subtotal.toFixed(2)))
                .input('discount', sql.Decimal(12, 2), Number(d.discount.toFixed(2)))
                .input('total', sql.Decimal(12, 2), total)
                .query(`INSERT INTO dbo.invoices (garage_id, service_order_id, invoice_number, subtotal, discount, total)
           OUTPUT INSERTED.*
           VALUES (@garageId, @serviceOrderId, @invoiceNumber, @subtotal, @discount, @total)`);
            const invoice = inv.recordset[0];
            for (const item of d.items) {
                await tx
                    .request()
                    .input('garageId', sql.BigInt, req.user.garageId)
                    .input('invoiceId', sql.BigInt, invoice.invoice_id)
                    .input('description', sql.NVarChar(200), item.description)
                    .input('quantity', sql.Decimal(10, 2), item.quantity)
                    .input('unitPrice', sql.Decimal(12, 2), item.unitPrice)
                    .input('lineTotal', sql.Decimal(12, 2), Number((item.quantity * item.unitPrice).toFixed(2)))
                    .query(`INSERT INTO dbo.invoice_items (garage_id, invoice_id, description, quantity, unit_price, line_total)
             VALUES (@garageId, @invoiceId, @description, @quantity, @unitPrice, @lineTotal)`);
            }
            return { data: invoice };
        });
        if ('error' in outcome && outcome.error) {
            return fail(res, outcome.error, outcome.statusCode);
        }
        return ok(res, { ...outcome.data, invoice_id: Number(outcome.data.invoice_id) }, 'Invoice created', 201);
    }
    catch (e) {
        if (isUniqueConstraintError(e)) {
            return fail(res, 'An invoice already exists for this service', 409);
        }
        console.error(e);
        return fail(res, 'Could not create invoice', 500);
    }
}
export async function addPayment(req, res) {
    const id = Number(req.params.invoiceId);
    const parsed = paymentDto.safeParse(req.body);
    if (!Number.isInteger(id) || id < 1)
        return fail(res, 'Invalid invoice');
    if (!parsed.success)
        return fail(res, parsed.error.issues[0]?.message ?? 'Invalid payment');
    const p = parsed.data;
    try {
        const outcome = await withTransaction(async (tx) => {
            const inv = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('invoiceId', sql.BigInt, id)
                .query(`SELECT i.total, COALESCE(SUM(p.amount), 0) AS paid
           FROM dbo.invoices i WITH (UPDLOCK, HOLDLOCK)
           LEFT JOIN dbo.payments p ON p.invoice_id = i.invoice_id AND p.garage_id = i.garage_id
           WHERE i.garage_id = @garageId AND i.invoice_id = @invoiceId
           GROUP BY i.invoice_id, i.total`);
            if (!inv.recordset.length) {
                return { error: 'Invoice not found', statusCode: 404 };
            }
            const balance = Number(inv.recordset[0].total) - Number(inv.recordset[0].paid);
            if (p.amount > balance) {
                return { error: 'Payment exceeds remaining balance', statusCode: 400 };
            }
            const result = await tx
                .request()
                .input('garageId', sql.BigInt, req.user.garageId)
                .input('invoiceId', sql.BigInt, id)
                .input('amount', sql.Decimal(12, 2), p.amount)
                .input('paymentMethod', sql.NVarChar(10), p.paymentMethod)
                .input('referenceNumber', sql.NVarChar(100), p.referenceNumber)
                .input('notes', sql.NVarChar(sql.MAX), p.notes)
                .query(`INSERT INTO dbo.payments (garage_id, invoice_id, amount, payment_method, reference_number, notes)
           OUTPUT INSERTED.*
           VALUES (@garageId, @invoiceId, @amount, @paymentMethod, @referenceNumber, @notes)`);
            return {
                data: {
                    payment: result.recordset[0],
                    balanceAfter: Number((balance - p.amount).toFixed(2)),
                },
            };
        });
        if ('error' in outcome && outcome.error) {
            return fail(res, outcome.error, outcome.statusCode);
        }
        return ok(res, outcome.data, 'Payment recorded', 201);
    }
    catch (e) {
        console.error(e);
        return fail(res, 'Could not record payment', 500);
    }
}
export async function listInvoices(req, res) {
    const pool = await getPool();
    const result = await pool
        .request()
        .input('garageId', sql.BigInt, req.user.garageId)
        .query(`SELECT TOP (100)
         i.invoice_id, i.invoice_number, i.total, i.created_at,
         COALESCE(SUM(p.amount), 0) AS paid,
         i.total - COALESCE(SUM(p.amount), 0) AS balance
       FROM dbo.invoices i
       LEFT JOIN dbo.payments p ON p.invoice_id = i.invoice_id AND p.garage_id = i.garage_id
       WHERE i.garage_id = @garageId
       GROUP BY i.invoice_id, i.invoice_number, i.total, i.created_at
       ORDER BY i.created_at DESC`);
    return ok(res, result.recordset.map((row) => ({
        ...row,
        invoice_id: Number(row.invoice_id),
        total: String(row.total),
        paid: String(row.paid),
        balance: String(row.balance),
    })));
}
