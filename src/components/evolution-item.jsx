import React, { useState } from 'react';
import { Package } from 'lucide-react';
import berries from '../berries.json';
import { title } from './pokemon-ui';
import FadeImage from './fade-image';

const berryByItem = new Map(berries.map(b => [b.item, b]));
export default function EvolutionItem({ item }) {
  const berry = berryByItem.get(item);
  const [failed, setFailed] = useState(false);
  const src = berry ? `${process.env.PUBLIC_URL || ''}/berries/${berry.name}.png` :
    `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${item}.png`;
  return <span className="evolution-item">
    {failed ? <Package size={22} aria-hidden="true"/> :
      <FadeImage src={src} alt="" onError={() => setFailed(true)}/>}
    <span>{berry ? 'Berry' : 'Item'} — {title(item)}</span>
  </span>;
}
