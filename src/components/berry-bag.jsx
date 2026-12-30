import React, { useState } from 'react';
import { title } from './pokemon-ui';
import FadeImage from './fade-image';
import berries from '../berries.json';

export default function BerryBag() {
  const [selected, setSelected] = useState(berries[0]);
  const [query, setQuery] = useState('');
  const visible = berries.filter(b => b.name.includes(query.trim().toLowerCase()));
  return <details className="berry-bag">
    <summary>Pixel berry bag <span>{berries.length} berries</span></summary>
    <p className="map-note">Berry reference from PokéAPI. Growing conditions can differ by game.</p>
    <input aria-label="Find a berry" placeholder="Find a berry…" value={query} onChange={e => setQuery(e.target.value)}/>
    <div className="berry-grid">{visible.map(b => <button key={b.id} aria-pressed={selected.id === b.id} onClick={() => setSelected(b)}>
      <FadeImage src={`${process.env.PUBLIC_URL || ''}/berries/${b.name}.png`} alt="" loading="lazy"/>{title(b.name)}
    </button>)}</div>
    {!visible.length && <p className="map-message">No matching berries.</p>}
    <div className="berry-info"><strong>{title(selected.name)} Berry</strong>
      <span>Growth time per stage · {selected.growthTime} h</span>
      <span>Maximum harvest · {selected.maxHarvest}</span>
      <span>Firmness · {selected.firmness ? title(selected.firmness) : 'Unknown'}</span>
      <span>Flavors · {selected.flavors.map(f => title(f.name)).join(', ') || 'Unknown'}</span>
    </div>
  </details>;
}
