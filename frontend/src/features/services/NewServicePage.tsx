import { Alert, Paper, Stack } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import {
  FormMobileField,
  FormSelectField,
  FormTextField,
} from '../../components/common/FormFields';
import { Page, SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { getApiErrorMessage } from '../../services/api';
import { customerApi, serviceOrderApi } from '../../services/garageApi';
import {
  CustomerModel,
  VEHICLE_TYPE_OPTIONS,
  VehicleModel,
  type VehicleType,
} from '../../types';

type NewServiceFormValues = {
  name: string;
  mobile: string;
  registration: string;
  type: VehicleType;
  brand: string;
  model: string;
  complaint: string;
};

type BookingPrefillState = Partial<NewServiceFormValues> & {
  bookingId?: number;
};

const EMPTY_VALUES: NewServiceFormValues = {
  name: '',
  mobile: '',
  registration: '',
  type: 'BIKE',
  brand: '',
  model: '',
  complaint: '',
};

export default function NewServicePage() {
  const { t } = useLanguage();
  const location = useLocation();
  const prefill = (location.state as BookingPrefillState | null) ?? null;

  const { control, handleSubmit, reset } = useForm<NewServiceFormValues>({
    defaultValues: {
      ...EMPTY_VALUES,
      name: prefill?.name || '',
      mobile: prefill?.mobile || '',
      registration: prefill?.registration || '',
      type: prefill?.type || 'BIKE',
      complaint: prefill?.complaint || '',
    },
    mode: 'onBlur',
  });

  const createOrderMutation = useMutation({
    mutationFn: async (values: NewServiceFormValues) => {
      const mobile = values.mobile.trim();
      const registration = VehicleModel.normalizeRegistration(values.registration);
      const matches = await customerApi.search(mobile);
      const existingCustomer = matches.find((c) => c.mobile === mobile);

      const savedCustomer =
        existingCustomer ??
        (await customerApi.save(
          CustomerModel.buildPayload({
            fullName: values.name,
            mobile,
          })
        ));

      const existingVehicle =
        existingCustomer?.findVehicleByRegistration(registration);

      const savedVehicle = existingVehicle
        ? { vehicle_id: existingVehicle.vehicleId }
        : await customerApi.createVehicle({
            customerId: savedCustomer.customer_id,
            registrationNumber: registration,
            vehicleType: values.type,
            brand: values.brand.trim(),
            model: values.model.trim(),
          });

      return serviceOrderApi.create({
        customerId: savedCustomer.customer_id,
        vehicleId: savedVehicle.vehicle_id,
        complaint: values.complaint.trim(),
        bookingId: prefill?.bookingId ?? null,
      });
    },
    onSuccess: () => {
      reset(EMPTY_VALUES);
    },
  });

  const vehicleTypeOptions = VEHICLE_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  return (
    <Page title="startTitle">
      <Paper
        component="form"
        noValidate
        onSubmit={handleSubmit((values) => {
          createOrderMutation.reset();
          createOrderMutation.mutate(values);
        })}
        sx={{ p: { xs: 2, sm: 3 } }}
      >
        <Stack spacing={2}>
          <FormTextField
            name="name"
            control={control}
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
            control={control}
            label={t('mobile')}
          />

          <FormTextField
            name="registration"
            control={control}
            required
            uppercase
            label={t('registration')}
            inputProps={{ maxLength: 20 }}
            rules={{
              validate: (value) =>
                value.trim().length >= 4 || t('registrationTooLong'),
            }}
          />

          <FormSelectField
            name="type"
            control={control}
            label={t('vehicleType')}
            options={vehicleTypeOptions}
          />

          <FormTextField
            name="brand"
            control={control}
            label={t('brand')}
            inputProps={{ maxLength: 80 }}
          />

          <FormTextField
            name="model"
            control={control}
            label={t('model')}
            inputProps={{ maxLength: 100 }}
          />

          <FormTextField
            name="complaint"
            control={control}
            multiline
            minRows={2}
            label={t('complaint')}
            inputProps={{ maxLength: 2000 }}
          />

          {createOrderMutation.isSuccess && (
            <Alert severity="success" onClose={() => createOrderMutation.reset()}>
              {t('orderCreated')}
            </Alert>
          )}

          {createOrderMutation.isError && (
            <Alert severity="error">
              {getApiErrorMessage(createOrderMutation.error, t('error'))}
            </Alert>
          )}

          <SubmitButton
            loading={createOrderMutation.isPending}
            label={t('createOrder')}
          />
        </Stack>
      </Paper>
    </Page>
  );
}
