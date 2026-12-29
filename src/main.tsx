import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import './index.css';
import { LocaleProvider } from './i18n/LocaleProvider';
import router from './router';
import { EmployerSessionProvider } from './session/EmployerSessionProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      <EmployerSessionProvider>
        <RouterProvider router={router} />
      </EmployerSessionProvider>
    </LocaleProvider>
  </StrictMode>,
);
