import { createBrowserRouter } from 'react-router';

import { ROUTES } from '@/config/routes';
import { MainLayout } from '@/layouts/MainLayout';
import { CalendarPage } from '@/pages/CalendarPage';
import { DataPage } from '@/pages/DataPage';
import { HomePage } from '@/pages/HomePage';
import { LoginPage } from '@/pages/LoginPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { ResearchPage } from '@/pages/ResearchPage';
import { ResearchStatusPage } from '@/pages/ResearchStatusPage';
import { ResultsPage } from '@/pages/ResultsPage';

import { AuthGate } from './AuthGate';

export const router = createBrowserRouter([
  {
    element: <AuthGate mode="guest" />,
    children: [
      { path: ROUTES.login, element: <LoginPage /> },
      { path: ROUTES.register, element: <RegisterPage /> },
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
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);
