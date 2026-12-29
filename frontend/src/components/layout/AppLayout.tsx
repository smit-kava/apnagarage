import { useState } from 'react';
import {
  AppBar,
  Avatar,
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Drawer,
  IconButton,
  MenuItem,
  Paper,
  Select,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  AddCircleOutline,
  AssignmentOutlined,
  BuildOutlined,
  ChevronRight,
  DarkModeOutlined,
  DashboardOutlined,
  EngineeringOutlined,
  EventNoteOutlined,
  LightModeOutlined,
  Logout,
  Menu,
  PaymentsOutlined,
  PeopleAltOutlined,
  PersonAddAltOutlined,
  PrecisionManufacturingOutlined,
  ReceiptLongOutlined,
  SettingsSuggestOutlined,
} from '@mui/icons-material';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/providers/AuthProvider';
import { useThemeMode } from '../../app/theme/ThemeModeProvider';
import { useLanguage } from '../../i18n/LanguageProvider';
import type { Language, TranslationKey } from '../../i18n/resources';
import { useWorkshopText, type WorkshopKey } from '../../i18n/workshop';

type Item = {
  path: string;
  label: TranslationKey | WorkshopKey;
  icon: typeof DashboardOutlined;
  workshop?: boolean;
};

const workshop: Item[] = [
  { path: '/', label: 'dashboard', icon: DashboardOutlined },
  { path: '/users', label: 'userDirectory', icon: PeopleAltOutlined, workshop: true },
  { path: '/workshop/mechanics', label: 'mechanics', icon: EngineeringOutlined, workshop: true },
  { path: '/workshop/machines', label: 'machines', icon: PrecisionManufacturingOutlined, workshop: true },
  { path: '/workshop/jobs', label: 'jobs', icon: AssignmentOutlined, workshop: true },
];

const operations: Item[] = [
  { path: '/customers', label: 'allCustomers', icon: PeopleAltOutlined },
  { path: '/customers?tab=add', label: 'addCustomer', icon: PersonAddAltOutlined },
  { path: '/work', label: 'services', icon: BuildOutlined },
  { path: '/bookings', label: 'bookings', icon: EventNoteOutlined },
  { path: '/billing', label: 'allBills', icon: ReceiptLongOutlined },
  { path: '/billing?tab=create', label: 'createInvoice', icon: AddCircleOutline },
  { path: '/billing?tab=payment', label: 'payment', icon: PaymentsOutlined },
];

const mechanicMenu: Item[] = [
  { path: '/', label: 'dashboard', icon: DashboardOutlined },
  ...operations,
];

const mobileNavItems: Item[] = [
  { path: '/', label: 'dashboard', icon: DashboardOutlined },
  { path: '/customers', label: 'customers', icon: PeopleAltOutlined },
  { path: '/bookings', label: 'bookings', icon: EventNoteOutlined },
  { path: '/billing', label: 'billing', icon: ReceiptLongOutlined },
];

export function Brand({ dark = false }: { dark?: boolean }) {
  const { t } = useLanguage();
  return (
    <Stack direction="row" alignItems="center" spacing={1.5}>
      <Box
        sx={{
          width: 42,
          height: 42,
          bgcolor: '#efad45',
          color: '#202e35',
          borderRadius: 2,
          display: 'grid',
          placeItems: 'center',
        }}
      >
        <SettingsSuggestOutlined />
      </Box>
      <Box>
        <Typography
          fontWeight={800}
          fontSize={21}
          letterSpacing="-.055em"
          lineHeight={1.15}
          sx={{ color: dark ? '#fff' : 'text.primary' }}
        >
          Apna Garage
        </Typography>
        <Typography
          fontSize={11}
          fontWeight={600}
          sx={{ color: dark ? '#a4b2bc' : 'text.secondary' }}
        >
          {t('workspace')}
        </Typography>
      </Box>
    </Stack>
  );
}

function LanguageSelect() {
  const { t, language, setLanguage } = useLanguage();
  return (
    <Select
      size="small"
      value={language}
      onChange={(e) => setLanguage(e.target.value as Language)}
      inputProps={{ 'aria-label': t('language') }}
      sx={{ borderRadius: 2, bgcolor: 'background.paper' }}
    >
      <MenuItem value="en">English</MenuItem>
      <MenuItem value="gu">ગુજરાતી</MenuItem>
      <MenuItem value="hi">हिन्दी</MenuItem>
    </Select>
  );
}

