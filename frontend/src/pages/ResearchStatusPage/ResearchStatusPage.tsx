import { useParams } from 'react-router';

import { NotFound } from '@/components/common/NotFound';
import { RunSummaryPreview } from '@/components/common/runStatus/RunSummaryPreview';
import { isBackendRunId } from '@/utils/runs';

export function ResearchStatusPage() {
  const { id } = useParams();
  if (!isBackendRunId(id)) return <NotFound />;
  return <RunSummaryPreview id={id} openOnCompletion />;
}
