import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import EvolutionItem from './evolution-item';
import { EncounterDetails, MoveDetails } from './extra-details';

afterEach(() => { jest.restoreAllMocks(); delete global.fetch; });

test('berry items show a local sprite and name', () => {
  const { container } = render(<EvolutionItem item="oran-berry"/>);
  expect(screen.getByText('Berry — Oran Berry')).toBeInTheDocument();
  expect(container.querySelector('img')).toHaveAttribute('src', expect.stringContaining('/berries/oran.png'));
});

test('move details show power and type from PokéAPI', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => ({
    name: 'tackle', type: { name: 'normal' }, damage_class: { name: 'physical' },
    power: 40, accuracy: 100, pp: 35, priority: 0, effect_entries: []
  }) });
  render(<MoveDetails name="tackle"/>);
  expect(await screen.findByRole('heading', { name: 'Tackle' })).toBeInTheDocument();
  expect(screen.getByText('40')).toBeInTheDocument();
});

test('encounters load only when expanded', async () => {
  global.fetch = jest.fn().mockResolvedValue({ ok: true, json: async () => [] });
  render(<EncounterDetails pokemonId={1}/>);
  expect(global.fetch).not.toHaveBeenCalled();
  const details = screen.getByText('Where to find this Pokémon').closest('details');
  details.open = true;
  fireEvent(details, new Event('toggle'));
  await waitFor(() => expect(screen.getByText('No encounter locations recorded.')).toBeInTheDocument());
});
