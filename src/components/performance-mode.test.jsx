import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PerformanceControl, PerformanceProvider, usePerformance } from './performance-mode';
import { PokemonImage } from './pokemon-views';

function Signals() {
  const { lightweight, scrollBehavior } = usePerformance();
  return <output>{lightweight ? 'low' : 'full'} · {scrollBehavior}</output>;
}
beforeEach(() => localStorage.clear());

test('low power mode persists and disables animated sprites', () => {
  const { container, unmount } = render(<PerformanceProvider>
    <PerformanceControl/><Signals/><PokemonImage id={1} mode="animated"/>
  </PerformanceProvider>);
  fireEvent.change(screen.getByLabelText('Performance mode'), { target: { value: 'low' } });
  expect(screen.getByText('low · auto')).toBeInTheDocument();
  expect(container.querySelector('img')).toHaveAttribute('src', expect.stringContaining('/pokemon/1.png'));
  expect(localStorage.getItem('pokedex-performance')).toBe('low');
  unmount();
  render(<PerformanceProvider><PerformanceControl/><Signals/></PerformanceProvider>);
  expect(screen.getByLabelText('Performance mode')).toHaveValue('low');
});
