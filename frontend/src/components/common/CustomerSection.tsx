import { useEffect, useState } from 'react';
import {
  DeleteOutline,
  EditOutlined,
  PersonAddAltOutlined,
  PhoneOutlined,
  WhatsApp,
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
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { Mechanic } from '../../features/workshop/types';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useWorkshopText } from '../../i18n/workshop';
import { getApiErrorMessage } from '../../services/api';
import { bookingApi, customerApi } from '../../services/garageApi';
import { CustomerModel } from '../../types';
import {
  buildPublicBookingUrl,
  buildWhatsappBookingInviteUrl,
} from '../../utils/whatsapp';
import { FormMobileField, FormSelectField, FormTextField } from './FormFields';
import { SubmitButton } from './Page';

type AddCustomerFormValues = {
  fullName: string;
  mobile: string;
  address: string;
  assignedMechanicId: string;
};

type EditCustomerFormValues = {
  fullName: string;
  mobile: string;
  address: string;
};

const ADD_CUSTOMER_DEFAULTS: AddCustomerFormValues = {
  fullName: '',
  mobile: '',
  address: '',
  assignedMechanicId: '',
};

export function CustomerTable({
  customers,
  showAssignedMechanic = false,
}: {
  customers: CustomerModel[];
  showAssignedMechanic?: boolean;
}) {
  const { t } = useLanguage();
  const w = useWorkshopText();
  const queryClient = useQueryClient();

  const publicGarageQuery = useQuery({
    queryKey: ['public-garage'],
    queryFn: bookingApi.getPublicGarage,
  });

  const [editingCustomer, setEditingCustomer] = useState<CustomerModel | null>(
    null
  );
  const [deletingCustomer, setDeletingCustomer] =
    useState<CustomerModel | null>(null);

  const editForm = useForm<EditCustomerFormValues>({
    defaultValues: { fullName: '', mobile: '', address: '' },
    mode: 'onBlur',
  });

  useEffect(() => {
    if (!editingCustomer) return;
    editForm.reset({
      fullName: editingCustomer.full_name,
      mobile: editingCustomer.mobile,
      address: editingCustomer.address || '',
    });
  }, [editingCustomer, editForm]);

  const updateMutation = useMutation({
    mutationFn: (values: EditCustomerFormValues) =>
      customerApi.update(
        editingCustomer!.customer_id,
        CustomerModel.buildPayload({
          fullName: values.fullName,
          mobile: values.mobile,
          address: values.address,
        })
      ),
    onSuccess: async () => {
      setEditingCustomer(null);
      await queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (customerId: number) => customerApi.delete(customerId),
    onSuccess: async () => {
      setDeletingCustomer(null);
      await queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  if (customers.length === 0) return null;

  return (
    <>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            sm: 'repeat(2, minmax(0, 1fr))',
            lg: 'repeat(3, minmax(0, 1fr))',
          },
          gap: 2,
        }}
      >
        {customers.map((customer) => (
          <Paper
            key={customer.customer_id}
            sx={{
              p: 2.25,
              border: 1,
              borderColor: 'divider',
              borderRadius: 2.5,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: 1.5,
            }}
          >
            <Stack spacing={0.75}>
              <Typography fontWeight={700} fontSize={16}>
                {customer.full_name}
              </Typography>

              <Stack direction="row" alignItems="center" spacing={0.75}>
                <PhoneOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
                <Typography variant="body2" color="text.secondary">
                  {customer.mobile}
                </Typography>
              </Stack>

              {customer.address && (
                <Typography variant="body2" color="text.secondary">
                  {customer.address}
                </Typography>
              )}

              {customer.vehicles.length > 0 && (
                <Stack spacing={1} pt={0.5}>
                  <Stack direction="row" gap={0.75} flexWrap="wrap">
                    {customer.vehicles.map((vehicle) => (
                      <Chip
                        key={vehicle.vehicleId}
                        size="small"
                        variant="outlined"
                        label={vehicle.displayTitle}
                      />
                    ))}
                  </Stack>
                  {customer.vehicles.find((v) => v.bikeImage)?.bikeImage && (
                    <Box
                      component="img"
                      src={customer.vehicles.find((v) => v.bikeImage)!.bikeImage!}
                      alt={t('bikePhoto')}
                      sx={{
                        width: '100%',
                        maxHeight: 140,
                        objectFit: 'cover',
                        borderRadius: 2,
                        border: 1,
                        borderColor: 'divider',
                      }}
                    />
                  )}
                </Stack>
              )}

              {showAssignedMechanic && customer.mechanic_name && (
                <Box pt={0.5}>
                  <Chip
                    size="small"
                    label={`${w('mechanic')}: ${customer.mechanic_name}`}
                  />
                </Box>
              )}
            </Stack>

            <Stack direction="row" spacing={1} pt={1} flexWrap="wrap" useFlexGap>
              <Button
                size="small"
                variant="outlined"
                color="success"
                component="a"
                href={buildWhatsappBookingInviteUrl({
                  bookingUrl: buildPublicBookingUrl({
                    name: customer.full_name,
                    mobile: customer.mobile,
                    plate: customer.vehicles[0]?.registrationNumber,
                    vehicleType: customer.vehicles[0]?.vehicleType,
                  }),
                  shopName: publicGarageQuery.data?.garage_name,
                  customerName: customer.full_name,
                  customerMobile: customer.mobile,
                })}
                target="_blank"
                rel="noopener noreferrer"
                startIcon={<WhatsApp />}
              >
                {t('sendBookingLink')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                startIcon={<EditOutlined />}
                onClick={() => {
                  updateMutation.reset();
                  setEditingCustomer(customer);
                }}
              >
                {w('edit')}
              </Button>
              <Button
                size="small"
                variant="outlined"
                color="error"
                startIcon={<DeleteOutline />}
                onClick={() => {
                  deleteMutation.reset();
                  setDeletingCustomer(customer);
                }}
              >
                {w('remove')}
              </Button>
            </Stack>
          </Paper>
        ))}
      </Box>

      <Dialog
        open={Boolean(editingCustomer)}
        onClose={() => setEditingCustomer(null)}
        maxWidth="xs"
        fullWidth
      >
        <Box
          component="form"
          noValidate
          onSubmit={editForm.handleSubmit((values) => {
            updateMutation.reset();
            updateMutation.mutate(values);
          })}
        >
          <DialogTitle>{t('editCustomer')}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} pt={0.5}>
              <FormTextField
                name="fullName"
                control={editForm.control}
                required
                label={t('name')}
                inputProps={{ maxLength: 150 }}
                rules={{
                  validate: (value) =>
                    value.trim().length >= 2 || t('nameRequired'),
                }}
              />
              <FormMobileField
                name="mobile"
                control={editForm.control}
                label={t('mobile')}
              />
              <FormTextField
                name="address"
                control={editForm.control}
                label={t('address')}
                inputProps={{ maxLength: 500 }}
              />
              {updateMutation.isError && (
                <Alert severity="error">
                  {getApiErrorMessage(updateMutation.error, t('error'))}
                </Alert>
              )}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setEditingCustomer(null)}>
              {w('cancel')}
            </Button>
            <SubmitButton
              loading={updateMutation.isPending}
              label={t('save')}
            />
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog
        open={Boolean(deletingCustomer)}
        onClose={() => setDeletingCustomer(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>{w('remove')}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={1.5}>
            <Typography>
              {t('deleteCustomerConfirm')} ({deletingCustomer?.full_name})
            </Typography>
            {deleteMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(deleteMutation.error, t('error'))}
              </Alert>
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeletingCustomer(null)}>
            {w('cancel')}
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleteMutation.isPending}
            onClick={() => {
              if (deletingCustomer) {
                deleteMutation.mutate(deletingCustomer.customer_id);
              }
            }}
          >
            {w('remove')}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

export function AddCustomerCard({
  isOwner,
  mechanics = [],
}: {
  isOwner: boolean;
  mechanics?: Mechanic[];
}) {
  const { t } = useLanguage();
  const queryClient = useQueryClient();

  const { control, handleSubmit, reset } = useForm<AddCustomerFormValues>({
    defaultValues: ADD_CUSTOMER_DEFAULTS,
    mode: 'onBlur',
  });

  const saveMutation = useMutation({
    mutationFn: (values: AddCustomerFormValues) =>
      customerApi.save(
        CustomerModel.buildPayload({
          fullName: values.fullName,
          mobile: values.mobile,
          address: values.address,
          ...(isOwner ? { assignedMechanicId: values.assignedMechanicId } : {}),
        })
      ),
    onSuccess: async () => {
      reset(ADD_CUSTOMER_DEFAULTS);
      await queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
  });

  const mechanicOptions = mechanics
    .filter((m) => m.is_active)
    .map((m) => ({ value: m.user_id, label: m.full_name }));

  return (
    <Paper
      component="form"
      noValidate
      onSubmit={handleSubmit((values) => {
        saveMutation.reset();
        saveMutation.mutate(values);
      })}
      sx={{ p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2.5 }}
    >
      <Stack spacing={2}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <PersonAddAltOutlined color="primary" fontSize="small" />
          <Typography variant="h3">{t('addCustomer')}</Typography>
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormTextField
            name="fullName"
            control={control}
            required
            label={t('name')}
            inputProps={{ maxLength: 150 }}
            rules={{
              validate: (value) => {
                const trimmed = value.trim();
                return (
                  (trimmed.length >= 2 && trimmed.length <= 150) ||
                  t('nameRequired')
                );
              },
            }}
          />

          <FormMobileField
            name="mobile"
            control={control}
            label={t('mobile')}
          />
        </Stack>

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <FormTextField
            name="address"
            control={control}
            label={t('address')}
            inputProps={{ maxLength: 500 }}
          />

          {isOwner && (
            <FormSelectField
              name="assignedMechanicId"
              control={control}
              label={t('assignedMechanic')}
              emptyLabel={t('unassigned')}
              options={mechanicOptions}
            />
          )}
        </Stack>

        {saveMutation.isError && (
          <Alert severity="error">
            {getApiErrorMessage(saveMutation.error, t('error'))}
          </Alert>
        )}

        {saveMutation.isSuccess && (
          <Alert severity="success" onClose={() => saveMutation.reset()}>
            {t('customerAdded')}
          </Alert>
        )}

        <SubmitButton
          loading={saveMutation.isPending}
          label={t('save')}
          sx={{ alignSelf: 'flex-start' }}
        />
      </Stack>
    </Paper>
  );
}
