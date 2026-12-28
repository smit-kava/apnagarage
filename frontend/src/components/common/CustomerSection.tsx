import { PersonAddAltOutlined } from '@mui/icons-material';
import {
  Alert,
  Chip,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import type { Mechanic } from '../../features/workshop/types';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useWorkshopText } from '../../i18n/workshop';
import { getApiErrorMessage } from '../../services/api';
import { customerApi } from '../../services/garageApi';
import { CustomerModel } from '../../types';
import { FormMobileField, FormSelectField, FormTextField } from './FormFields';
import { SubmitButton } from './Page';

type AddCustomerFormValues = {
  fullName: string;
  mobile: string;
  address: string;
  assignedMechanicId: string;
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

  if (customers.length === 0) return null;

  return (
    <Paper sx={{ overflow: 'hidden', border: '1px solid #dce3e7', borderRadius: 2.5 }}>
      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: '#f5f7f8' }}>
              <TableCell>{t('name')}</TableCell>
              <TableCell>{t('mobile')}</TableCell>
              <TableCell>{t('address')}</TableCell>
              {showAssignedMechanic && <TableCell>{t('assignedMechanic')}</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {customers.map((customer) => (
              <TableRow
                key={customer.customer_id}
                sx={{ '&:last-child td': { border: 0 } }}
              >
                <TableCell sx={{ fontWeight: 700, py: 1.75 }}>
                  {customer.full_name}
                  {customer.vehicles.map((vehicle) => (
                    <Typography
                      key={vehicle.vehicleId}
                      variant="caption"
                      display="block"
                      color="text.secondary"
                    >
                      {vehicle.displayTitle}
                    </Typography>
                  ))}
                </TableCell>
                <TableCell>{customer.mobile}</TableCell>
                <TableCell sx={{ color: 'text.secondary' }}>
                  {customer.address || '—'}
                </TableCell>
                {showAssignedMechanic && (
                  <TableCell>
                    {customer.mechanic_name ? (
                      <Chip
                        size="small"
                        label={`${w('mechanic')}: ${customer.mechanic_name}`}
                      />
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        {t('unassigned')}
                      </Typography>
                    )}
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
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
      sx={{ p: 2.5, border: '1px solid #dce3e7', borderRadius: 2.5 }}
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
