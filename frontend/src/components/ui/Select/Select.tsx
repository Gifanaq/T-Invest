import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/utils';
import { PixelIcon } from '@/components/ui/PixelIcon';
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
