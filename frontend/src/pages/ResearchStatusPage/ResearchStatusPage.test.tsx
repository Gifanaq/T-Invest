import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';

import { ResearchStatusPage } from './ResearchStatusPage';

describe('ResearchStatusPage', () => {
  it('renders the R-0042 mockup snapshot', () => {
    render(
      <MemoryRouter initialEntries={['/research/R-0042']}>
        <Routes>
          <Route path="/research/:id" element={<ResearchStatusPage />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('R-0042')).toBeInTheDocument();
    expect(screen.getByText('MA Crossover 20/50')).toBeInTheDocument();
    expect(screen.getByText('Выполняется')).toBeInTheDocument();
    expect(screen.getByText('55%')).toBeInTheDocument();
    expect(screen.getByText('Дата в симуляции: 19.08.2022, 18:50 МСК')).toBeInTheDocument();
    expect(screen.getByText('день 412 из 752')).toBeInTheDocument();
    expect(screen.getByText('Данные moex-v12 загружены, 3 инструмента')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Новое исследование/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /К дашборду/ })).not.toBeInTheDocument();
  });
});
