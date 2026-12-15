import s from './PixelIcon.module.css';

const paths = {
  chevronDown: 'M0 1h1v1h1v1h1v1h1V3h1V2h1V1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0Z',
  zoomOut: 'M1 3h5v1H1Z',
  zoomIn: 'M1 3h2V1h1v2h2v1H4v2H3V4H1Z',
  next: 'M3 0h1v1h1v1h1v1h1v1H6v1H5v1H4v1H3V5h1V4H0V3h4V2H3Z',
  repeat: 'M1 1h5v1H2v3h3V3h1v3H1Z M4 0h1v3H4Z',
  download: 'M3 0h1v3h2v1H5v1H4v1H3V5H2V4H1V3h2Z M0 6h7v1H0Z',
};

export function PixelIcon({ name }: { name: keyof typeof paths | 'previous' }) {
  const mirrored = name === 'previous';
  const size = 14;
  return (
    <svg
      className={s.icon}
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 7 7"
      fill="currentColor"
      shapeRendering="crispEdges"
    >
      <path
        d={mirrored ? paths.next : paths[name]}
        transform={mirrored ? 'translate(7 0) scale(-1 1)' : undefined}
      />
    </svg>
  );
}
