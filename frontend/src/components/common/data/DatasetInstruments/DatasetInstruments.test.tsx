import { render, screen } from '@testing-library/react';

import { DatasetInstruments } from './DatasetInstruments';

describe('DatasetInstruments', () => {
  it('distinguishes the benchmark from tradable instruments', () => {
    render(
      <DatasetInstruments
        versionName="moex-v12"
        instruments={[
          { id: 'sber', ticker: 'SBER', name: 'Сбербанк', type: 'share', isTradable: true },
          {
            id: 'imoex',
            ticker: 'IMOEX',
            name: 'Индекс МосБиржи',
            type: 'index',
            isTradable: false,
          },
        ]}
      />,
    );

    const items = screen.getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('IMOEX');
    expect(items[0]).toHaveTextContent('Бенчмарк');
    expect(items[1]).toHaveTextContent('Сбербанк');
    expect(items[1]).toHaveTextContent('Торгуемый');
  });

  it('shows an empty state for a version without instruments', () => {
    render(<DatasetInstruments versionName="empty" instruments={[]} />);
    expect(screen.getByText('В этой версии пока нет инструментов.')).toBeInTheDocument();
  });
});
