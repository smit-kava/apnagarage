import { PrecisionManufacturingOutlined } from '@mui/icons-material';
import { Alert, Box, Paper, Stack, Typography } from '@mui/material';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';
import blueprint from '../../assets/workshop-blueprint.svg';
import {
  FormPasswordField,
  FormTextField,
} from '../../components/common/FormFields';
import { SubmitButton } from '../../components/common/Page';
import { useLanguage } from '../../i18n/LanguageProvider';
import { useWorkshopText } from '../../i18n/workshop';
import { getApiErrorMessage } from '../../services/api';

type LoginFormValues = {
  garageId: string;
  identifier: string;
  password: string;
};

const DEFAULT_VALUES: LoginFormValues = {
  garageId: '1',
  identifier: '',
  password: '',
};

export default function LoginPage() {
  const w = useWorkshopText();
  const { t } = useLanguage();
  const { login } = useAuth();
  const navigate = useNavigate();

  const { control, handleSubmit } = useForm<LoginFormValues>({
    defaultValues: DEFAULT_VALUES,
    mode: 'onBlur',
  });

  const loginMutation = useMutation({
    mutationFn: ({ garageId, identifier, password }: LoginFormValues) =>
      login(Number(garageId), identifier.trim(), password),
    onSuccess: () => {
      navigate('/');
    },
  });

  return (
    <Box
      sx={{
        maxWidth: 1220,
        mx: 'auto',
        p: { xs: 2, md: 4 },
        minHeight: { md: 'calc(100vh - 83px)' },
        display: 'grid',
        alignItems: 'center',
      }}
    >
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: '1fr',
            md: 'minmax(0,1.1fr) minmax(380px,.9fr)',
          },
          borderRadius: 4,
          overflow: 'hidden',
          border: '1px solid #d8e1e6',
          boxShadow: '0 16px 48px rgba(34,50,60,.08)',
          bgcolor: '#fff',
        }}
      >
        <Box
          sx={{
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            justifyContent: 'space-between',
            background: 'linear-gradient(145deg,#202e37,#304d5c)',
            color: '#fff',
            p: { md: 4, lg: 5 },
            minHeight: 520,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <Box>
            <Box
              sx={{
                width: 42,
                height: 42,
                bgcolor: '#efad45',
                color: '#26343c',
                borderRadius: 2,
                display: 'grid',
                placeItems: 'center',
                mb: 3,
              }}
            >
              <PrecisionManufacturingOutlined />
            </Box>
            <Typography
              fontSize={11}
              fontWeight={800}
              letterSpacing=".18em"
              color="#efbd70"
            >
              {w('admin').toUpperCase()}
            </Typography>
            <Typography
              variant="h1"
              sx={{ mt: 1, maxWidth: 420, fontSize: { md: '2.4rem', lg: '3rem' } }}
            >
              {t('heroTitle')}
            </Typography>
            <Typography sx={{ mt: 1.5, color: '#c5d3dc', maxWidth: 400 }}>
              {w('welcome')}
            </Typography>
          </Box>
          <Box
            component="img"
            src={blueprint}
            alt=""
            sx={{ width: '100%', maxHeight: 310, objectFit: 'contain', my: 1 }}
          />
          <Typography fontSize={11} letterSpacing=".12em" color="#afc1cc">
            APNA GARAGE · {w('overview').toUpperCase()}
          </Typography>
        </Box>

        <Paper
          component="form"
          noValidate
          onSubmit={handleSubmit((values) => {
            loginMutation.reset();
            loginMutation.mutate(values);
          })}
          sx={{ p: { xs: 2.5, md: 4 }, border: '1px solid #dce5e1' }}
        >
          <Stack spacing={2.25}>
            <Typography
              fontSize={11}
              fontWeight={800}
              letterSpacing={2}
              color="primary.main"
            >
              APNA GARAGE
            </Typography>
            <Typography variant="h2">{w('adminLogin')}</Typography>

            <FormTextField
              name="identifier"
              control={control}
              required
              label={`${w('username')} / ${w('mobile')}`}
              autoComplete="username"
              rules={{
                validate: (value) =>
                  value.trim().length >= 3 || t('loginError'),
              }}
            />

            <FormPasswordField
              name="password"
              control={control}
              required
              label={w('password')}
              autoComplete="current-password"
              rules={{
                required: t('loginError'),
              }}
            />

            <FormTextField
              name="garageId"
              control={control}
              required
              type="number"
              label={w('garage')}
              inputProps={{ min: 1 }}
              rules={{
                validate: (value) => {
                  const id = Number(value);
                  return (Number.isInteger(id) && id > 0) || t('error');
                },
              }}
            />

            {loginMutation.isError && (
              <Alert severity="error">
                {getApiErrorMessage(loginMutation.error, t('loginError'))}
              </Alert>
            )}

            <SubmitButton
              loading={loginMutation.isPending}
              label={w('login')}
            />
          </Stack>
        </Paper>
      </Box>
    </Box>
  );
}
