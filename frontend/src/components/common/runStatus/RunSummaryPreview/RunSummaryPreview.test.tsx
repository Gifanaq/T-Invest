import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';

import { getRunSummary } from '@/services/api';

import { makeRun } from '../../../../../tests/apiFixtures';
import { RunSummaryPreview } from './RunSummaryPreview';

vi.mock('@/services/api', () => ({ getRunSummary: vi.fn() }));

it('displays the actual status and progress for a server run', async () => {
  const run = makeRun({ status: 'running', progress: 10 });
  vi.mocked(getRunSummary).mockResolvedValue(run);
  render(
    <MemoryRouter>
      <RunSummaryPreview id={run.id} />
    </MemoryRouter>,
  );
  expect(await screen.findByText('Выполняется')).toBeInTheDocument();
  expect(screen.getByText('10%')).toBeInTheDocument();
});
