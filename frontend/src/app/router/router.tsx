import { createBrowserRouter } from 'react-router';

import { ROUTES } from '@/config/routes';
import { MainLayout } from '@/layouts/MainLayout';
import { CalendarPage } from '@/pages/CalendarPage';
import { HomePage } from '@/pages/HomePage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ResearchPage } from '@/pages/ResearchPage';
import { ResearchStatusPage } from '@/pages/ResearchStatusPage';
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
      { path: ROUTES.research, element: <ResearchPage /> },
      { path: ROUTES.researchStatus, element: <ResearchStatusPage /> },
      { path: ROUTES.results, element: <ResultsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
