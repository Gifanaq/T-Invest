import s from './ChartLegend.module.css';

export function ChartLegend({ items }: { items: [string, string][] }) {
  return (
    <div className={s.legend}>
      {items.map(([name, color]) => (
        <span key={name}>
          <i style={{ background: color }} />
          {name}
        </span>
      ))}
    </div>
  );
}
