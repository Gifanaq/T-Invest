import { useLayoutEffect, useRef, useState } from 'react';

import type { Trade, TradeSelection } from '@/types';

const BUFFER = 8;

export function useTradeWindow(rows: Trade[], selection: TradeSelection | null) {
  const viewport = useRef<HTMLDivElement>(null);
  const selectedRow = useRef<HTMLTableRowElement>(null);
  const [rowHeight, setRowHeight] = useState(48);
  const [height, setHeight] = useState(600);
  const [top, setTop] = useState(0);
  const count = Math.ceil(height / rowHeight) + 2 * BUFFER;
  const start = Math.max(0, Math.min(Math.floor(top / rowHeight) - BUFFER, rows.length - count));
  const end = Math.min(rows.length, start + count);

  useLayoutEffect(() => {
    const box = viewport.current;
    if (!box || !rows.length) return;
    const header = box.querySelector('thead');
    const measure = () => {
      if (header) {
        box.style.setProperty('--header-height', `${header.getBoundingClientRect().height}px`);
      }
      const row = box.querySelector('tbody tr[aria-rowindex]');
      const measured = row?.getBoundingClientRect().height;
      if (measured) setRowHeight(measured);
      if (box.clientHeight) setHeight(box.clientHeight);
      setTop(box.scrollTop);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    if (header) observer.observe(header);
    return () => observer.disconnect();
  }, [rows.length]);

  const handled = useRef<TradeSelection | null>(null);
  useLayoutEffect(() => {
    const box = viewport.current;
    if (!box || selection?.target !== 'table' || handled.current === selection) return;
    const row = selectedRow.current;
    if (row) {
      handled.current = selection;
      row.scrollIntoView?.({ block: 'center' });
      row.querySelector('button')?.focus({ preventScroll: true });
      return;
    }
    const index = rows.indexOf(selection.trade);
    if (index < 0) return;
    box.scrollTop = Math.max(0, index * rowHeight - height / 2);
    setTop(box.scrollTop);
  }, [selection, rows, rowHeight, height, start, end]);

  return { viewport, selectedRow, start, end, rowHeight, setTop };
}