function ThemeToggleButton() {
  const { mode, toggleMode } = useThemeMode();
  const { t } = useLanguage();
  const label = mode === 'dark' ? t('lightMode') : t('darkMode');

  return (
    <Tooltip title={label}>
      <IconButton onClick={toggleMode} aria-label={label} color="inherit">
        {mode === 'dark' ? <LightModeOutlined /> : <DarkModeOutlined />}
      </IconButton>
    </Tooltip>
  );
}

export function AppLayout() {
  const { t } = useLanguage();
  const w = useWorkshopText();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isOwner = user?.role === 'OWNER';

  const label = (item: Item) =>
    item.workshop ? w(item.label as WorkshopKey) : t(item.label as TranslationKey);

  const items = [...workshop, ...operations];
  const currentFullPath = `${location.pathname}${location.search}`;
  const current =
    items.find((i) => i.path === currentFullPath) ||
    items.find((i) => i.path === location.pathname);

  const nav = (list: Item[]) =>
    list.map((item) => {
      const isActive =
        item.path === '/'
          ? location.pathname === '/'
          : currentFullPath === item.path;

      return (
        <Box
          key={item.path}
          component={Link}
          to={item.path}
          onClick={() => setOpen(false)}
          sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            px: 1.5,
            py: 1.35,
            borderRadius: 2,
            color: isActive ? '#ffd08a' : '#b9c7d0',
            bgcolor: isActive ? '#35424a' : 'transparent',
            boxShadow: isActive ? 'inset 3px 0 #efad45' : 'none',
            textDecoration: 'none',
            fontSize: 14,
            fontWeight: 600,
            '&:hover': { bgcolor: '#2b3b45', color: '#fff' },
          }}
        >
          <item.icon sx={{ fontSize: 21 }} />
          {label(item)}
        </Box>
      );
    });

  const sidebar = (
    <Box
      sx={{
        width: 268,
        height: '100%',
        bgcolor: '#202e37',
        color: '#fff',
        p: 2.5,
        display: 'flex',
        flexDirection: 'column',
        overflowY: 'auto',
      }}
    >
      <Box sx={{ px: 1, pt: 1, mb: 4 }}>
        <Brand dark />
      </Box>

      {isOwner ? (
        <>
          <Typography
            sx={{
              px: 1.5,
              mb: 1,
              fontSize: 10,
              letterSpacing: '.16em',
              fontWeight: 800,
              color: '#93a5b1',
            }}
          >
            {w('admin')}
          </Typography>
          <Stack spacing={0.5}>{nav(workshop)}</Stack>

          <Typography
            sx={{
              px: 1.5,
              mt: 3,
              mb: 1,
              fontSize: 10,
              letterSpacing: '.16em',
              fontWeight: 800,
              color: '#93a5b1',
            }}
          >
            {t('operations')}
          </Typography>
          <Stack spacing={0.5}>{nav(operations)}</Stack>
        </>
      ) : (
        <>
          <Typography
            sx={{
              px: 1.5,
              mb: 1,
              fontSize: 10,
              letterSpacing: '.16em',
              fontWeight: 800,
              color: '#93a5b1',
            }}
          >
            {t('operations')}
          </Typography>
          <Stack spacing={0.5}>{nav(mechanicMenu)}</Stack>
        </>
      )}

      <Box sx={{ mt: 'auto', pt: 3 }}>
        <Stack
          direction="row"
          alignItems="center"
          spacing={1.5}
          sx={{ borderTop: '1px solid #40515d', pt: 2 }}
        >
          <Avatar sx={{ bgcolor: '#e9b463', color: '#233039', fontWeight: 800 }}>
            {user?.fullName?.charAt(0) || 'A'}
          </Avatar>
          <Box sx={{ minWidth: 0, flex: 1 }}>
            <Typography fontWeight={700} fontSize={14} noWrap>
              {user?.fullName}
            </Typography>
            <Typography fontSize={11} color="#a4b2bc">
              {isOwner ? w('admin') : w('mechanic')}
            </Typography>
          </Box>
          <IconButton
            aria-label={t('signOut')}
            onClick={() => {
              logout();
              window.location.assign('/login');
            }}
            sx={{ color: '#c2cdd4' }}
          >
            <Logout fontSize="small" />
          </IconButton>
        </Stack>
      </Box>
    </Box>
  );

  if (!user) {
    return (
      <Box sx={{ minHeight: '100vh' }}>
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{
            px: { xs: 2, md: 5 },
            py: 2,
            bgcolor: 'background.paper',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Brand />
          <Stack direction="row" alignItems="center" spacing={1}>
            <ThemeToggleButton />
            <LanguageSelect />
          </Stack>
        </Stack>
        <Box
          component="main"
          sx={
            location.pathname === '/login'
              ? undefined
              : {
                  maxWidth: 1040,
                  mx: 'auto',
                  p: { xs: 2, sm: 3, md: 4 },
                }
          }
        >
          <Outlet />
        </Box>
      </Box>
    );
  }

  const activeMobilePath = mobileNavItems.some(
    (item) => item.path === location.pathname
  )
    ? location.pathname
    : false;

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex' }}>
      <Box
        component="aside"
        sx={{
          display: { xs: 'none', md: 'block' },
          position: 'sticky',
          top: 0,
          height: '100vh',
          flexShrink: 0,
        }}
      >
        {sidebar}
      </Box>
      <Drawer open={open} onClose={() => setOpen(false)}>
        {sidebar}
      </Drawer>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <AppBar
          position="sticky"
          elevation={0}
          sx={{
            bgcolor: 'background.paper',
            color: 'text.primary',
            borderBottom: 1,
            borderColor: 'divider',
          }}
        >
          <Toolbar sx={{ gap: 1.5, minHeight: '72px !important', px: { xs: 2, lg: 4 } }}>
            <IconButton
              sx={{ display: { md: 'none' } }}
              onClick={() => setOpen(true)}
              aria-label={t('menu')}
            >
              <Menu />
            </IconButton>
            <Typography
              sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', fontSize: 13 }}
            >
              {t('workspace')}
            </Typography>
            <ChevronRight
              sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', fontSize: 18 }}
            />
            <Typography fontWeight={700} sx={{ flex: 1 }}>
              {current ? label(current) : t('dashboard')}
            </Typography>
            <ThemeToggleButton />
            <LanguageSelect />
            <Avatar
              sx={{
                width: 34,
                height: 34,
                bgcolor: '#e8b460',
                color: '#233039',
                fontSize: 15,
                fontWeight: 800,
              }}
            >
              {user.fullName.charAt(0)}
            </Avatar>
          </Toolbar>
        </AppBar>
        <Box
          component="main"
          sx={{
            maxWidth: 1600,
            mx: 'auto',
            p: { xs: 2, sm: 3, lg: 4 },
            pb: { xs: 10, md: 4 },
          }}
        >
          <Outlet />
        </Box>
      </Box>

      <Paper
        elevation={6}
        sx={{
          display: { xs: 'block', md: 'none' },
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: (theme) => theme.zIndex.appBar,
          bgcolor: 'background.paper',
          borderTop: 1,
          borderColor: 'divider',
        }}
      >
        <BottomNavigation
          showLabels
          value={
            location.pathname === '/customers' &&
            new URLSearchParams(location.search).get('tab') === 'add'
              ? false
              : activeMobilePath
          }
          onChange={(_event, newPath: string) => {
            if (newPath) navigate(newPath);
          }}
          sx={{
            bgcolor: 'transparent',
            height: 68,
            '& .MuiBottomNavigationAction-root': {
              minWidth: 0,
              px: 0.5,
              color: 'text.secondary',
            },
            '& .Mui-selected': {
              color: 'primary.main',
            },
          }}
        >
          <BottomNavigationAction
            value={mobileNavItems[0].path}
            label={label(mobileNavItems[0])}
            icon={<DashboardOutlined />}
          />
          <BottomNavigationAction
            value={mobileNavItems[1].path}
            label={label(mobileNavItems[1])}
            icon={<PeopleAltOutlined />}
          />
          <BottomNavigationAction
            value="/customers?tab=add"
            aria-label={t('addCustomer')}
            icon={
              <Box
                sx={{
                  width: 46,
                  height: 46,
                  borderRadius: '50%',
                  bgcolor: '#4fb3e8',
                  color: '#0b1420',
                  display: 'grid',
                  placeItems: 'center',
                  boxShadow: '0 0 18px rgba(79, 179, 232, 0.45)',
                }}
              >
                <Add />
              </Box>
            }
          />
          <BottomNavigationAction
            value={mobileNavItems[2].path}
            label={label(mobileNavItems[2])}
            icon={<EventNoteOutlined />}
          />
          <BottomNavigationAction
            value={mobileNavItems[3].path}
            label={label(mobileNavItems[3])}
            icon={<ReceiptLongOutlined />}
          />
        </BottomNavigation>
      </Paper>
    </Box>
  );
}
