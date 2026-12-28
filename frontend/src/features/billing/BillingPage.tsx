import { useEffect, useState } from 'react';
import {
  AddCircleOutline,
  DeleteOutline,
  EditOutlined,
  LocalShippingOutlined,
  Print,
  SettingsSuggestOutlined,
  StorefrontOutlined,
} from '@mui/icons-material';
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
  IconButton,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useFieldArray, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { FormSelectField, FormTextField } from '../../components/common/FormFields';
import { Feedback, Page, SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { resources } from '../../i18n/resources';
import { useWorkshopText } from '../../i18n/workshop';
import { getApiErrorMessage } from '../../services/api';
import { billingApi, garageApi, serviceOrderApi } from '../../services/garageApi';
import {
  InvoiceModel,
  PAYMENT_METHOD_OPTIONS,
  type PaymentMethod,
} from '../../types';

type InvoiceItemRow = {
  description: string;
  quantity: string;
  price: string;
};

type CreateInvoiceForm = {
  order: string;
  items: InvoiceItemRow[];
  discount: string;
};

type EditInvoiceForm = {
  items: InvoiceItemRow[];
  discount: string;
};

type RecordPaymentForm = {
  invoice: string;
  amount: string;
  method: PaymentMethod;
};

type ShopFormState = {
  name: string;
  phone: string;
  address: string;
};

const INVOICE_DEFAULTS: CreateInvoiceForm = {
  order: '',
  items: [{ description: '', quantity: '1', price: '' }],
  discount: '0',
};

const PAYMENT_DEFAULTS: RecordPaymentForm = {
  invoice: '',
  amount: '',
  method: 'CASH',
};

type BillingTab = 'all' | 'create' | 'payment';

export default function BillingPage() {
  const { t, language } = useLanguage();
  const w = useWorkshopText();
  const billText = resources[language];
  const billLocale =
    language === 'gu' ? 'gu-IN' : language === 'hi' ? 'hi-IN' : 'en-IN';
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const preselectedOrderId = searchParams.get('orderId') || '';
  const tabParam = searchParams.get('tab');

  const tab: BillingTab =
    preselectedOrderId || tabParam === 'create'
      ? 'create'
      : tabParam === 'payment'
        ? 'payment'
        : 'all';

  const [printInvoice, setPrintInvoice] = useState<InvoiceModel | null>(null);
  const [editingInvoice, setEditingInvoice] = useState<InvoiceModel | null>(null);
  const [shop, setShop] = useState<ShopFormState>({
    name: billText.defaultShopName,
    phone: '',
    address: '',
  });

  const garageQuery = useQuery({
    queryKey: ['garage-profile', language],
    queryFn: () => garageApi.getProfile(language),
  });

  const invoicesQuery = useQuery({
    queryKey: ['invoices'],
    queryFn: billingApi.listInvoices,
  });

  const ordersQuery = useQuery({
    queryKey: ['orders'],
    queryFn: serviceOrderApi.list,
  });

  useEffect(() => {
    if (!garageQuery.data) return;
    setShop({
      name:
        garageQuery.data.translated_name ||
        garageQuery.data.garage_name ||
        billText.defaultShopName,
      phone: garageQuery.data.phone || '',
      address:
        garageQuery.data.translated_address ??
        garageQuery.data.address ??
        '',
    });
  }, [garageQuery.data, billText.defaultShopName]);

  const invoiceForm = useForm<CreateInvoiceForm>({
    defaultValues: {
      ...INVOICE_DEFAULTS,
      order: preselectedOrderId,
    },
    mode: 'onBlur',
  });

  const { fields, append, remove } = useFieldArray({
    control: invoiceForm.control,
    name: 'items',
  });

  const editInvoiceForm = useForm<EditInvoiceForm>({
    defaultValues: {
      items: [{ description: '', quantity: '1', price: '' }],
      discount: '0',
    },
    mode: 'onBlur',
  });

  const editItemsFieldArray = useFieldArray({
    control: editInvoiceForm.control,
    name: 'items',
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

  useEffect(() => {
    if (!editingInvoice) return;
    editInvoiceForm.reset({
      items:
        editingInvoice.items.length > 0
          ? editingInvoice.items.map((item) => ({
              description: item.description,
              quantity: String(item.quantity),
              price: String(item.unit_price),
            }))
          : [{ description: '', quantity: '1', price: '0' }],
      discount: String(editingInvoice.discount || '0'),
    });
  }, [editingInvoice, editInvoiceForm]);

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

  const watchedItems = invoiceForm.watch('items');
  const watchedDiscount = Number(invoiceForm.watch('discount') || 0);
  const liveSubtotal = (watchedItems ?? []).reduce((sum, item) => {
    const qty = Number(item?.quantity || 0);
    const price = Number(item?.price || 0);
    if (!Number.isFinite(qty) || !Number.isFinite(price)) return sum;
    return sum + qty * price;
  }, 0);
  const liveTotal = Math.max(
    0,
    liveSubtotal - (Number.isFinite(watchedDiscount) ? watchedDiscount : 0)
  );

  const watchedEditItems = editInvoiceForm.watch('items');
  const watchedEditDiscount = Number(editInvoiceForm.watch('discount') || 0);
  const editSubtotal = (watchedEditItems ?? []).reduce((sum, item) => {
    const qty = Number(item?.quantity || 0);
    const price = Number(item?.price || 0);
    if (!Number.isFinite(qty) || !Number.isFinite(price)) return sum;
    return sum + qty * price;
  }, 0);
  const editTotal = Math.max(
    0,
    editSubtotal - (Number.isFinite(watchedEditDiscount) ? watchedEditDiscount : 0)
  );

  const createInvoiceMutation = useMutation({
    mutationFn: (values: CreateInvoiceForm) =>
      billingApi.createInvoice({
        serviceOrderId: Number(values.order),
        discount: Number(values.discount || 0),
        items: values.items.map((item) => ({
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.price),
        })),
      }),
    onSuccess: async () => {
      invoiceForm.reset(INVOICE_DEFAULTS);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['invoices'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const updateInvoiceMutation = useMutation({
    mutationFn: (values: EditInvoiceForm) =>
      billingApi.updateInvoice(editingInvoice!.invoice_id, {
        discount: Number(values.discount || 0),
        items: values.items.map((item) => ({
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.price),
        })),
      }),
    onSuccess: async () => {
      setEditingInvoice(null);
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

  const saveShopMutation = useMutation({
    mutationFn: () =>
      garageApi.updateProfile({
        garageName: shop.name.trim() || billText.defaultShopName,
        phone: shop.phone.trim(),
        address: shop.address.trim(),
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['garage-profile'] });
    },
  });

  const activeShopName = shop.name || billText.defaultShopName;
  const activeShopAddress = shop.address;

  const orderOptions = (ordersQuery.data ?? []).map((order) => ({
    value: String(order.service_order_id),
    label: `${order.full_name} (${order.registration_number})`,
  }));

  const unpaidInvoiceOptions = (invoicesQuery.data ?? [])
    .filter((invoice) => !invoice.isFullyPaid)
    .map((invoice) => ({
      value: String(invoice.invoice_id),
      label: `${invoice.customer_name || t('customer')} (${invoice.registration_number || ''}) · ${t('balance')}: ₹${invoice.balance}`,
    }));

  const paymentOptions = PAYMENT_METHOD_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  const pageTitle =
    tab === 'create'
      ? 'createInvoice'
      : tab === 'payment'
        ? 'payment'
        : 'allBills';

  return (
    <Page title={pageTitle}>
      <Stack spacing={2.5}>
        {tab === 'create' && (
          <>
            <Paper sx={{ p: 2.5, border: 1, borderColor: 'divider' }}>
          <Stack spacing={2}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <StorefrontOutlined color="primary" fontSize="small" />
              <Typography variant="h3">{t('shopDetails')}</Typography>
            </Stack>

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label={t('shopName')}
                value={shop.name}
                onChange={(e) =>
                  setShop((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <TextField
                label={t('shopPhone')}
                value={shop.phone}
                onChange={(e) =>
                  setShop((prev) => ({ ...prev, phone: e.target.value }))
                }
              />
            </Stack>

            <TextField
              label={t('shopAddress')}
              value={shop.address}
              onChange={(e) =>
                setShop((prev) => ({ ...prev, address: e.target.value }))
              }
            />

            {saveShopMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(saveShopMutation.error, t('error'))}
              </Alert>
            )}

            {saveShopMutation.isSuccess && (
              <Alert
                severity="success"
                onClose={() => saveShopMutation.reset()}
              >
                {t('saved')}
              </Alert>
            )}

            <Button
              variant="contained"
              disabled={saveShopMutation.isPending}
              onClick={() => {
                saveShopMutation.reset();
                saveShopMutation.mutate();
              }}
              sx={{ alignSelf: 'flex-start' }}
            >
              {t('save')}
            </Button>
          </Stack>
        </Paper>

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

            <Stack spacing={1.5}>
              {fields.map((field, index) => {
                const qty = Number(watchedItems?.[index]?.quantity || 0);
                const price = Number(watchedItems?.[index]?.price || 0);
                const rowTotal =
                  Number.isFinite(qty) && Number.isFinite(price)
                    ? (qty * price).toFixed(2)
                    : '0.00';

                return (
                  <Stack
                    key={field.id}
                    direction={{ xs: 'column', sm: 'row' }}
                    spacing={1.5}
                    alignItems={{ sm: 'flex-start' }}
                  >
                    <Box sx={{ flex: 2 }}>
                      <FormTextField
                        name={`items.${index}.description`}
                        control={invoiceForm.control}
                        required
                        label={t('description')}
                        inputProps={{ maxLength: 200 }}
                        rules={{
                          validate: (value) =>
                            value.trim().length > 0 || t('error'),
                        }}
                      />
                    </Box>

                    <Box sx={{ flex: 0.75 }}>
                      <FormTextField
                        name={`items.${index}.quantity`}
                        control={invoiceForm.control}
                        required
                        type="number"
                        label={t('quantity')}
                        inputProps={{ step: 'any', min: 0.01 }}
                        rules={{
                          validate: (value) => Number(value) > 0 || t('error'),
                        }}
                      />
                    </Box>

                    <Box sx={{ flex: 1 }}>
                      <FormTextField
                        name={`items.${index}.price`}
                        control={invoiceForm.control}
                        required
                        type="number"
                        label={t('unitPrice')}
                        inputProps={{ step: 'any', min: 0 }}
                        rules={{
                          validate: (value) =>
                            (value !== '' && Number(value) >= 0) || t('error'),
                        }}
                      />
                    </Box>

                    <Stack
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{ minWidth: 110, pt: { sm: 1 } }}
                    >
                      <Typography fontWeight={700}>₹{rowTotal}</Typography>
                      <IconButton
                        color="error"
                        aria-label={w('remove')}
                        disabled={fields.length === 1}
                        onClick={() => remove(index)}
                      >
                        <DeleteOutline />
                      </IconButton>
                    </Stack>
                  </Stack>
                );
              })}

              <Button
                type="button"
                variant="outlined"
                startIcon={<AddCircleOutline />}
                onClick={() => append({ description: '', quantity: '1', price: '' })}
                sx={{ alignSelf: 'flex-start' }}
              >
                {t('addItem')}
              </Button>
            </Stack>

            <FormTextField
              name="discount"
              control={invoiceForm.control}
              required
              type="number"
              label={t('discount')}
              inputProps={{ step: 'any', min: 0 }}
              rules={{
                validate: (value) => Number(value || 0) >= 0 || t('error'),
              }}
            />

            <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2 }}>
              <Typography fontWeight={700}>
                {t('subtotal')}: ₹{liveSubtotal.toFixed(2)} · {t('total')}: ₹
                {liveTotal.toFixed(2)}
              </Typography>
            </Box>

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
              label={t('finishBill')}
            />
          </Stack>
        </Paper>
          </>
        )}

        {tab === 'payment' && (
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
              inputProps={{ step: 'any', min: 1 }}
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
        )}

        {tab === 'all' && (
          <>
            <Feedback
              loading={invoicesQuery.isLoading}
              error={invoicesQuery.isError}
              empty={invoicesQuery.isSuccess && invoicesQuery.data.length === 0}
            />

        {invoicesQuery.data && invoicesQuery.data.length > 0 && (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: '1fr',
                md: 'repeat(2, minmax(0, 1fr))',
              },
              gap: 2,
            }}
          >
            {invoicesQuery.data.map((invoice) => {
              const isDelivered = invoice.order_status === 'DELIVERED';
              const isReady = invoice.isReadyForDelivery;

              return (
                <Paper
                  key={invoice.invoice_id}
                  sx={{
                    p: 2.5,
                    border: 1,
                    borderColor: 'divider',
                    borderRadius: 2.5,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: 1.5,
                  }}
                >
                  <Stack spacing={1}>
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      gap={1}
                      flexWrap="wrap"
                    >
                      <Typography fontWeight={700}>
                        {invoice.customer_name || t('customer')}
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
                      {t('total')}: ₹{invoice.total} · {t('paid')}: ₹
                      {invoice.paid} · {t('balance')}: ₹{invoice.balance}
                    </Typography>
                  </Stack>

                  <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<Print />}
                      onClick={() => setPrintInvoice(invoice)}
                    >
                      {t('printInvoice')}
                    </Button>

                    <Button
                      variant="outlined"
                      size="small"
                      startIcon={<EditOutlined />}
                      onClick={() => {
                        updateInvoiceMutation.reset();
                        setEditingInvoice(invoice);
                      }}
                    >
                      {w('edit')}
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
                </Paper>
              );
            })}
          </Box>
        )}
          </>
        )}
      </Stack>

      <Dialog
        open={Boolean(editingInvoice)}
        onClose={() => setEditingInvoice(null)}
        maxWidth="md"
        fullWidth
      >
        {editingInvoice && (
          <Box
            component="form"
            noValidate
            onSubmit={editInvoiceForm.handleSubmit((values) => {
              updateInvoiceMutation.reset();
              updateInvoiceMutation.mutate(values);
            })}
          >
            <DialogTitle>
              {t('editBill')} · {editingInvoice.customer_name || t('customer')}
            </DialogTitle>
            <DialogContent dividers>
              <Stack spacing={2} pt={0.5}>
                {editItemsFieldArray.fields.map((field, index) => {
                  const qty = Number(watchedEditItems?.[index]?.quantity || 0);
                  const price = Number(watchedEditItems?.[index]?.price || 0);
                  const rowTotal =
                    Number.isFinite(qty) && Number.isFinite(price)
                      ? (qty * price).toFixed(2)
                      : '0.00';

                  return (
                    <Stack
                      key={field.id}
                      direction={{ xs: 'column', sm: 'row' }}
                      spacing={1.5}
                      alignItems={{ sm: 'flex-start' }}
                    >
                      <Box sx={{ flex: 2 }}>
                        <FormTextField
                          name={`items.${index}.description`}
                          control={editInvoiceForm.control}
                          required
                          label={t('description')}
                          inputProps={{ maxLength: 200 }}
                          rules={{
                            validate: (value) =>
                              value.trim().length > 0 || t('error'),
                          }}
                        />
                      </Box>
                      <Box sx={{ flex: 0.75 }}>
                        <FormTextField
                          name={`items.${index}.quantity`}
                          control={editInvoiceForm.control}
                          required
                          type="number"
                          label={t('quantity')}
                          inputProps={{ step: 'any', min: 0.01 }}
                          rules={{
                            validate: (value) =>
                              Number(value) > 0 || t('error'),
                          }}
                        />
                      </Box>
                      <Box sx={{ flex: 1 }}>
                        <FormTextField
                          name={`items.${index}.price`}
                          control={editInvoiceForm.control}
                          required
                          type="number"
                          label={t('unitPrice')}
                          inputProps={{ step: 'any', min: 0 }}
                          rules={{
                            validate: (value) =>
                              (value !== '' && Number(value) >= 0) || t('error'),
                          }}
                        />
                      </Box>
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                        sx={{ minWidth: 110, pt: { sm: 1 } }}
                      >
                        <Typography fontWeight={700}>₹{rowTotal}</Typography>
                        <IconButton
                          color="error"
                          aria-label={w('remove')}
                          disabled={editItemsFieldArray.fields.length === 1}
                          onClick={() => editItemsFieldArray.remove(index)}
                        >
                          <DeleteOutline />
                        </IconButton>
                      </Stack>
                    </Stack>
                  );
                })}

                <Button
                  type="button"
                  variant="outlined"
                  startIcon={<AddCircleOutline />}
                  onClick={() =>
                    editItemsFieldArray.append({
                      description: '',
                      quantity: '1',
                      price: '',
                    })
                  }
                  sx={{ alignSelf: 'flex-start' }}
                >
                  {t('addItem')}
                </Button>

                <FormTextField
                  name="discount"
                  control={editInvoiceForm.control}
                  required
                  type="number"
                  label={t('discount')}
                  inputProps={{ step: 'any', min: 0 }}
                  rules={{
                    validate: (value) =>
                      Number(value || 0) >= 0 || t('error'),
                  }}
                />

                <Box sx={{ p: 1.5, bgcolor: 'action.hover', borderRadius: 2 }}>
                  <Typography fontWeight={700}>
                    {t('subtotal')}: ₹{editSubtotal.toFixed(2)} · {t('total')}:
                    ₹{editTotal.toFixed(2)}
                  </Typography>
                </Box>

                {updateInvoiceMutation.isError && (
                  <Alert severity="error">
                    {getApiErrorMessage(updateInvoiceMutation.error, t('error'))}
                  </Alert>
                )}
              </Stack>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setEditingInvoice(null)}>
                {w('cancel')}
              </Button>
              <SubmitButton
                loading={updateInvoiceMutation.isPending}
                label={t('save')}
              />
            </DialogActions>
          </Box>
        )}
      </Dialog>

      <Dialog
        open={Boolean(printInvoice)}
        onClose={() => setPrintInvoice(null)}
        maxWidth="sm"
        fullWidth
      >
        {printInvoice && (
          <>
            <DialogTitle>{activeShopName}</DialogTitle>
            <DialogContent dividers>
              <Stack spacing={1.75}>
                <Stack direction="row" alignItems="center" spacing={1.5}>
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      bgcolor: '#efad45',
                      color: '#202e35',
                      borderRadius: 2,
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <SettingsSuggestOutlined />
                  </Box>
                  <Box>
                    <Typography variant="h3">{activeShopName}</Typography>
                    {shop.phone && (
                      <Typography variant="body2" color="text.secondary">
                        {billText.mobile}: {shop.phone}
                      </Typography>
                    )}
                    {activeShopAddress && (
                      <Typography variant="body2" color="text.secondary">
                        {activeShopAddress}
                      </Typography>
                    )}
                  </Box>
                </Stack>

                <Divider />

                <Stack spacing={0.5}>
                  {printInvoice.created_at && (
                    <Typography variant="body2" color="text.secondary">
                      <strong>{billText.date}:</strong>{' '}
                      {new Date(printInvoice.created_at).toLocaleDateString(billLocale)}
                    </Typography>
                  )}
                  <Typography>
                    <strong>{billText.name}:</strong> {printInvoice.customer_name || '—'}
                  </Typography>
                  <Typography>
                    <strong>{billText.mobile}:</strong> {printInvoice.customer_mobile || '—'}
                  </Typography>
                  <Typography>
                    <strong>{billText.registration}:</strong>{' '}
                    {printInvoice.registration_number || '—'}{' '}
                    {printInvoice.vehicle_brand || ''} {printInvoice.vehicle_model || ''}
                  </Typography>
                  <Typography>
                    <strong>{billText.status}:</strong>{' '}
                    {printInvoice.order_status === 'DELIVERED'
                      ? billText.delivered
                      : printInvoice.order_status === 'READY'
                        ? billText.readyForDelivery
                        : printInvoice.order_status || billText.ready}
                  </Typography>
                </Stack>

                {printInvoice.items.length > 0 && (
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell>{billText.description}</TableCell>
                        <TableCell align="right">{billText.quantity}</TableCell>
                        <TableCell align="right">{billText.unitPrice}</TableCell>
                        <TableCell align="right">{billText.total}</TableCell>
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
                    {billText.subtotal}: ₹{printInvoice.subtotal}
                  </Typography>
                  <Typography>
                    {billText.discount}: ₹{printInvoice.discount}
                  </Typography>
                  <Typography variant="h3">
                    {billText.total}: ₹{printInvoice.total}
                  </Typography>
                  <Typography>
                    {billText.paid}: ₹{printInvoice.paid} · {billText.balance}: ₹{printInvoice.balance}
                  </Typography>
                </Stack>

                <Typography align="center" color="text.secondary" pt={1}>
                  {billText.thankYou}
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
                {billText.printInvoice}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Page>
  );
}
