import React from 'react';
import { render, screen } from '@testing-library/react';
import pokemon from '../pokemon.json';
import { BattleReadout, CardInsights, PixelPokemon } from './battle-snapshot';

test('cards show abilities, hidden abilities and all six base stats', () => {
  const { container } = render(<CardInsights item={pokemon[0]}/>);
  expect(screen.getByText('Overgrow')).toBeInTheDocument();
  expect(screen.getByText('Chlorophyll · Hidden')).toBeInTheDocument();
  expect(screen.getByText('Total 318')).toBeInTheDocument();
  expect(container.querySelectorAll('.mini-stat')).toHaveLength(6);
});

test('battle overview identifies offensive tendency and type coverage', () => {
  const { container } = render(<BattleReadout item={pokemon[0]}/>);
  expect(screen.getByText('Special')).toBeInTheDocument();
  expect(screen.getByText('Sp. Attack · 65')).toBeInTheDocument();
  expect(screen.getByText('Same-type attack coverage')).toBeInTheDocument();
  expect(container.querySelector('.stab-guide p').textContent).toMatch(/Grass moves are super effective/);
});

test('pixel sprites use the species id', () => {
  const { container } = render(<PixelPokemon id={1}/>);
  expect(container.querySelector('img')).toHaveAttribute('src', expect.stringContaining('/pokemon/1.png'));
});
