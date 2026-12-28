import { useState } from 'react';
import {
  Alert,
  Autocomplete,
  MenuItem,
  Paper,
  Stack,
  TextField,
} from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useLocation } from 'react-router-dom';
import { BikeImagePicker } from '../../components/common/BikeImagePicker';
import {
  FormBikePlateField,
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
  bikeImage?: string | null;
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
  const queryClient = useQueryClient();
  const prefill = (location.state as BookingPrefillState | null) ?? null;

  const [selectedCustomer, setSelectedCustomer] =
    useState<CustomerModel | null>(null);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('');
  const [bikeImage, setBikeImage] = useState<string | null>(
    prefill?.bikeImage ?? null
  );

  const customersQuery = useQuery({
    queryKey: ['customers', 'list'],
    queryFn: customerApi.list,
  });

  const { control, handleSubmit, reset, setValue } =
    useForm<NewServiceFormValues>({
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

  const applyVehicle = (vehicle: VehicleModel) => {
    setSelectedVehicleId(String(vehicle.vehicleId));
    setValue('registration', vehicle.registrationNumber, {
      shouldValidate: true,
    });
    setValue('type', vehicle.vehicleType, { shouldValidate: true });
    setValue('brand', vehicle.brand, { shouldValidate: true });
    setValue('model', vehicle.model, { shouldValidate: true });
    setBikeImage(vehicle.bikeImage ?? null);
  };

  const handleSelectCustomer = (customer: CustomerModel | null) => {
    setSelectedCustomer(customer);
    if (!customer) {
      setSelectedVehicleId('');
      return;
    }

    setValue('name', customer.full_name, { shouldValidate: true });
    setValue('mobile', customer.mobile, { shouldValidate: true });

    if (customer.vehicles.length > 0) {
      applyVehicle(customer.vehicles[0]);
    } else {
      setSelectedVehicleId('');
      setValue('registration', '');
      setValue('brand', '');
      setValue('model', '');
    }
  };

  const createOrderMutation = useMutation({
    mutationFn: async (values: NewServiceFormValues) => {
      const mobile = values.mobile.trim();
      const registration = VehicleModel.normalizeRegistration(
        values.registration
      );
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
            bikeImage,
          });

      return serviceOrderApi.create({
        customerId: savedCustomer.customer_id,
        vehicleId: savedVehicle.vehicle_id,
        complaint: values.complaint.trim(),
        bookingId: prefill?.bookingId ?? null,
      });
    },
    onSuccess: async () => {
      setSelectedCustomer(null);
      setSelectedVehicleId('');
      setBikeImage(null);
      reset(EMPTY_VALUES);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
      ]);
    },
  });

  const vehicleTypeOptions = VEHICLE_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  const customers = customersQuery.data ?? [];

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
          <Autocomplete
            options={customers}
            loading={customersQuery.isLoading}
            value={selectedCustomer}
            onChange={(_event, value) => handleSelectCustomer(value)}
            getOptionLabel={(option) => {
              const bikeNumbers = option.vehicles
                .map((v) => v.registrationNumber)
                .join(', ');
              return bikeNumbers
                ? `${option.full_name} · ${option.mobile} (${bikeNumbers})`
                : `${option.full_name} · ${option.mobile}`;
            }}
            isOptionEqualToValue={(option, value) =>
              option.customer_id === value.customer_id
            }
            renderInput={(params) => (
              <TextField
                {...params}
                label={t('selectCustomerHint')}
                placeholder={t('searchHint')}
              />
            )}
          />

          {selectedCustomer && selectedCustomer.vehicles.length > 1 && (
            <TextField
              select
              label={t('selectVehicleHint')}
              value={selectedVehicleId}
              onChange={(event) => {
                const picked = selectedCustomer.vehicles.find(
                  (v) => String(v.vehicleId) === event.target.value
                );
                if (picked) applyVehicle(picked);
              }}
            >
              {selectedCustomer.vehicles.map((vehicle) => (
                <MenuItem
                  key={vehicle.vehicleId}
                  value={String(vehicle.vehicleId)}
                >
                  {vehicle.displayTitle}
                </MenuItem>
              ))}
            </TextField>
          )}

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

          <FormBikePlateField
            name="registration"
            control={control}
            required
            label={t('registration')}
            rules={{
              validate: (value) =>
                value.replace(/[^A-Z0-9]/gi, '').length >= 4 ||
                t('registrationTooLong'),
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

          <BikeImagePicker value={bikeImage} onChange={setBikeImage} />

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
