import { Button } from '@/components/ui/Button';
import { TextField } from '@/components/ui/TextField';
import type { PassportField } from '@/types';
import { cn, sanitizeIntegerInput } from '@/utils';

import styles from './PassportPreview.module.css';

interface PassportPreviewProps {
  fields: PassportField[];
  seed: string;
  seedError?: string;
  onSeedChange: (value: string) => void;
  formError?: string;
  disabled?: boolean;
  className?: string;
}

function keepParenthesizedParamsTogether(value: string): string {
  return value.replace(/\(([^)]+)\)/g, (_, inner: string) => `(${inner.replace(/ /g, '\u00A0')})`);
}

export function PassportPreview({
  fields,
  seed,
  seedError,
  onSeedChange,
  formError,
  disabled = false,
  className,
}: PassportPreviewProps) {
  return (
    <aside className={cn(styles.card, className)} aria-label="Паспорт запуска">
      <h2 className={styles.title}>Паспорт запуска</h2>

      <dl className={styles.list}>
        {fields.map((field) => (
          <div key={field.label} className={styles.row}>
            <dt className={styles.label}>{field.label}</dt>
            <dd key={field.value} className={styles.value}>
              {keepParenthesizedParamsTogether(field.value)}
            </dd>
          </div>
        ))}
      </dl>

      <div className={styles.divider} aria-hidden="true" />

      <TextField
        label="Seed"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={10}
        hint="0–2 147 483 647"
        value={seed}
        onChange={(event) => onSeedChange(sanitizeIntegerInput(event.target.value))}
        error={seedError}
        disabled={disabled}
      />

      {formError && (
        <p role="alert" className={styles.formError}>
          {formError}
        </p>
      )}

      <Button type="submit" raised className={styles.submit} disabled={disabled}>
        <svg
          className={styles.playIcon}
          aria-hidden="true"
          width="10"
          height="12"
          viewBox="0 0 5 6"
          fill="currentColor"
          shapeRendering="crispEdges"
        >
          <path d="M0 0h1v6H0zM1 1h1v4H1zM2 1h1v4H2zM3 2h1v2H3zM4 2.5h1v1H4z" />
        </svg>
        <span>Запустить</span>
      </Button>
    </aside>
  );
}
