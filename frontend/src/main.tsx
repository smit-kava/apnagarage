import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CssBaseline, ThemeProvider } from '@mui/material';
import { theme } from './app/theme/theme';
import { LanguageProvider } from './i18n/LanguageProvider';
import { AuthProvider } from './app/providers/AuthProvider';
import { AppRoutes } from './app/routes/AppRoutes';
import './style.css';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 15000 } } });
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}><CssBaseline />
      <QueryClientProvider client={queryClient}><LanguageProvider><AuthProvider>
        <BrowserRouter><AppRoutes /></BrowserRouter>
      </AuthProvider></LanguageProvider></QueryClientProvider>
    </ThemeProvider>
  </React.StrictMode>
);
