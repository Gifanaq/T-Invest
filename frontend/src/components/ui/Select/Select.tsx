import type { SelectHTMLAttributes } from 'react';

import { PixelIcon } from '@/components/ui/PixelIcon';
import { cn } from '@/utils/cn';

import s from './Select.module.css';

export function Select({ children, className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <span className={s.wrapper}>
      <select className={cn(s.select, className)} {...props}>
        {children}
      </select>
      <PixelIcon name="chevronDown" />
    </span>
  );
}
