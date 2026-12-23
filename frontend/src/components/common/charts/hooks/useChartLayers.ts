import { useState } from 'react';

export function useChartLayers() {
  const [hidden, setHidden] = useState<string[]>(['Бенчмарк']);
  const visible = (name: string) => !hidden.includes(name);
  const toggle = (name: string) =>
    setHidden(visible(name) ? [...hidden, name] : hidden.filter((item) => item !== name));
  return { visible, toggle };
}
