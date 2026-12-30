import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import Main from './main';

jest.mock('./enamel-pin', () => ({ EnamelPin: () => <span>Enamel preview</span> }));
jest.mock('./animated-backdrop', () => ({
  AnimatedBackdrop: ({ children, onMouseDown }) => <div className="modal-backdrop" onMouseDown={onMouseDown}>{children}</div>
}));

beforeEach(() => localStorage.clear());

test('search can include evolved forms', () => {
  render(<Main/>);
  fireEvent.change(screen.getByRole('textbox', { name: /search pokémon/i }), { target: { value: 'Ivysaur' } });
  expect(screen.getByText('No Pokémon found')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('checkbox', { name: 'Include evolved forms' }));
  expect(screen.getByRole('button', { name: 'View Ivysaur details' })).toBeInTheDocument();
});

test('favorites are saved and shown in the collection', () => {
  render(<Main/>);
  fireEvent.click(screen.getByRole('button', { name: 'Add Bulbasaur to favorites' }));
  expect(JSON.parse(localStorage.getItem('pokedex-favorites'))).toContain(1);
  fireEvent.click(within(screen.getByRole('navigation', { name: 'Main navigation' })).getByRole('button', { name: /favorites/i }));
  expect(screen.getByRole('heading', { name: /your favorites/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'View Bulbasaur details' })).toBeInTheDocument();
});

test('evolution stages open in the same detail sheet', async () => {
  render(<Main/>);
  fireEvent.click(screen.getByRole('button', { name: 'View Bulbasaur details' }));
  const dialog = await screen.findByRole('dialog', { name: 'Bulbasaur' });
  fireEvent.click(within(dialog).getByRole('button', { name: /ivysaur level 16/i }));
  expect(screen.getByRole('dialog', { name: 'Ivysaur' })).toBeInTheDocument();
  fireEvent.keyDown(document, { key: 'Escape' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('slash focuses search', () => {
  render(<Main/>);
  fireEvent.keyDown(document, { key: '/' });
  expect(screen.getByRole('textbox', { name: /search pokémon/i })).toHaveFocus();
});

test('generation showcase changes families and opens an evolution', async () => {
  render(<Main/>);
  const showcase = screen.getByRole('region', { name: /generation i · kanto/i });
  fireEvent.click(within(showcase).getByRole('button', { name: /ii johto/i }));
  expect(within(showcase).getByRole('heading', { name: /generation ii · johto/i })).toBeInTheDocument();
  fireEvent.click(within(showcase).getByRole('button', { name: 'Open Bayleef from generation showcase' }));
  expect(await screen.findByRole('dialog', { name: 'Bayleef' })).toBeInTheDocument();
});

test('generation filter updates the catalog and showcase', () => {
  render(<Main/>);
  fireEvent.change(screen.getByRole('combobox', { name: 'Generation' }), { target: { value: 'iii' } });
  expect(screen.getByRole('heading', { name: /generation iii · hoenn/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'View Treecko details' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'View Bulbasaur details' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('combobox', { name: 'Generation' }), { target: { value: 'all' } });
  expect(screen.getByRole('button', { name: 'View Bulbasaur details' })).toBeInTheDocument();
});
