import { useState } from 'react';
import { ContentCopy, OpenInNew, Print, QrCode2, WhatsApp } from '@mui/icons-material';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageProvider';
import { bookingApi } from '../../services/garageApi';
import {
  buildPublicBookingUrl,
  buildWhatsappBookingInviteUrl,
} from '../../utils/whatsapp';

export function BookingQrCard() {
  const { t } = useLanguage();
  const [copied, setCopied] = useState(false);

  const publicGarageQuery = useQuery({
    queryKey: ['public-garage'],
    queryFn: bookingApi.getPublicGarage,
  });

  const bookingUrl = buildPublicBookingUrl();
  const whatsappInviteUrl = buildWhatsappBookingInviteUrl({
    bookingUrl,
    shopName: publicGarageQuery.data?.garage_name,
  });
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(
    bookingUrl
  )}`;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(bookingUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Paper sx={{ p: 2.5, border: 1, borderColor: 'divider', borderRadius: 2.5 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2.5}
        alignItems={{ xs: 'center', sm: 'flex-start' }}
      >
        <Box
          sx={{
            p: 1.5,
            bgcolor: '#fff',
            border: 1,
            borderColor: 'divider',
            borderRadius: 2,
            flexShrink: 0,
            textAlign: 'center',
          }}
        >
          <Box
            component="img"
            src={qrImageUrl}
            alt={t('qrTitle')}
            sx={{ width: 176, height: 176, display: 'block' }}
          />
        </Box>

        <Stack spacing={1.25} sx={{ flex: 1 }}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <QrCode2 color="primary" />
            <Typography variant="h3">{t('qrTitle')}</Typography>
          </Stack>

          <Typography color="text.secondary">{t('qrDesc')}</Typography>

          <Typography
            variant="body2"
            sx={{
              p: 1,
              bgcolor: 'action.hover',
              borderRadius: 1.5,
              wordBreak: 'break-all',
              fontFamily: 'monospace',
            }}
          >
            {bookingUrl}
          </Typography>

          {copied && <Alert severity="success">{t('linkCopied')}</Alert>}

          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Button
              variant="contained"
              component={Link}
              to="/book"
              startIcon={<OpenInNew />}
            >
              {t('publicBooking')}
            </Button>
            <Button
              variant="contained"
              color="success"
              component="a"
              href={whatsappInviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              startIcon={<WhatsApp />}
            >
              {t('shareWhatsappLink')}
            </Button>
            <Button
              variant="outlined"
              onClick={handleCopy}
              startIcon={<ContentCopy />}
            >
              {t('copyLink')}
            </Button>
            <Button
              variant="outlined"
              onClick={() => window.print()}
              startIcon={<Print />}
            >
              {t('printQr')}
            </Button>
          </Stack>
        </Stack>
      </Stack>
    </Paper>
  );
}
