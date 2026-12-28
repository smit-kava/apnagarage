import { Box, Button, Card, CardActionArea, Stack, Typography } from '@mui/material';
import { AddCircleOutline, PeopleAltOutlined, BuildOutlined, ReceiptLongOutlined, EventNoteOutlined, ArrowForward } from '@mui/icons-material';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { TranslationKey } from '../../i18n/resources';
import garage from '../../assets/garage.svg';

const actions = [
  { title: 'newService', desc: 'serviceDesc', path: '/new', icon: AddCircleOutline, color: '#e0efe8' },
  { title: 'findCustomer', desc: 'findDesc', path: '/customers', icon: PeopleAltOutlined, color: '#e5edf8' },
  { title: 'services', desc: 'workDesc', path: '/work', icon: BuildOutlined, color: '#f9ecd5' },
  { title: 'bookings', desc: 'bookingDesc', path: '/bookings', icon: EventNoteOutlined, color: '#eee7f6' },
  { title: 'billing', desc: 'billingDesc', path: '/billing', icon: ReceiptLongOutlined, color: '#e0efe8' },
] satisfies { title: TranslationKey; desc: TranslationKey; path: string; icon: typeof BuildOutlined; color: string }[];
export default function DashboardPage() {
  const { t } = useLanguage();
  return <Stack spacing={4}>
    <Box><Typography variant="h2">{t('welcome')}</Typography><Typography color="text.secondary" mt={0.5}>{t('intro')}</Typography></Box>
    <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: 3, color: '#fff', background: 'linear-gradient(115deg,#123e36 0%,#205c50 70%,#327364 100%)', minHeight: 244, p: { xs: 3, md: 4 }, display: 'flex', alignItems: 'center' }}>
      <Box sx={{ position: 'absolute', inset: 0, opacity: .12, backgroundImage: 'linear-gradient(#b2d4bf 1px, transparent 1px),linear-gradient(90deg,#b2d4bf 1px,transparent 1px)', backgroundSize: '28px 28px', pointerEvents: 'none' }} />
      <Box sx={{ position: 'relative', zIndex: 1, maxWidth: 540, width: { xs: '100%', sm: '62%' } }}>
        <Typography sx={{ fontSize: 11, letterSpacing: '.16em', fontWeight: 800, color: '#f0c981', mb: 1.2 }}>{t('heroTag')}</Typography>
        <Typography variant="h1" sx={{ fontSize: { xs: '2rem', lg: '2.65rem' } }}>{t('heroTitle')}</Typography>
        <Typography sx={{ color: '#d5e5dc', mt: 1, mb: 2.5 }}>{t('heroText')}</Typography>
        <Button component={Link} to="/new" variant="contained" endIcon={<ArrowForward />} sx={{ bgcolor: '#f0c981', color: '#183c34', '&:hover': { bgcolor: '#f5d69a' } }}>{t('newService')}</Button>
      </Box>
      <Box component="img" src={garage} alt="" sx={{ display: { xs: 'none', sm: 'block' }, position: 'absolute', right: '1%', bottom: '3%', width: '38%', maxHeight: '95%' }} />
    </Box>
    <Box>
      <Typography variant="h3">{t('quickActions')}</Typography><Typography color="text.secondary" mt={0.5} mb={2.5}>{t('quickIntro')}</Typography>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'repeat(2,minmax(0,1fr))', xl: 'repeat(3,minmax(0,1fr))' }, gap: 2 }}>
        {actions.map(({ title, desc, path, icon: Icon, color }) => <Card key={path}>
          <CardActionArea component={Link} to={path} sx={{ p: 2.5, height: '100%', display: 'flex', alignItems: 'flex-start', flexDirection: 'column' }}>
            <Box sx={{ width: 46, height: 46, display: 'grid', placeItems: 'center', bgcolor: color, color: '#29574a', borderRadius: 2.5, mb: 2 }}><Icon /></Box>
            <Stack direction="row" alignItems="center" width="100%" justifyContent="space-between" gap={1}>
              <Typography fontWeight={750}>{t(title)}</Typography><ArrowForward sx={{ fontSize: 18, color: 'text.secondary' }} />
            </Stack>
            <Typography variant="body2" color="text.secondary" mt={0.5}>{t(desc)}</Typography>
          </CardActionArea>
        </Card>)}
      </Box>
    </Box>
    <Button component={Link} to="/book" sx={{ alignSelf: 'flex-start' }} endIcon={<ArrowForward />}>{t('publicBooking')}</Button>
  </Stack>;
}
