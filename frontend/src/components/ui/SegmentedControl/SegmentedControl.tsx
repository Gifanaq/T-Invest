import s from './SegmentedControl.module.css';

export function SegmentedControl({
  label,
  options,
  active,
  select,
}: {
  label: string;
  options: string[];
  active: string[];
  select: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className={s.group}>
      {label}
      {options.map((option) => (
        <button
          type="button"
          key={option}
          aria-pressed={active.includes(option)}
          onClick={() => select(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
