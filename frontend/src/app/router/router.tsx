import { createBrowserRouter } from 'react-router';

import { ROUTES } from '@/config/routes';
import { MainLayout } from '@/layouts/MainLayout';
import { CalendarPage } from '@/pages/CalendarPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ResultsPage } from '@/pages/ResultsPage';
import { DataPage } from '@/pages/DataPage';

export const router = createBrowserRouter([
  {
    path: ROUTES.home,
    element: <MainLayout />,
    children: [
      { index: true, element: <HomePage /> },
      { path: ROUTES.data, element: <DataPage /> },
      { path: 'calendar', element: <CalendarPage /> },
      { path: ROUTES.results, element: <ResultsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
