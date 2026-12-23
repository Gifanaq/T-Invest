import type { ChangeEvent, ComponentProps } from 'react';

import { TextField } from '@/components/ui/TextField';
import { GROUP_SEPARATOR, groupDigits, narrowGroups } from '@/utils/format';
import { sanitizeDecimalInput, sanitizeIntegerInput } from '@/utils/forms/input';

type Props = Pick<
  ComponentProps<typeof TextField>,
  'label' | 'hint' | 'error' | 'disabled' | 'title'
> & {
  value: string;
  decimals?: number;
  maxDigits?: number;
  onChange: (value: string) => void;
};

export function GroupedNumberField({
  value,
  decimals,
  maxDigits = 10,
  onChange,
  hint,
  error,
  ...props
}: Props) {
  const clean = (text: string) =>
    decimals ? sanitizeDecimalInput(text, decimals) : sanitizeIntegerInput(text);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const raw = input.value;
    const cursor = input.selectionStart ?? raw.length;
    let next = clean(raw);
    let position = clean(raw.slice(0, cursor)).length;
    // Удаление разделителя должно удалять соседнюю цифру, иначе курсор застрянет.
    const action = (event.nativeEvent as InputEvent).inputType;
    if (next === value && raw.length === groupDigits(value).length - 1) {
      if (action === 'deleteContentBackward') position = Math.max(0, position - 1);
      if (action === 'deleteContentBackward' || action === 'deleteContentForward') {
        next = next.slice(0, position) + next.slice(position + 1);
      }
    }
    if (next.length > maxDigits + (decimals ? decimals + 1 : 0)) return;
    const formatted = groupDigits(next);
    let caret = 0;
    while (position > 0 && caret < formatted.length) {
      if (formatted[caret++] !== GROUP_SEPARATOR) position--;
    }
    input.value = formatted;
    input.setSelectionRange(caret, caret);
    onChange(next);
  }

  return (
    <TextField
      {...props}
      type="text"
      inputMode={decimals ? 'decimal' : 'numeric'}
      autoComplete="off"
      value={groupDigits(value)}
      hint={hint && narrowGroups(hint)}
      error={error && narrowGroups(error)}
      onChange={handleChange}
    />
  );
}
