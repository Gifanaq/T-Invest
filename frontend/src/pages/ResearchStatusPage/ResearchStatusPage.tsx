import { useParams } from 'react-router';

import { RunSummaryPreview } from '@/components/common/RunSummaryPreview';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { isBackendRunId } from '@/utils';

export function ResearchStatusPage() {
  const { id } = useParams();
  if (!isBackendRunId(id)) return <NotFoundPage />;
  return <RunSummaryPreview id={id} openOnCompletion />;
}
