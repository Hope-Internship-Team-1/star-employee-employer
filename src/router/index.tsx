import { createBrowserRouter, Navigate } from 'react-router-dom';
import EmployerShell from '../components/EmployerShell';
import { RequireEmployer, RouteErrorPage } from '../components/RouteGuards';
import LoginPage from '../pages/Login';
import NotFoundPage from '../pages/NotFound';
import PlaceholderPage from '../pages/Placeholder';
import CompanyPage from '../pages/Company';
import PositionEditorPage from '../pages/PositionEditor';
import PositionsPage from '../pages/Positions';
import ResumesPage from '../pages/Resumes';
import WorkbenchPage from '../pages/Workbench';

const router = createBrowserRouter([
  {
    path: '/',
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <Navigate to="/workbench" replace /> },
      { path: 'login', element: <LoginPage /> },
      {
        element: <RequireEmployer />,
        children: [
          {
            element: <EmployerShell />,
            children: [
              { path: 'workbench', element: <WorkbenchPage /> },
              { path: 'positions', element: <PositionsPage /> },
              { path: 'positions/new', element: <PositionEditorPage /> },
              { path: 'positions/:id/edit', element: <PositionEditorPage /> },
              { path: 'candidates', element: <ResumesPage /> },
              { path: 'candidates/:id', element: <ResumesPage /> },
              { path: 'interviews', element: <PlaceholderPage section="interviews" /> },
              { path: 'company', element: <CompanyPage /> },
              { path: 'settings', element: <PlaceholderPage section="settings" /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export default router;
