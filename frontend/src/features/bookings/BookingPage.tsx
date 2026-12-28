import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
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
import { bookingApi } from '../../services/garageApi';
import {
  BookingModel,
  VALIDATION_RULES,
  VEHICLE_TYPE_OPTIONS,
  type CreateBookingPayload,
  type VehicleType,
} from '../../types';

type BookingFormValues = {
  customerName: string;
  customerMobile: string;
  vehicleRegistration: string;
  vehicleType: VehicleType;
  serviceTypeId: string;
  preferredDate: string;
  complaint: string;
};

type OtpFormValues = {
  otp: string;
};

type PendingBooking = {
  bookingId: number;
  mobile: string;
};

const DEFAULT_VALUES: BookingFormValues = {
  customerName: '',
  customerMobile: '',
  vehicleRegistration: '',
  vehicleType: 'BIKE',
  serviceTypeId: '',
  preferredDate: '',
  complaint: '',
};

export default function BookingPage() {
  const { t, language } = useLanguage();
  const today = BookingModel.todayIsoDate();

  const [pendingBooking, setPendingBooking] = useState<PendingBooking | null>(null);
  const [confirmedBookingId, setConfirmedBookingId] = useState<number | null>(null);
  const [confirmedDetails, setConfirmedDetails] = useState<{
    name: string;
    mobile: string;
    plate: string;
    complaint: string;
  } | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const [bikeImage, setBikeImage] = useState<string | null>(null);

  const bookingForm = useForm<BookingFormValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
  });

  const otpForm = useForm<OtpFormValues>({
    defaultValues: { otp: '' },
    mode: 'onSubmit',
  });

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  const publicGarageQuery = useQuery({
    queryKey: ['public-garage'],
    queryFn: bookingApi.getPublicGarage,
  });

  const serviceTypesQuery = useQuery({
    queryKey: ['service-types'],
    queryFn: bookingApi.getServiceTypes,
  });

  const bookingMutation = useMutation({
    mutationFn: (payload: CreateBookingPayload) =>
      bookingApi.createPublicBooking(payload),
    onSuccess: (data) => {
      setConfirmedBookingId(null);
      setPendingBooking({
        bookingId: data.booking_id,
        mobile: data.customer_mobile,
      });
      setCooldown(VALIDATION_RULES.RESEND_COOLDOWN_SECONDS);
      otpForm.reset({ otp: '' });
      bookingForm.reset(DEFAULT_VALUES);
      setBikeImage(null);
    },
  });

  const verifyOtpMutation = useMutation({
    mutationFn: ({ bookingId, otp }: { bookingId: number; otp: string }) =>
      bookingApi.verifyOtp(bookingId, otp),
    onSuccess: (data) => {
      setPendingBooking(null);
      setConfirmedBookingId(data.booking_id);
      setCooldown(0);
      otpForm.reset({ otp: '' });
    },
  });

  const resendOtpMutation = useMutation({
    mutationFn: (bookingId: number) => bookingApi.resendOtp(bookingId),
    onSuccess: () => {
      setCooldown(VALIDATION_RULES.RESEND_COOLDOWN_SECONDS);
      verifyOtpMutation.reset();
    },
  });

  const handleBookAnother = () => {
    setConfirmedBookingId(null);
    setConfirmedDetails(null);
    setPendingBooking(null);
    setCooldown(0);
    bookingMutation.reset();
    verifyOtpMutation.reset();
    resendOtpMutation.reset();
    bookingForm.reset(DEFAULT_VALUES);
    otpForm.reset({ otp: '' });
  };

  if (confirmedBookingId !== null) {
    const rawShopPhone = (publicGarageQuery.data?.phone || '').replace(/\D/g, '');
    const whatsappTarget =
      rawShopPhone.length === 10
        ? `91${rawShopPhone}`
        : rawShopPhone.length > 10
          ? rawShopPhone
          : '';
    const waLines = [
      `${publicGarageQuery.data?.garage_name || 'Apna Garage'} - Service Booking (OTP Verified)`,
      confirmedDetails?.name ? `Name: ${confirmedDetails.name}` : '',
      confirmedDetails?.mobile ? `Mobile: ${confirmedDetails.mobile}` : '',
      confirmedDetails?.plate ? `Bike Plate: ${confirmedDetails.plate}` : '',
      confirmedDetails?.complaint ? `Problem: ${confirmedDetails.complaint}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    const whatsappUrl = `https://wa.me/${whatsappTarget}?text=${encodeURIComponent(
      waLines
    )}`;

    return (
      <Page title="bookingTitle">
        <Paper sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Stack spacing={2.25}>
            <Alert severity="success">{t('otpVerifiedSuccess')}</Alert>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button
                variant="contained"
                color="success"
                component="a"
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('sendWhatsapp')}
              </Button>
              <Button variant="outlined" onClick={handleBookAnother}>
                {t('bookAnother')}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Page>
    );
  }

  if (pendingBooking) {
    return (
      <Page title="bookingTitle">
        <Paper
          component="form"
          noValidate
          onSubmit={otpForm.handleSubmit((values) => {
            verifyOtpMutation.reset();
            resendOtpMutation.reset();
            verifyOtpMutation.mutate({
              bookingId: pendingBooking.bookingId,
              otp: values.otp.trim(),
            });
          })}
          sx={{ p: { xs: 2.5, sm: 3 } }}
        >
          <Stack spacing={2.25}>
            <Alert severity="info">
              {t('otpSentInfo')}: <strong>{pendingBooking.mobile}</strong>
            </Alert>

            <Controller
              name="otp"
              control={otpForm.control}
              rules={{
                validate: (value) =>
                  VALIDATION_RULES.OTP_REGEX.test(value.trim()) || t('otpInvalid'),
              }}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  required
                  autoFocus
                  label={t('otpLabel')}
                  type="tel"
                  autoComplete="one-time-code"
                  onChange={(event) => {
                    const digitsOnly = event.target.value.replace(/\D/g, '').slice(0, 6);
                    field.onChange(digitsOnly);
                  }}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                  inputProps={{ inputMode: 'numeric', maxLength: 6 }}
                />
              )}
            />

            {verifyOtpMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(verifyOtpMutation.error, t('otpVerifyError'))}
              </Alert>
            )}

            {resendOtpMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(resendOtpMutation.error, t('error'))}
              </Alert>
            )}

            {resendOtpMutation.isSuccess && (
              <Alert severity="success">{t('otpResent')}</Alert>
            )}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <SubmitButton
                loading={verifyOtpMutation.isPending}
                label={t('verifyOtp')}
              />

              <Button
                type="button"
                variant="outlined"
                disabled={cooldown > 0 || resendOtpMutation.isPending}
                onClick={() => resendOtpMutation.mutate(pendingBooking.bookingId)}
              >
                {cooldown > 0 ? `${t('resendWait')} ${cooldown}s` : t('resendOtp')}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      </Page>
    );
  }

  const vehicleTypeOptions = VEHICLE_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
  }));

  const serviceOptions = (serviceTypesQuery.data ?? []).map((service) => ({
    value: String(service.id),
    label: language === 'gu' ? service.name_gu : service.name_en,
  }));

  return (
    <Page title="bookingTitle">
      <Paper
        component="form"
        noValidate
        onSubmit={bookingForm.handleSubmit((values) => {
          bookingMutation.reset();
          verifyOtpMutation.reset();
          resendOtpMutation.reset();
          setConfirmedDetails({
            name: values.customerName.trim(),
            mobile: values.customerMobile.trim(),
            plate: values.vehicleRegistration.trim(),
            complaint: values.complaint.trim(),
          });
          bookingMutation.mutate(
            BookingModel.buildPayload({ ...values, bikeImage })
          );
        })}
        sx={{ p: { xs: 2.5, sm: 3 } }}
      >
        <Stack spacing={2.25}>
          <Alert severity="info">{t('bookingInfo')}</Alert>

          <FormTextField
            name="customerName"
            control={bookingForm.control}
            required
            label={t('name')}
            autoComplete="name"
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
            name="customerMobile"
            control={bookingForm.control}
            label={t('mobile')}
            autoComplete="tel"
          />

          <FormBikePlateField
            name="vehicleRegistration"
            control={bookingForm.control}
            label={t('registration')}
            rules={{
              validate: (value) =>
                value.trim().length <= 20 || t('registrationTooLong'),
            }}
          />

          <FormSelectField
            name="vehicleType"
            control={bookingForm.control}
            label={t('vehicleType')}
            options={vehicleTypeOptions}
          />

          <FormSelectField
            name="serviceTypeId"
            control={bookingForm.control}
            label={t('service')}
            disabled={serviceTypesQuery.isLoading}
            emptyLabel={t('selectService')}
            options={serviceOptions}
            helperText={
              serviceTypesQuery.isError ? t('serviceLoadError') : undefined
            }
          />

          <FormTextField
            name="preferredDate"
            control={bookingForm.control}
            type="date"
            label={t('preferredDate')}
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: today }}
          />

          <FormTextField
            name="complaint"
            control={bookingForm.control}
            multiline
            minRows={3}
            label={t('complaint')}
            inputProps={{ maxLength: 2000 }}
            rules={{
              validate: (value) =>
                value.trim().length <= 2000 || t('complaintTooLong'),
            }}
          />

          <BikeImagePicker value={bikeImage} onChange={setBikeImage} />

          {bookingMutation.isError && (
            <Alert severity="error">
              {getApiErrorMessage(bookingMutation.error, t('bookingError'))}
            </Alert>
          )}

          <SubmitButton
            loading={bookingMutation.isPending}
            label={t('submit')}
          />
        </Stack>
      </Paper>
    </Page>
  );
}
