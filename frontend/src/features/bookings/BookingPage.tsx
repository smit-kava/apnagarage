import { useEffect, useState, type ReactNode } from 'react';
import {
  CallOutlined,
  CheckCircle,
  DirectionsBike,
  ElectricMoped,
  LocationOnOutlined,
  SmsOutlined,
  TwoWheeler,
  VerifiedUserOutlined,
  WhatsApp,
} from '@mui/icons-material';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Fade,
  Grow,
  keyframes,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { useSearchParams } from 'react-router-dom';
import { BikeImagePicker } from '../../components/common/BikeImagePicker';
import {
  FormBikePlateField,
  FormMobileField,
  FormSelectField,
  FormTextField,
} from '../../components/common/FormFields';
import { SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { getApiErrorMessage } from '../../services/api';
import { bookingApi } from '../../services/garageApi';
import {
  BookingModel,
  VALIDATION_RULES,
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

const pulseBike = keyframes`
  0% { transform: scale(0.95); opacity: 0.85; }
  50% { transform: scale(1.06); opacity: 1; }
  100% { transform: scale(0.95); opacity: 0.85; }
`;

const slideUpFade = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
`;

const COMMON_PROBLEMS = [
  'ફુલ સર્વિસ / Full service',
  'ઓઇલ ચેન્જ / Oil change',
  'બ્રેક સમસ્યા / Brake issue',
  'સ્ટાર્ટિંગ સમસ્યા / Starting problem',
  'બેટરી-સેલ્ફ / Battery & self',
  'ચેઇન-અવાજ / Chain & noise',
  'ક્લચ-ગિયર / Clutch & gear',
  'પંચર-ટાયર / Tyre & puncture',
  'લાઇટ-હોર્ન / Light & horn',
  'વોશિંગ / Bike wash',
] as const;

export default function BookingPage() {
  const { t, language } = useLanguage();
  const [searchParams] = useSearchParams();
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
  const [openingSplash, setOpeningSplash] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => setOpeningSplash(false), 750);
    return () => window.clearTimeout(timer);
  }, []);

  const rawType = searchParams.get('type');
  const initialVehicleType: VehicleType =
    rawType === 'BIKE' || rawType === 'SCOOTER' || rawType === 'OTHER'
      ? rawType
      : 'BIKE';

  const bookingForm = useForm<BookingFormValues>({
    defaultValues: {
      ...DEFAULT_VALUES,
      customerName: searchParams.get('name')?.trim() ?? '',
      customerMobile: (searchParams.get('mobile') ?? '')
        .replace(/\D/g, '')
        .slice(-10),
      vehicleRegistration: searchParams.get('plate')?.trim() ?? '',
      vehicleType: initialVehicleType,
    },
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

  const activeStep = confirmedBookingId !== null ? 3 : pendingBooking ? 2 : 1;
  const shopName = publicGarageQuery.data?.garage_name?.trim() || t('defaultShopName');
  const shopPhone = publicGarageQuery.data?.phone?.trim() || '';
  const shopAddress = publicGarageQuery.data?.address?.trim() || '';

  if (openingSplash || publicGarageQuery.isLoading || serviceTypesQuery.isLoading) {
    return (
      <Box sx={{ maxWidth: 920, mx: 'auto' }}>
        <Fade in timeout={250}>
          <Paper
            elevation={0}
            sx={{
              minHeight: 360,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              p: 4,
              borderRadius: 1,
              border: 1,
              borderColor: 'divider',
              background:
                'linear-gradient(135deg, rgba(11,31,58,0.96) 0%, rgba(21,62,117,0.94) 60%, rgba(29,78,216,0.92) 100%)',
              color: '#fff',
            }}
          >
            <Stack spacing={2.5} alignItems="center" textAlign="center">
              <Box
                sx={{
                  position: 'relative',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <CircularProgress
                  size={84}
                  thickness={3}
                  sx={{ color: '#93c5fd' }}
                />
                <Avatar
                  sx={{
                    position: 'absolute',
                    width: 60,
                    height: 60,
                    bgcolor: 'rgba(255,255,255,0.14)',
                    animation: `${pulseBike} 1.4s ease-in-out infinite`,
                  }}
                >
                  <TwoWheeler sx={{ fontSize: 34, color: '#fff' }} />
                </Avatar>
              </Box>
              <Stack spacing={0.5}>
                <Typography variant="h3" fontWeight={800} color="#fff">
                  {shopName}
                </Typography>
                <Typography variant="body2" sx={{ color: '#dbeafe' }}>
                  {t('loading')}
                </Typography>
              </Stack>
            </Stack>
          </Paper>
        </Fade>
      </Box>
    );
  }

  const bookingHeroAndStepper = (
    <Stack spacing={2}>
      <Paper
        elevation={0}
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          borderRadius: 1,
          color: '#fff',
          background:
            'linear-gradient(135deg, #0b1f3a 0%, #153e75 55%, #1d4ed8 100%)',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2.5}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={2} alignItems="center">
            <Avatar
              sx={{
                width: { xs: 52, sm: 62 },
                height: { xs: 52, sm: 62 },
                bgcolor: 'rgba(255,255,255,0.16)',
                border: '1px solid rgba(255,255,255,0.28)',
              }}
            >
              <TwoWheeler sx={{ fontSize: { xs: 30, sm: 36 }, color: '#fff' }} />
            </Avatar>
            <Stack spacing={0.5}>
              <Chip
                size="small"
                icon={<VerifiedUserOutlined sx={{ color: '#93c5fd !important' }} />}
                label={t('bookingTitle')}
                sx={{
                  alignSelf: 'flex-start',
                  bgcolor: 'rgba(255,255,255,0.14)',
                  color: '#e0f2fe',
                  fontWeight: 600,
                }}
              />
              <Typography
                variant="h2"
                sx={{ fontSize: { xs: 22, sm: 28 }, fontWeight: 800, color: '#fff' }}
              >
                {shopName}
              </Typography>
              {shopAddress && (
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <LocationOnOutlined sx={{ fontSize: 16, color: '#bfdbfe' }} />
                  <Typography variant="body2" sx={{ color: '#dbeafe' }}>
                    {shopAddress}
                  </Typography>
                </Stack>
              )}
            </Stack>
          </Stack>

          {shopPhone && (
            <Button
              component="a"
              href={`tel:${shopPhone.replace(/\s+/g, '')}`}
              variant="contained"
              startIcon={<CallOutlined />}
              sx={{
                bgcolor: 'rgba(255,255,255,0.18)',
                color: '#fff',
                backdropFilter: 'blur(6px)',
                border: '1px solid rgba(255,255,255,0.28)',
                '&:hover': { bgcolor: 'rgba(255,255,255,0.28)' },
                flexShrink: 0,
              }}
            >
              {shopPhone}
            </Button>
          )}
        </Stack>
      </Paper>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 1.25,
        }}
      >
        {[
          { step: 1, label: t('bookingTitle'), icon: <TwoWheeler fontSize="small" /> },
          { step: 2, label: t('otpLabel'), icon: <SmsOutlined fontSize="small" /> },
          { step: 3, label: t('verified'), icon: <CheckCircle fontSize="small" /> },
        ].map((item) => {
          const isDone = activeStep > item.step;
          const isCurrent = activeStep === item.step;
          return (
            <Paper
              key={item.step}
              elevation={0}
              sx={{
                p: { xs: 1.25, sm: 1.5 },
                borderRadius: 1,
                border: 1,
                borderColor: isCurrent
                  ? 'primary.main'
                  : isDone
                    ? 'success.main'
                    : 'divider',
                bgcolor: isCurrent
                  ? 'action.selected'
                  : isDone
                    ? 'action.hover'
                    : 'background.paper',
              }}
            >
              <Stack
                direction="row"
                spacing={1}
                alignItems="center"
                justifyContent="center"
              >
                <Box
                  sx={{
                    color: isDone
                      ? 'success.main'
                      : isCurrent
                        ? 'primary.main'
                        : 'text.secondary',
                    display: 'flex',
                  }}
                >
                  {item.icon}
                </Box>
                <Typography
                  variant="body2"
                  fontWeight={isCurrent || isDone ? 700 : 500}
                  color={isCurrent || isDone ? 'text.primary' : 'text.secondary'}
                  noWrap
                >
                  {item.step}. {item.label}
                </Typography>
              </Stack>
            </Paper>
          );
        })}
      </Box>
    </Stack>
  );

  if (confirmedBookingId !== null) {
    const rawShopPhone = shopPhone.replace(/\D/g, '');
    const whatsappTarget =
      rawShopPhone.length === 10
        ? `91${rawShopPhone}`
        : rawShopPhone.length > 10
          ? rawShopPhone
          : '';
    const waLines = [
      `${shopName} - Service Booking (OTP Verified)`,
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
      <Box sx={{ maxWidth: 920, mx: 'auto' }}>
        <Grow in timeout={350}>
          <Stack spacing={2.5}>
            {bookingHeroAndStepper}
            <Paper
              sx={{
                p: { xs: 2.5, sm: 4 },
              borderRadius: 1,
              border: 1,
              borderColor: 'divider',
            }}
          >
            <Stack spacing={2.5} alignItems="center" textAlign="center">
              <Avatar
                sx={{
                  width: 68,
                  height: 68,
                  bgcolor: 'success.main',
                  color: '#fff',
                }}
              >
                <CheckCircle sx={{ fontSize: 40 }} />
              </Avatar>
              <Alert severity="success" sx={{ width: '100%', textAlign: 'left' }}>
                {t('otpVerifiedSuccess')}
              </Alert>

              {confirmedDetails && (
                <Paper
                  variant="outlined"
                  sx={{ p: 2, width: '100%', textAlign: 'left', borderRadius: 1 }}
                >
                  <Stack spacing={0.75}>
                    <Typography fontWeight={700}>{confirmedDetails.name}</Typography>
                    <Typography variant="body2" color="text.secondary">
                      {t('mobile')}: {confirmedDetails.mobile}
                    </Typography>
                    {confirmedDetails.plate && (
                      <Typography variant="body2" color="text.secondary">
                        {t('registration')}: {confirmedDetails.plate}
                      </Typography>
                    )}
                    {confirmedDetails.complaint && (
                      <Typography variant="body2" color="text.secondary">
                        {t('complaint')}: {confirmedDetails.complaint}
                      </Typography>
                    )}
                  </Stack>
                </Paper>
              )}

              <Stack
                direction={{ xs: 'column', sm: 'row' }}
                spacing={1.5}
                sx={{ width: '100%' }}
              >
                <Button
                  size="large"
                  fullWidth
                  variant="contained"
                  color="success"
                  component="a"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  startIcon={<WhatsApp />}
                  sx={{ py: 1.4, fontWeight: 700 }}
                >
                  {t('sendWhatsapp')}
                </Button>
                <Button
                  size="large"
                  fullWidth
                  variant="outlined"
                  onClick={handleBookAnother}
                  sx={{ py: 1.4 }}
                >
                  {t('bookAnother')}
                </Button>
              </Stack>
            </Stack>
          </Paper>
          </Stack>
        </Grow>
      </Box>
    );
  }

  if (pendingBooking) {
    return (
      <Box sx={{ maxWidth: 920, mx: 'auto' }}>
        <Fade in timeout={350}>
          <Stack spacing={2.5}>
            {bookingHeroAndStepper}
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
            sx={{
              p: { xs: 2.5, sm: 3.5 },
              borderRadius: 1,
              border: 1,
              borderColor: 'divider',
            }}
          >
            <Stack spacing={2.5}>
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
                      const digitsOnly = event.target.value
                        .replace(/\D/g, '')
                        .slice(0, 6);
                      field.onChange(digitsOnly);
                    }}
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                    inputProps={{
                      inputMode: 'numeric',
                      maxLength: 6,
                      style: {
                        textAlign: 'center',
                        letterSpacing: '0.45em',
                        fontSize: '1.35rem',
                        fontWeight: 700,
                      },
                    }}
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
                  {cooldown > 0
                    ? `${t('resendWait')} ${cooldown}s`
                    : t('resendOtp')}
                </Button>
              </Stack>
            </Stack>
          </Paper>
          </Stack>
        </Fade>
      </Box>
    );
  }

  const serviceOptions = (serviceTypesQuery.data ?? []).map((service) => ({
    value: String(service.id),
    label: language === 'gu' ? service.name_gu : service.name_en,
  }));

  const vehicleCards: Array<{
    value: VehicleType;
    label: string;
    icon: ReactNode;
  }> = [
    { value: 'BIKE', label: t('bike'), icon: <TwoWheeler fontSize="large" /> },
    { value: 'SCOOTER', label: t('scooter'), icon: <ElectricMoped fontSize="large" /> },
    { value: 'OTHER', label: t('other'), icon: <DirectionsBike fontSize="large" /> },
  ];

  return (
    <Box sx={{ maxWidth: 920, mx: 'auto' }}>
      <Box sx={{ animation: `${slideUpFade} 420ms ease-out` }}>
        <Stack spacing={2.5}>
          {bookingHeroAndStepper}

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
          sx={{
            p: { xs: 2.5, sm: 3.5 },
            borderRadius: 1,
            border: 1,
            borderColor: 'divider',
          }}
        >
          <Stack spacing={3}>
            <Alert severity="info">{t('bookingInfo')}</Alert>

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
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
            </Box>

            <FormBikePlateField
              name="vehicleRegistration"
              control={bookingForm.control}
              label={t('registration')}
              rules={{
                validate: (value) =>
                  value.trim().length <= 20 || t('registrationTooLong'),
              }}
            />

            <Stack spacing={1}>
              <Typography variant="subtitle2" fontWeight={700}>
                {t('vehicleType')}
              </Typography>
              <Controller
                name="vehicleType"
                control={bookingForm.control}
                render={({ field }) => (
                  <Box
                    sx={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                      gap: 1.5,
                    }}
                  >
                    {vehicleCards.map((card) => {
                      const selected = field.value === card.value;
                      return (
                        <Paper
                          key={card.value}
                          elevation={0}
                          onClick={() => field.onChange(card.value)}
                          sx={{
                            p: { xs: 1.5, sm: 2 },
                            borderRadius: 1,
                            border: 2,
                            borderColor: selected ? 'primary.main' : 'divider',
                            bgcolor: selected ? 'action.selected' : 'background.default',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.15s ease',
                            '&:hover': { borderColor: 'primary.light' },
                          }}
                        >
                          <Stack spacing={0.75} alignItems="center">
                            <Box
                              sx={{
                                color: selected ? 'primary.main' : 'text.secondary',
                                display: 'flex',
                              }}
                            >
                              {card.icon}
                            </Box>
                            <Typography
                              variant="body2"
                              fontWeight={selected ? 700 : 600}
                              color={selected ? 'primary.main' : 'text.primary'}
                            >
                              {card.label}
                            </Typography>
                          </Stack>
                        </Paper>
                      );
                    })}
                  </Box>
                )}
              />
            </Stack>

            <Divider />

            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, minmax(0, 1fr))' },
                gap: 2,
              }}
            >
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
            </Box>

            <Stack spacing={1.25}>
              <Typography variant="subtitle2" fontWeight={700}>
                {t('complaintHelperTitle')}
              </Typography>
              <Stack direction="row" gap={1} flexWrap="wrap">
                {COMMON_PROBLEMS.map((problem) => {
                  const currentComplaint = bookingForm.watch('complaint') ?? '';
                  const parts = currentComplaint
                    .split(',')
                    .map((item) => item.trim())
                    .filter(Boolean);
                  const isSelected = parts.includes(problem);

                  return (
                    <Chip
                      key={problem}
                      label={problem}
                      clickable
                      color={isSelected ? 'primary' : 'default'}
                      variant={isSelected ? 'filled' : 'outlined'}
                      onClick={() => {
                        const nextParts = isSelected
                          ? parts.filter((item) => item !== problem)
                          : [...parts, problem];
                        bookingForm.setValue(
                          'complaint',
                          nextParts.join(', '),
                          { shouldValidate: true, shouldDirty: true }
                        );
                      }}
                    />
                  );
                })}
              </Stack>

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
            </Stack>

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
        </Stack>
      </Box>
    </Box>
  );
}
