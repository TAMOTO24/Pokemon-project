import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import BerryBag from './berry-bag';

test('berry search selects a berry and displays its details', () => {
  render(<BerryBag/>);
  fireEvent.change(screen.getByRole('textbox', { name: 'Find a berry' }), { target: { value: 'oran' } });
  fireEvent.click(screen.getByRole('button', { name: 'Oran' }));
  expect(screen.getByText('Oran Berry')).toBeInTheDocument();
});
