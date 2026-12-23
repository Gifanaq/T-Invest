import { useParams } from 'react-router';

import { NotFound } from '@/components/common/NotFound';
import { ReportLoader } from '@/components/common/results/Report';
import { isBackendRunId } from '@/utils/runs';

export function ResultsPage() {
  const { id } = useParams();
  return isBackendRunId(id) ? <ReportLoader key={id} id={id} /> : <NotFound />;
}
