import { RouterProvider } from 'react-router';

import { router } from '@/app/router';
import { AppProviders } from '@/components/common/providers';

export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
