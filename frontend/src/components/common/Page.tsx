import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
  type ButtonProps,
} from '@mui/material';
import type { ReactNode } from 'react';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { TranslationKey } from '../../i18n/resources';

export function Page({
  title,
  children,
}: {
  title: TranslationKey;
  children: ReactNode;
}) {
  const { t } = useLanguage();
  return (
    <Stack spacing={3}>
      <Typography variant="h2">{t(title)}</Typography>
      <Box sx={{ maxWidth: 900 }}>{children}</Box>
    </Stack>
  );
}

export function Feedback({
  loading,
  error,
  empty,
}: {
  loading?: boolean;
  error?: boolean;
  empty?: boolean;
}) {
  const { t } = useLanguage();
  if (loading) return <CircularProgress size={28} aria-label={t('loading')} />;
  if (error) return <Alert severity="error">{t('error')}</Alert>;
  if (empty) return <Alert severity="info">{t('empty')}</Alert>;
  return null;
}

export function SubmitButton({
  loading = false,
  label,
  disabled,
  ...props
}: Omit<ButtonProps, 'type'> & {
  loading?: boolean;
  label: string;
}) {
  return (
    <Button
      type="submit"
      variant="contained"
      disabled={loading || disabled}
      startIcon={
        loading ? <CircularProgress size={18} color="inherit" /> : undefined
      }
      {...props}
    >
      {label}
    </Button>
  );
}
