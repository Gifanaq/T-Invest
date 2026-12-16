import { render, screen } from '@testing-library/react';
import { Card } from './Card';

it('renders a semantic panel with its heading, details and content', () => {
  render(
    <Card as="aside" heading="Паспорт" meta={<span>R-0041</span>}>
      Версия данных
    </Card>,
  );
  const panel = screen.getByRole('complementary');
  expect(panel).toContainElement(screen.getByRole('heading', { name: 'Паспорт' }));
  expect(panel).toHaveTextContent('R-0041');
  expect(panel).toHaveTextContent('Версия данных');
});

it('omits the header for a plain card', () => {
  render(<Card>Доходность</Card>);
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  expect(screen.getByText('Доходность')).toBeInTheDocument();
});
