import React from 'react';
import { Circle, Droplets, Flame, Leaf, Zap, WandSparkles, Ghost, Snowflake, Swords,
  FlaskConical, Mountain, Bird, Bug, Diamond, Globe, Moon, Shield, Sparkles } from 'lucide-react';

export const typeInfo = {
  normal: ['#787d8c', '#edf0f4', Circle],
  fire: ['#d84b29', '#fff0e5', Flame],
  water: ['#2476cf', '#e5f2ff', Droplets],
  grass: ['#37834c', '#e7f5e8', Leaf],
  electric: ['#a36a05', '#fff5cc', Zap],
  psychic: ['#bb4084', '#ffebf5', WandSparkles],
  ghost: ['#7350b7', '#eee7ff', Ghost],
  ice: ['#247e91', '#e1f7fa', Snowflake],
  fighting: ['#b64739', '#ffe9e3', Swords],
  poison: ['#9840a1', '#f7e7fa', FlaskConical],
  ground: ['#96702e', '#f7edd9', Mountain],
  flying: ['#6559ad', '#eeeaff', Bird],
  bug: ['#71851d', '#f0f5d9', Bug],
  rock: ['#83703e', '#f2ecdf', Diamond],
  dragon: ['#5146bd', '#eae7ff', Globe],
  dark: ['#61566b', '#edeaf1', Moon],
  steel: ['#526e81', '#e6eef4', Shield],
  fairy: ['#b95188', '#ffebf5', Sparkles]
};
const localArt = new Set([...Array.from({ length: 20 }, (_, i) => i + 1), 94]);
export const art = id => localArt.has(id) ? `${process.env.PUBLIC_URL || ''}/artwork/${id === 94 ? 'gengar' : id}.png` :
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
export const number = id => `#${String(id).padStart(4, '0')}`;
export const title = text => text.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
export function palette(type) {
  const [color, bg] = typeInfo[type] || typeInfo.normal;
  return { '--type-color': color, '--type-bg': bg };
}
export function Ball({ className = '' }) {
  return <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
    <circle cx="24" cy="24" r="21" stroke="currentColor" strokeWidth="3.5"/>
    <path d="M3 24h15m12 0h15" stroke="currentColor" strokeWidth="3.5"/>
    <circle cx="24" cy="24" r="6" stroke="currentColor" strokeWidth="3.5"/>
  </svg>;
}
export function TypeChip({ type }) {
  const Icon = (typeInfo[type] || typeInfo.normal)[2];
  return <span className="type-chip" style={palette(type)}><Icon size={13} strokeWidth={2.2}/>{title(type)}</span>;
}
