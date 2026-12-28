import { createTheme } from '@mui/material/styles';
export const theme = createTheme({
  palette: {
    mode: 'light', primary: { main: '#304f60', dark: '#223b49' }, secondary: { main: '#e5ad52' },
    background: { default: '#f2f5f7', paper: '#ffffff' }, text: { primary: '#22323c', secondary: '#61727e' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily: '"Inter", "Noto Sans Gujarati", "Noto Sans Devanagari", Arial, sans-serif',
    h1: { fontSize: '2.65rem', fontWeight: 750, letterSpacing: '-0.045em', lineHeight: 1.12 },
    h2: { fontSize: '1.85rem', fontWeight: 750, letterSpacing: '-0.035em' },
    h3: { fontSize: '1.35rem', fontWeight: 700, letterSpacing: '-0.02em' },
    button: { textTransform: 'none', fontWeight: 700 },
  },
  components: {
    MuiButton: { styleOverrides: { root: { minHeight: 42, borderRadius: 10, paddingInline: 18 } } },
    MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } },
    MuiTextField: { defaultProps: { fullWidth: true, size: 'medium' } },
    MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 10, backgroundColor: '#fff' } } },
    MuiCard: { styleOverrides: { root: { border: '1px solid #dce5e1', boxShadow: '0 3px 12px rgba(26,54,44,.035)' } } },
  },
});
