import { generatePath, Navigate } from 'react-router';

import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/config/routes';

import { useRunReport } from '../hooks/useRunReport';
import { Report } from './Report';
import s from './Report.module.css';

export function ReportLoader({ id }: { id: string }) {
  const { result, error, showStatus, retry } = useRunReport(id);
  if (showStatus) return <Navigate replace to={generatePath(ROUTES.researchStatus, { id })} />;
  if (error) {
    return (
      <div className={s.page}>
        <p role="alert">{error}</p>
        <Button onClick={retry}>Повторить загрузку</Button>
      </div>
    );
  }
  return result ? <Report result={result} /> : <p role="status">Загрузка отчёта...</p>;
}
