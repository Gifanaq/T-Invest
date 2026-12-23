import { createBrowserRouter } from 'react-router';

import { AuthGate } from '@/components/common/AuthGate';
import { NotFound } from '@/components/common/NotFound';
import { ROUTES } from '@/config/routes';
import { AuthLayout } from '@/layouts/AuthLayout';
import { MainLayout } from '@/layouts/MainLayout';
import { CalendarPage } from '@/pages/CalendarPage';
import { DataPage } from '@/pages/DataPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ResearchPage } from '@/pages/ResearchPage';
import { ResearchStatusPage } from '@/pages/ResearchStatusPage';
import { ResultsPage } from '@/pages/ResultsPage';

export const router = createBrowserRouter([
  {
    element: <AuthGate mode="guest" />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.login, element: <LoginPage /> },
          { path: ROUTES.register, element: <RegisterPage /> },
        ],
      },
    ],
  },
  {
    element: <AuthGate mode="protected" />,
    children: [
      {
        path: ROUTES.home,
        element: <MainLayout />,
        children: [
          { index: true, element: <HomePage /> },
          { path: ROUTES.data, element: <DataPage /> },
          { path: ROUTES.calendar, element: <CalendarPage /> },
          { path: ROUTES.research, element: <ResearchPage /> },
          { path: ROUTES.researchStatus, element: <ResearchStatusPage /> },
          { path: ROUTES.results, element: <ResultsPage /> },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
]);
