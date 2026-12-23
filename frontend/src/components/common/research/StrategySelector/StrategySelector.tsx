import type { StrategyDefinition, StrategyId } from '@/types';
import { cn } from '@/utils/cn';

import styles from './StrategySelector.module.css';

interface StrategySelectorProps {
  options: readonly StrategyDefinition[];
  value: StrategyId;
  onChange: (value: StrategyId) => void;
  name?: string;
  disabled?: boolean;
  className?: string;
}

export function StrategySelector({
  options,
  value,
  onChange,
  name = 'strategy',
  disabled = false,
  className,
}: StrategySelectorProps) {
  return (
    <fieldset className={cn(styles.group, className)} disabled={disabled}>
      <legend className={styles.visuallyHidden}>Выбор стратегии</legend>
      {options.map((option) => {
        const isSelected = option.id === value;
        return (
          <label key={option.id} className={cn(styles.card, isSelected && styles.selected)}>
            <input
              type="radio"
              className={styles.input}
              name={name}
              value={option.id}
              checked={isSelected}
              onChange={() => onChange(option.id)}
            />
            <span className={styles.titleRow}>
              <span className={styles.indicator} aria-hidden="true" />
              <span className={styles.label}>{option.label}</span>
            </span>
            <span className={styles.description}>{option.description}</span>
          </label>
        );
      })}
    </fieldset>
  );
}
