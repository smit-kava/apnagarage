import { useEffect, useState } from 'react';
import { LocalShippingOutlined, Print } from '@mui/icons-material';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { FormSelectField, FormTextField } from '../../components/common/FormFields';
import { Feedback, Page, SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { resources } from '../../i18n/resources';
import { getApiErrorMessage } from '../../services/api';
import { billingApi, serviceOrderApi } from '../../services/garageApi';
import {
  InvoiceModel,
  PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
} from '../../types';

type CreateInvoiceForm = {
  order: string;
  description: string;
  quantity: string;
  price: string;
  discount: string;
};

type RecordPaymentForm = {
  invoice: string;
  amount: string;
  method: PaymentMethod;
};

const INVOICE_DEFAULTS: CreateInvoiceForm = {
  order: '',
  description: '',
  quantity: '1',
  price: '',
  discount: '0',
};

const PAYMENT_DEFAULTS: RecordPaymentForm = {
  invoice: '',
  amount: '',
  method: 'CASH',
};

export default function BillingPage() {
  const { t } = useLanguage();
  const gu = resources.gu;
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get('orderId') || '';
  const [printInvoice, setPrintInvoice] = useState<InvoiceModel | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['invoices'],
    queryFn: billingApi.listInvoices,
  });

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: serviceOrderApi.list,
  });

  const invoiceForm = useForm<CreateInvoiceForm>({
    defaultValues: {
      ...INVOICE_DEFAULTS,
      order: preselectedOrderId,
    },
    mode: 'onBlur',
  });

  const paymentForm = useForm<RecordPaymentForm>({
    defaultValues: PAYMENT_DEFAULTS,
    mode: 'onBlur',
  });

  useEffect(() => {
    if (preselectedOrderId) {
      invoiceForm.setValue('order', preselectedOrderId);
    }
  }, [preselectedOrderId, invoiceForm]);

  const selectedInvoiceId = paymentForm.watch('invoice');
  useEffect(() => {
    if (!selectedInvoiceId || !invoicesQuery.data) return;
    const match = invoicesQuery.data.find(
      (inv) => String(inv.invoice_id) === selectedInvoiceId
    );
    if (match && match.remainingBalance > 0) {
      paymentForm.setValue('amount', String(match.remainingBalance));
    }
  }, [selectedInvoiceId, invoicesQuery.data, paymentForm]);

  const createInvoiceMutation = useMutation({
    mutationFn: (values: CreateInvoiceForm) =>
      billingApi.createInvoice({
        serviceOrderId: Number(values.order),
        discount: Number(values.discount || 0),
        items: [
          {
            description: values.description.trim(),
            quantity: Number(values.quantity),
            unitPrice: Number(values.price),
          },
        ],
      }),
    onSuccess: async () => {
      invoiceForm.reset(INVOICE_DEFAULTS);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const recordPaymentMutation = useMutation({
    mutationFn: (values: RecordPaymentForm) =>
      billingApi.recordPayment(Number(values.invoice), {
        amount: Number(values.amount),
        paymentMethod: values.method,
      }),
    onSuccess: async () => {
      paymentForm.reset(PAYMENT_DEFAULTS);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const deliverBikeMutation = useMutation({
    mutationFn: (serviceOrderId: number) =>
      serviceOrderApi.updateStatus(serviceOrderId, 'DELIVERED'),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const orderOptions = (ordersQuery.data ?? []).map((order) => ({
    value: String(order.service_order_id),
    label: `#${order.service_order_id} · ${order.full_name} (${order.registration_number})`,
  }));

  const unpaidInvoiceOptions = (invoicesQuery.data ?? [])
    .filter((invoice) => !invoice.isFullyPaid)
    .map((invoice) => ({
      value: String(invoice.invoice_id),
      label: `${invoice.invoice_number} · ${invoice.customer_name || ''} · ${t('balance')}: ₹${invoice.balance}`,
    }));

  const paymentOptions = PAYMENT_METHOD_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <Page title="billing">
      <Stack spacing={2.5}>
        <Feedback
          loading={invoicesQuery.isLoading}
          error={invoicesQuery.isError}
          empty={invoicesQuery.isSuccess && invoicesQuery.data.length === 0}
        />

        {invoicesQuery.data?.map((invoice) => {
          const isDelivered = invoice.order_status === 'DELIVERED';
          const isReady = invoice.isReadyForDelivery;

          return (
            <Paper key={invoice.invoice_id} sx={{ p: 2.5 }}>
              <Stack spacing={1.25}>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  gap={1}
                  flexWrap="wrap"
                >
                  <Typography fontWeight={700}>
                    {invoice.invoice_number}
                    {invoice.customer_name ? ` · ${invoice.customer_name}` : ''}
                    {invoice.registration_number
                      ? ` (${invoice.registration_number})`
                      : ''}
                  </Typography>

                  {invoice.order_status && (
                    <Chip
                      size="small"
                      color={
                        isDelivered
                          ? 'success'
                          : isReady
                            ? 'primary'
                            : 'default'
                      }
                      label={
                        isDelivered
                          ? t('delivered')
                          : isReady
                            ? t('readyForDelivery')
                            : invoice.order_status
                      }
                    />
                  )}
                </Stack>

                {invoice.customer_mobile && (
                  <Typography variant="body2" color="text.secondary">
                    {t('mobile')}: {invoice.customer_mobile}
                    {invoice.vehicle_brand || invoice.vehicle_model
                      ? ` · ${invoice.vehicle_brand || ''} ${invoice.vehicle_model || ''}`
                      : ''}
                  </Typography>
                )}

                <Typography>
                  {t('total')}: ₹{invoice.total} · {t('paid')}: ₹{invoice.paid} ·{' '}
                  {t('balance')}: ₹{invoice.balance}
                </Typography>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<Print />}
                    onClick={() => setPrintInvoice(invoice)}
                  >
                    {t('printInvoice')}
                  </Button>

                  {isReady && invoice.service_order_id && (
                    <Button
                      variant="contained"
                      size="small"
                      color="success"
                      startIcon={<LocalShippingOutlined />}
                      disabled={deliverBikeMutation.isPending}
                      onClick={() =>
                        deliverBikeMutation.mutate(invoice.service_order_id!)
                      }
                    >
                      {t('markDelivered')}
                    </Button>
                  )}
                </Stack>
              </Stack>
            </Paper>
          );
        })}

        <Paper
          component="form"
          noValidate
          onSubmit={invoiceForm.handleSubmit((values) => {
            createInvoiceMutation.reset();
            createInvoiceMutation.mutate(values);
          })}
          sx={{ p: 3 }}
        >
          <Stack spacing={2}>
            <Typography variant="h3">{t('createInvoice')}</Typography>

            <FormSelectField
              name="order"
              control={invoiceForm.control}
              required
              label={t('selectOrder')}
              emptyLabel={t('selectOrder')}
              options={orderOptions}
              rules={{
                validate: (value) => Number(value) >= 1 || t('selectOrder'),
              }}
            />

            <FormTextField
              name="description"
              control={invoiceForm.control}
              required
              label={t('description')}
              inputProps={{ maxLength: 200 }}
              rules={{
                validate: (value) => value.trim().length > 0 || t('error'),
              }}
            />

            <FormTextField
              name="quantity"
              control={invoiceForm.control}
              required
              type="number"
              label={t('quantity')}
              inputProps={{ min: 1 }}
              rules={{
                validate: (value) => Number(value) > 0 || t('error'),
              }}
            />

            <FormTextField
              name="price"
              control={invoiceForm.control}
              required
              type="number"
              label={t('unitPrice')}
              inputProps={{ min: 0 }}
              rules={{
                validate: (value) =>
                  (value !== '' && Number(value) >= 0) || t('error'),
              }}
            />

            <FormTextField
              name="discount"
              control={invoiceForm.control}
              required
              type="number"
              label={t('discount')}
              inputProps={{ min: 0 }}
              rules={{
                validate: (value) => Number(value || 0) >= 0 || t('error'),
              }}
            />

            {createInvoiceMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(createInvoiceMutation.error, t('error'))}
              </Alert>
            )}
            {createInvoiceMutation.isSuccess && (
              <Alert
                severity="success"
                onClose={() => createInvoiceMutation.reset()}
              >
                {t('saved')} ({t('readyForDelivery')})
              </Alert>
            )}

            <SubmitButton
              loading={createInvoiceMutation.isPending}
              label={t('createInvoice')}
            />
          </Stack>
        </Paper>

        <Paper
          component="form"
          noValidate
          onSubmit={paymentForm.handleSubmit((values) => {
            recordPaymentMutation.reset();
            recordPaymentMutation.mutate(values);
          })}
          sx={{ p: 3 }}
        >
          <Stack spacing={2}>
            <Typography variant="h3">{t('payment')}</Typography>

            <FormSelectField
              name="invoice"
              control={paymentForm.control}
              required
              label={t('selectInvoice')}
              emptyLabel={t('selectInvoice')}
              options={unpaidInvoiceOptions}
              rules={{
                validate: (value) => Number(value) >= 1 || t('selectInvoice'),
              }}
            />

            <FormTextField
              name="amount"
              control={paymentForm.control}
              required
              type="number"
              label={t('amount')}
              inputProps={{ min: 1 }}
              rules={{
                validate: (value) => Number(value) > 0 || t('error'),
              }}
            />

            <FormSelectField
              name="method"
              control={paymentForm.control}
              label={t('method')}
              options={paymentOptions}
            />

            {recordPaymentMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(recordPaymentMutation.error, t('error'))}
              </Alert>
            )}
            {recordPaymentMutation.isSuccess && (
              <Alert
                severity="success"
                onClose={() => recordPaymentMutation.reset()}
              >
                {t('saved')}
              </Alert>
            )}

            <SubmitButton
              loading={recordPaymentMutation.isPending}
              label={t('payment')}
            />
          </Stack>
        </Paper>
      </Stack>

      <Dialog
        open={Boolean(printInvoice)}
        onClose={() => setPrintInvoice(null)}
        maxWidth="sm"
        fullWidth
      >
        {printInvoice && (
          <>
            <DialogTitle>{gu.billTitle}</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={1.75}>
                <Box>
                  <Typography variant="h3">{gu.billTitle}</Typography>
                  <Typography variant="body2" color="text.secondary">
                    {gu.invoiceId}: {printInvoice.invoice_number}
                    {printInvoice.created_at
                      ? ` · ${gu.date}: ${new Date(printInvoice.created_at).toLocaleDateString('gu-IN')}`
                      : ''}
                  </Typography>
                </Box>

                <Divider />

                <Stack spacing={0.5}>
                  <Typography>
                    <strong>{gu.name}:</strong> {printInvoice.customer_name || '—'}
                  </Typography>
                  <Typography>
                    <strong>{gu.mobile}:</strong> {printInvoice.customer_mobile || '—'}
                  </Typography>
                  <Typography>
                    <strong>{gu.registration}:</strong>{' '}
                    {printInvoice.registration_number || '—'}{' '}
                    {printInvoice.vehicle_brand || ''} {printInvoice.vehicle_model || ''}
                  </Typography>
                  <Typography>
                    <strong>{gu.status}:</strong>{' '}
                    {printInvoice.order_status === 'DELIVERED'
                      ? gu.delivered
                      : printInvoice.order_status === 'READY'
                        ? gu.readyForDelivery
                        : printInvoice.order_status || gu.ready}
                  </Typography>
                </Stack>

                {printInvoice.items.length > 0 && (
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: '#f5f7f8' }}>
                        <TableCell>{gu.description}</TableCell>
                        <TableCell align="right">{gu.quantity}</TableCell>
                        <TableCell align="right">{gu.unitPrice}</TableCell>
                        <TableCell align="right">{gu.total}</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {printInvoice.items.map((item) => (
                        <TableRow key={item.invoice_item_id}>
                          <TableCell>{item.description}</TableCell>
                          <TableCell align="right">{item.quantity}</TableCell>
                          <TableCell align="right">₹{item.unit_price}</TableCell>
                          <TableCell align="right">₹{item.line_total}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}

                <Divider />

                <Stack spacing={0.5} alignItems="flex-end">
                  <Typography>
                    {gu.subtotal}: ₹{printInvoice.subtotal}
                  </Typography>
                  <Typography>
                    {gu.discount}: ₹{printInvoice.discount}
                  </Typography>
                  <Typography variant="h3">
                    {gu.total}: ₹{printInvoice.total}
                  </Typography>
                  <Typography>
                    {gu.paid}: ₹{printInvoice.paid} · {gu.balance}: ₹{printInvoice.balance}
                  </Typography>
                </Stack>

                <Typography align="center" color="text.secondary" pt={1}>
                  {gu.thankYou}
                </Typography>
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setPrintInvoice(null)}>{t('close')}</Button>
              <Button
                variant="contained"
                startIcon={<Print />}
                onClick={() => window.print()}
              >
                {gu.printInvoice}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Page>
  );
}
