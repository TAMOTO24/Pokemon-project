import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { art, number, palette, title } from './pokemon-ui';
import catalog from '../species.json';
import pokemon from '../pokemon.json';
import './assets/generations.css';
import FadeImage from './fade-image';

export const generations = [
  ['i', 'I', 'Kanto'], ['ii', 'II', 'Johto'], ['iii', 'III', 'Hoenn'],
  ['iv', 'IV', 'Sinnoh'], ['v', 'V', 'Unova'], ['vi', 'VI', 'Kalos'],
  ['vii', 'VII', 'Alola'], ['viii', 'VIII', 'Galar'], ['ix', 'IX', 'Paldea']
];
const byId = new Map(pokemon.map(p => [p.id, p]));
function flattenChain(node) {
  if (!node) return [];
  const queue = [{ node, depth: 0 }];
  const result = [];
  while (queue.length) {
    const entry = queue.shift();
    result.push(entry);
    entry.node.next.forEach(child => queue.push({ node: child, depth: entry.depth + 1 }));
  }
  return result;
}
function familiesFor(generation) {
  return pokemon.filter(p => {
    const s = catalog.species[p.id];
    return s?.generation === 'generation-' + generation && !s.evolutionFrom;
  }).slice(0, 4).map(p => {
    const chain = catalog.chains[catalog.species[p.id].chain];
    return flattenChain(chain).map(({ node, depth }) => ({ pokemon: byId.get(node.id), depth })).filter(n => n.pokemon);
  });
}

export default function GenerationShowcase({ onSelect, generation, onGenerationChange }) {
  const [, roman, region] = generations.find(g => g[0] === generation);
  const families = familiesFor(generation);
  return <section className="generation-showcase" aria-labelledby="generation-title">
    <div className="generation-banner">
      <div>
        <div className="generation-kicker"><MapPin size={14}/> REGION COLLECTION</div>
        <h2 id="generation-title">Generation {roman} <span>· {region}</span></h2>
        <p>Explore the first four evolution families of this generation.</p>
      </div>
      <div className="generation-watermark" aria-hidden="true">{roman}</div>
    </div>
    <div className="generation-tabs" role="group" aria-label="Pokémon generation">
      {generations.map(([id, label, name]) => <button key={id} aria-pressed={generation === id}
        onClick={() => onGenerationChange(id)} title={name}>
        <strong>{label}</strong><span>{name}</span>
      </button>)}
    </div>
    <div className="family-grid">
      {families.map(family => <article className="family-card" key={family[0].pokemon.id} style={palette(family[0].pokemon.types[0])}>
        <div className="family-label">Evolution family <span>{number(family[0].pokemon.id)}</span></div>
        <div className="family-forms">
          {family.map(({ pokemon: p, depth }, i) => <React.Fragment key={p.id}>
            {i > 0 && (depth > family[i - 1].depth ? <ArrowRight className="family-arrow" size={13} aria-hidden="true"/> : <span className="family-or">/</span>)}
            <button onClick={() => onSelect(p)} aria-label={`Open ${title(p.name)} from generation showcase`}>
              <FadeImage src={art(p.id)} alt="" loading="lazy"/><span>{title(p.name)}</span>
            </button>
          </React.Fragment>)}
        </div>
      </article>)}
    </div>
  </section>;
}
