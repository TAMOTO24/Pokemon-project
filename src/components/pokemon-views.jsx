import React, { useState } from 'react';
import { Box, Film, Image, Layers2, Pin } from 'lucide-react';
import { art } from './pokemon-ui';
import FadeImage from './fade-image';
import { usePerformance } from './performance-mode';

const spriteRoot = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
export const viewModes = [
  { id: 'artwork', label: 'Artwork', icon: Image },
  { id: 'sprite', label: 'Sprite', icon: Layers2 },
  { id: '3d', label: '3D render', icon: Box },
  { id: 'animated', label: 'Animated', icon: Film },
  { id: 'pin', label: 'Enamel pin', icon: Pin }
];
export function PokemonImage({ id, mode = 'artwork', shiny = false, alt = '', loading = 'lazy' }) {
  const { lightweight } = usePerformance();
  const displayMode = lightweight && mode === 'animated' ? 'sprite' : mode;
  const [failed, setFailed] = useState('');
  const key = `${id}-${mode}-${shiny}`;
  const sources = {
    artwork: shiny ? `${spriteRoot}/other/official-artwork/shiny/${id}.png` : art(id),
    sprite: `${spriteRoot}/${shiny ? 'shiny/' : ''}${id}.png`,
    '3d': `${spriteRoot}/other/home/${shiny ? 'shiny/' : ''}${id}.png`,
    animated: `${spriteRoot}/other/showdown/${shiny ? 'shiny/' : ''}${id}.gif`
  };
  const fallback = failed === key;
  return <FadeImage key={key} src={fallback ? sources.artwork : sources[displayMode] || art(id)} alt={alt} loading={loading}
    className={`pokemon-image image-${fallback ? 'artwork' : displayMode}`}
    onError={e => { if (!fallback) setFailed(key); else e.currentTarget.style.visibility = 'hidden'; }}/>;
}
export function ViewPicker({ value, onChange, includePin = false }) {
  const { lightweight } = usePerformance();
  return <div className="view-picker" role="group" aria-label="Image view">
    {viewModes.filter(v => includePin || v.id !== 'pin').map(({ id, label, icon: Icon }) => <button key={id} className={value === id ? 'view-active' : ''}
      aria-pressed={value === id} onClick={() => onChange(id)}><Icon size={15}/><span>{label}{lightweight && id === 'animated' ? ' (static)' : ''}</span></button>)}
  </div>;
}
