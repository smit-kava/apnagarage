import { createTheme, type PaletteMode } from '@mui/material/styles';

export function createAppTheme(mode: PaletteMode) {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? '#3b82f6' : '#2563eb',
        dark: isDark ? '#2563eb' : '#1d4ed8',
      },
      secondary: {
        main: isDark ? '#f5b963' : '#e5ad52',
      },
      success: {
        main: isDark ? '#22c55e' : '#16a34a',
      },
      warning: {
        main: isDark ? '#f59e0b' : '#d97706',
      },
      background: {
        default: isDark ? '#0d131f' : '#f2f5f7',
        paper: isDark ? '#151e2e' : '#ffffff',
      },
      text: {
        primary: isDark ? '#f8fafc' : '#1e293b',
        secondary: isDark ? '#94a3b8' : '#64748b',
      },
      divider: isDark ? '#243146' : '#e2e8f0',
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily:
        '"Inter", "Noto Sans Gujarati", "Noto Sans Devanagari", Arial, sans-serif',
      h1: {
        fontSize: '2.15rem',
        fontWeight: 800,
        letterSpacing: '-0.035em',
        lineHeight: 1.15,
      },
      h2: {
        fontSize: '1.65rem',
        fontWeight: 750,
        letterSpacing: '-0.03em',
      },
      h3: {
        fontSize: '1.2rem',
        fontWeight: 700,
        letterSpacing: '-0.02em',
      },
      button: { textTransform: 'none', fontWeight: 700 },
    },
    components: {
      MuiButton: {
        styleOverrides: {
          root: { minHeight: 44, borderRadius: 8, paddingInline: 18 },
          containedPrimary: {
            boxShadow: isDark
              ? '0 4px 18px rgba(59, 130, 246, 0.35)'
              : '0 4px 14px rgba(37, 99, 235, 0.25)',
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: 'none', borderRadius: 8 },
        },
      },
      MuiTextField: {
        defaultProps: { fullWidth: true, size: 'medium' },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 8,
            backgroundColor: theme.palette.background.paper,
          }),
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 8 },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: { borderRadius: 8 },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: ({ theme }) => ({
            borderRadius: 8,
            border: `1px solid ${theme.palette.divider}`,
            boxShadow: isDark
              ? '0 6px 20px rgba(0, 0, 0, 0.3)'
              : '0 3px 12px rgba(15, 23, 42, 0.04)',
          }),
        },
      },
    },
  });
}

export const theme = createAppTheme('light');
