import { cn } from '@/utils/cn';

import styles from './Icon.module.css';

const GRID_WIDTH = 11;
const GRID_HEIGHT = 8;

interface IconProps {
  pixelSize?: number;
  className?: string;
}

export function Icon({ pixelSize = 2, className }: IconProps) {
  return (
    <svg
      className={cn(styles.icon, className)}
      width={GRID_WIDTH * pixelSize}
      height={GRID_HEIGHT * pixelSize}
      viewBox={`0 0 ${GRID_WIDTH} ${GRID_HEIGHT}`}
      aria-hidden="true"
      focusable="false"
      shapeRendering="crispEdges"
    >
      <g fill="currentColor">
        <rect x="2" y="0" width="1" height="1" />
        <rect x="8" y="0" width="1" height="1" />
        <rect x="3" y="1" width="1" height="1" />
        <rect x="7" y="1" width="1" height="1" />
        <rect x="2" y="2" width="7" height="1" />
        <rect x="1" y="3" width="2" height="1" />
        <rect x="4" y="3" width="3" height="1" />
        <rect x="8" y="3" width="2" height="1" />
        <rect x="0" y="4" width="11" height="1" />
        <rect x="0" y="5" width="1" height="1" />
        <rect x="2" y="5" width="7" height="1" />
        <rect x="10" y="5" width="1" height="1" />
        <rect x="0" y="6" width="1" height="1" />
        <rect x="2" y="6" width="1" height="1" />
        <rect x="8" y="6" width="1" height="1" />
        <rect x="10" y="6" width="1" height="1" />
        <rect x="2" y="7" width="2" height="1" />
        <rect x="7" y="7" width="2" height="1" />
      </g>
    </svg>
  );
}
