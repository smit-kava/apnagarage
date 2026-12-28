import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import { login, setupOwner } from '../controllers/auth.controller.js';
import {
  createCustomer,
  createVehicle,
  deleteCustomer,
  listCustomers,
  searchCustomers,
  updateCustomer,
} from '../controllers/customers.controller.js';
import {
  createPublicBooking,
  listBookings,
  resendPublicBookingOtp,
  verifyPublicBookingOtp,
} from '../controllers/bookings.controller.js';
import { createOrder, listOrders, updateOrderStatus } from '../controllers/orders.controller.js';
import {
  addPayment,
  createInvoice,
  listInvoices,
  updateInvoice,
} from '../controllers/billing.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { getPool } from '../config/db.js';
import { fail, ok } from '../utils/http.js';
import * as workshop from '../controllers/workshop.controller.js';

const handle =
  (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => {
    void fn(req, res).catch(next);
  };

const router = Router();

router.get(
  '/health',
  handle(async (_req, res) => {
    const pool = await getPool();
    const r = await pool.request().query('SELECT DB_NAME() AS databaseName');
    return ok(
      res,
      { database: 'connected', name: r.recordset[0]?.databaseName ?? null },
      'API is healthy'
    );
  })
);

router.post('/auth/setup-owner', setupOwner);
router.post('/auth/login', login);
router.post('/auth/register-mechanic', (_req, res) =>
  fail(res, 'Mechanic self-registration is disabled. Admin login only.', 403)
);

router.get(
  '/public/garage',
  handle(async (_req, res) => {
    const pool = await getPool();
    const r = await pool
      .request()
      .query(
        'SELECT garage_name, phone, address FROM dbo.garages WHERE garage_id = 1'
      );
    return ok(
      res,
      r.recordset[0] ?? { garage_name: 'Apna Garage', phone: '', address: '' }
    );
  })
);

router.get(
  '/public/service-types',
  handle(async (_req, res) => {
    const pool = await getPool();
    const r = await pool
      .request()
      .query(
        `SELECT service_type_id AS id, name_gu, name_en
         FROM dbo.service_types
         WHERE garage_id = 1 AND is_active = 1
         ORDER BY sort_order`
      );
    return ok(
      res,
      r.recordset.map((row) => ({ ...row, id: Number(row.id) }))
    );
  })
);

router.post('/public/bookings', createPublicBooking);
router.post('/public/bookings/:bookingId/verify-otp', verifyPublicBookingOtp);
router.post('/public/bookings/:bookingId/resend-otp', resendPublicBookingOtp);

router.use(requireAuth);

router.get('/workshop/mechanics', workshop.ownerOnly, handle(workshop.listMechanics));
router.patch('/workshop/mechanics/:id', workshop.ownerOnly, handle(workshop.updateMechanic));
router.get('/workshop/machines', workshop.ownerOnly, handle(workshop.listMachines));
router.post('/workshop/machines', workshop.ownerOnly, handle(workshop.saveMachine));
router.patch('/workshop/machines/:id', workshop.ownerOnly, handle(workshop.saveMachine));
router.delete('/workshop/machines/:id', workshop.ownerOnly, handle(workshop.deleteMachine));
router.get('/workshop/jobs', handle(workshop.listJobs));
router.post('/workshop/jobs', workshop.ownerOnly, handle(workshop.assignJob));
router.patch('/workshop/jobs/:id', handle(workshop.updateJob));
router.get('/workshop/directory', workshop.ownerOnly, handle(workshop.directory));
router.post('/workshop/directory', workshop.ownerOnly, handle(workshop.addDirectoryUser));
router.patch(
  '/workshop/directory/customers/:id',
  workshop.ownerOnly,
  handle(workshop.updateDirectoryCustomer)
);

router.get('/garage', handle(workshop.getGarageProfile));
router.patch('/garage', handle(workshop.updateGarageProfile));
router.get('/customers', handle(listCustomers));
router.get('/customers/search', handle(searchCustomers));
router.post('/customers', createCustomer);
router.patch('/customers/:id', updateCustomer);
router.delete('/customers/:id', deleteCustomer);
router.post('/vehicles', createVehicle);
router.get('/bookings', handle(listBookings));
router.post('/service-orders', createOrder);
router.get('/service-orders', handle(listOrders));
router.patch('/service-orders/:id/status', updateOrderStatus);
router.post('/invoices', createInvoice);
router.patch('/invoices/:invoiceId', updateInvoice);
router.get('/invoices', handle(listInvoices));
router.post('/invoices/:invoiceId/payments', addPayment);

router.use(workshop.ownerOnly);

export default router;
