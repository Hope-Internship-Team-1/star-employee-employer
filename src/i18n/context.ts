import { createContext, useContext } from 'react';
import { dictionaries, type Locale } from './messages';

export interface LocaleState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

export const LocaleContext = createContext<LocaleState>({
  locale: 'en',
  setLocale: () => undefined,
});

export function useLocale(): LocaleState {
  return useContext(LocaleContext);
}

export function useMessages() {
  return dictionaries[useContext(LocaleContext).locale];
}
