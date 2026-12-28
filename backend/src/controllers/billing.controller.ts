import { Request, Response } from 'express';
import { getPool, isUniqueConstraintError, sql, withTransaction } from '../config/db.js';
import { invoiceDto, paymentDto } from '../dtos/schemas.js';
import { fail, ok } from '../utils/http.js';

export async function createInvoice(req: Request, res: Response) {
  const parsed = invoiceDto.safeParse(req.body);
  if (!parsed.success) return fail(res, parsed.error.issues[0]?.message ?? 'Invalid invoice');
  const d = parsed.data;
  const subtotal = d.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0);
  if (d.discount > subtotal) return fail(res, 'Discount cannot exceed subtotal');
  const total = Number((subtotal - d.discount).toFixed(2));

  try {
    const outcome = await withTransaction(async (tx) => {
      const orderRes = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('serviceOrderId', sql.BigInt, d.serviceOrderId)
        .query(
          `SELECT status
           FROM dbo.service_orders WITH (UPDLOCK, HOLDLOCK)
           WHERE garage_id = @garageId AND service_order_id = @serviceOrderId`
        );
      if (!orderRes.recordset.length) {
        return { error: 'Service order not found', statusCode: 404 as const };
      }

      const oldStatus = String(orderRes.recordset[0].status);
      const invoiceNumber = `AG-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;

      const inv = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('serviceOrderId', sql.BigInt, d.serviceOrderId)
        .input('invoiceNumber', sql.NVarChar(40), invoiceNumber)
        .input('subtotal', sql.Decimal(12, 2), Number(subtotal.toFixed(2)))
        .input('discount', sql.Decimal(12, 2), Number(d.discount.toFixed(2)))
        .input('total', sql.Decimal(12, 2), total)
        .query(
          `INSERT INTO dbo.invoices (garage_id, service_order_id, invoice_number, subtotal, discount, total)
           OUTPUT INSERTED.*
           VALUES (@garageId, @serviceOrderId, @invoiceNumber, @subtotal, @discount, @total)`
        );

      const invoice = inv.recordset[0];
      for (const item of d.items) {
        await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('invoiceId', sql.BigInt, invoice.invoice_id)
          .input('description', sql.NVarChar(200), item.description)
          .input('quantity', sql.Decimal(10, 2), item.quantity)
          .input('unitPrice', sql.Decimal(12, 2), item.unitPrice)
          .input(
            'lineTotal',
            sql.Decimal(12, 2),
            Number((item.quantity * item.unitPrice).toFixed(2))
          )
          .query(
            `INSERT INTO dbo.invoice_items (garage_id, invoice_id, description, quantity, unit_price, line_total)
             VALUES (@garageId, @invoiceId, @description, @quantity, @unitPrice, @lineTotal)`
          );
      }

      if (oldStatus === 'RECEIVED' || oldStatus === 'IN_PROGRESS') {
        await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('serviceOrderId', sql.BigInt, d.serviceOrderId)
          .query(
            `UPDATE dbo.service_orders
             SET status = N'READY',
                 completed_at = COALESCE(completed_at, SYSDATETIMEOFFSET())
             WHERE garage_id = @garageId AND service_order_id = @serviceOrderId`
          );

        await tx
          .request()
          .input('garageId', sql.BigInt, req.user!.garageId)
          .input('serviceOrderId', sql.BigInt, d.serviceOrderId)
          .input('oldStatus', sql.NVarChar(24), oldStatus)
          .query(
            `INSERT INTO dbo.order_status_history (garage_id, service_order_id, old_status, new_status, note)
             VALUES (@garageId, @serviceOrderId, @oldStatus, N'READY', N'Invoice generated - bike ready for delivery')`
          );
      }

      return { data: invoice };
    });

    if ('error' in outcome && outcome.error) {
      return fail(res, outcome.error, outcome.statusCode);
    }

    return ok(
      res,
      { ...outcome.data, invoice_id: Number(outcome.data.invoice_id) },
      'Invoice created and bike marked ready for delivery',
      201
    );
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      return fail(res, 'An invoice already exists for this service', 409);
    }
    console.error(e);
    return fail(res, 'Could not create invoice', 500);
  }
}

export async function addPayment(req: Request, res: Response) {
  const id = Number(req.params.invoiceId);
  const parsed = paymentDto.safeParse(req.body);
  if (!Number.isInteger(id) || id < 1) return fail(res, 'Invalid invoice');
  if (!parsed.success) return fail(res, parsed.error.issues[0]?.message ?? 'Invalid payment');
  const p = parsed.data;

  try {
    const outcome = await withTransaction(async (tx) => {
      const inv = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('invoiceId', sql.BigInt, id)
        .query(
          `SELECT i.total, i.service_order_id, o.status AS order_status, COALESCE(SUM(p.amount), 0) AS paid
           FROM dbo.invoices i WITH (UPDLOCK, HOLDLOCK)
           JOIN dbo.service_orders o ON o.service_order_id = i.service_order_id AND o.garage_id = i.garage_id
           LEFT JOIN dbo.payments p ON p.invoice_id = i.invoice_id AND p.garage_id = i.garage_id
           WHERE i.garage_id = @garageId AND i.invoice_id = @invoiceId
           GROUP BY i.invoice_id, i.total, i.service_order_id, o.status`
        );
      if (!inv.recordset.length) {
        return { error: 'Invoice not found', statusCode: 404 as const };
      }

      const row = inv.recordset[0];
      const balance = Number(row.total) - Number(row.paid);
      if (p.amount > balance) {
        return { error: 'Payment exceeds remaining balance', statusCode: 400 as const };
      }

      const result = await tx
        .request()
        .input('garageId', sql.BigInt, req.user!.garageId)
        .input('invoiceId', sql.BigInt, id)
        .input('amount', sql.Decimal(12, 2), p.amount)
        .input('paymentMethod', sql.NVarChar(10), p.paymentMethod)
        .input('referenceNumber', sql.NVarChar(100), p.referenceNumber)
        .input('notes', sql.NVarChar(sql.MAX), p.notes)
        .query(
          `INSERT INTO dbo.payments (garage_id, invoice_id, amount, payment_method, reference_number, notes)
           OUTPUT INSERTED.*
           VALUES (@garageId, @invoiceId, @amount, @paymen