import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { resources, type Language, type TranslationKey } from './resources';

type LanguageContextValue = { language: Language; setLanguage: (language: Language) => void; t: (key: TranslationKey) => string };
const LanguageContext = createContext<LanguageContextValue | null>(null);
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('apna_language');
    return saved && saved in resources ? saved as Language : 'en';
  });
  useEffect(() => {
    localStorage.setItem('apna_language', language);
    document.documentElement.lang = language;
  }, [language]);
  return <LanguageContext.Provider value={{ language, setLanguage, t: key => resources[language][key] }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('LanguageProvider is required');
  return context;
}
