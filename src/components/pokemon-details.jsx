import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Box, Film, Heart, Image, Layers2, Pin, X } from 'lucide-react';
import { art, number, palette, title, TypeChip } from './pokemon-ui';
import { EnamelPin } from './enamel-pin';
import FadeImage from './fade-image';
import EvolutionItem from './evolution-item';
import { BattleReadout, PixelPokemon } from './battle-snapshot';
import { EncounterDetails, MoveDetails } from './extra-details';
import matchups from '../type-matchups.json';
import extraData from '../pokemon-extra.json';

const spriteRoot = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';
export const viewModes = [
  { id: 'artwork', label: 'Artwork', icon: Image },
  { id: 'sprite', label: 'Sprite', icon: Layers2 },
  { id: '3d', label: '3D render', icon: Box },
  { id: 'animated', label: 'Animated', icon: Film },
  { id: 'pin', label: 'Enamel pin', icon: Pin }
];
export function PokemonImage({ id, mode = 'artwork', shiny = false, alt = '', loading = 'lazy' }) {
  const [failed, setFailed] = useState('');
  const key = `${id}-${mode}-${shiny}`;
  const sources = {
    artwork: shiny ? `${spriteRoot}/other/official-artwork/shiny/${id}.png` : art(id),
    sprite: `${spriteRoot}/${shiny ? 'shiny/' : ''}${id}.png`,
    '3d': `${spriteRoot}/other/home/${shiny ? 'shiny/' : ''}${id}.png`,
    animated: `${spriteRoot}/other/showdown/${shiny ? 'shiny/' : ''}${id}.gif`
  };
  const fallback = failed === key;
  return <FadeImage key={key} src={fallback ? sources.artwork : sources[mode] || art(id)} alt={alt} loading={loading}
    className={`pokemon-image image-${fallback ? 'artwork' : mode}`}
    onError={e => { if (!fallback) setFailed(key); else e.currentTarget.style.visibility = 'hidden'; }}/>;
}
export function ViewPicker({ value, onChange, includePin = false }) {
  return <div className="view-picker" role="group" aria-label="Image view">
    {viewModes.filter(v => includePin || v.id !== 'pin').map(({ id, label, icon: Icon }) => <button key={id} className={value === id ? 'view-active' : ''}
      aria-pressed={value === id} onClick={() => onChange(id)}><Icon size={15}/><span>{label}</span></button>)}
  </div>;
}
const nice = value => value ? title(String(value)) : '—';
function conditionText(d) {
  if (!d) return 'Special evolution';
  const parts = [];
  const trigger = d.trigger;
  if (trigger === 'trade') parts.push('Trade');
  else if (trigger === 'use-item') parts.push(`Use ${nice(d.item)}`);
  else if (trigger === 'level-up') parts.push(d.min_level ? `Level ${d.min_level}` : 'Level up');
  else if (trigger) parts.push(nice(trigger));
  if (d.held_item) parts.push(`Hold ${nice(d.held_item)}`);
  if (d.item && trigger !== 'use-item') parts.push(`Use ${nice(d.item)}`);
  if (d.min_happiness !== undefined) parts.push(`Happiness ≥ ${d.min_happiness}`);
  if (d.min_beauty !== undefined) parts.push(`Beauty ≥ ${d.min_beauty}`);
  if (d.min_affection !== undefined) parts.push(`Affection ≥ ${d.min_affection}`);
  if (d.known_move) parts.push(`Know ${nice(d.known_move)}`);
  if (d.known_move_type) parts.push(`Know a ${nice(d.known_move_type)} move`);
  if (d.location) parts.push(`At ${nice(d.location)}`);
  if (d.time_of_day) parts.push(d.time_of_day === 'day' ? 'During day' : d.time_of_day === 'night' ? 'At night' : nice(d.time_of_day));
  if (d.gender === 1) parts.push('Female');
  if (d.gender === 2) parts.push('Male');
  if (d.party_species) parts.push(`${nice(d.party_species)} in party`);
  if (d.party_type) parts.push(`${nice(d.party_type)} type in party`);
  if (d.trade_species) parts.push(`Trade for ${nice(d.trade_species)}`);
  if (d.relative_physical_stats === 1) parts.push('Attack > Defense');
  if (d.relative_physical_stats === 0) parts.push('Attack = Defense');
  if (d.relative_physical_stats === -1) parts.push('Defense > Attack');
  if (d.needs_overworld_rain) parts.push('Rain required');
  if (d.turn_upside_down) parts.push('Turn device upside down');
  if (d.region) parts.push(`${nice(d.region)} region`);
  if (d.used_move) parts.push(`Use ${nice(d.used_move)}`);
  if (d.min_move_count) parts.push(`Move uses ≥ ${d.min_move_count}`);
  if (d.steps) parts.push(`${d.steps} steps`);
  if (d.damage_taken) parts.push(`Damage taken ≥ ${d.damage_taken}`);
  if (d.critical_hits) parts.push(`${d.critical_hits} critical hits`);
  if (d.other) parts.push(nice(d.other));
  return parts.join(' · ') || 'Special evolution';
}
function stagesFor(root) {
  const stages = [];
  function visit(node, depth) {
    if (!stages[depth]) stages[depth] = [];
    stages[depth].push(node);
    node.next.forEach(child => visit(child, depth + 1));
  }
  if (root) visit(root, 0);
  return stages;
}
function Evolution({ chain, currentId, onSelect, pokemonById }) {
  const stages = stagesFor(chain);
  return <section className="evolution-section">
    <div className="detail-section-heading"><div><span className="detail-id">LINEAGE</span><h3>Evolution chain</h3></div>
      <span className="detail-hint">Select a form to explore</span></div>
    {stages.length <= 1 ? <p className="detail-muted">No known evolution stages.</p> :
      <div className="evolution-flow">{stages.map((stage, i) => <React.Fragment key={i}>
        {i > 0 && <ArrowRight className="evolution-arrow" size={18}/>}
        <div className="evolution-stage"><span className="stage-label">Stage {i + 1}</span>
          {stage.map(node => <button key={node.id} className={`evolution-node ${currentId === node.id ? 'node-active' : ''}`}
            disabled={!pokemonById.has(node.id)} aria-pressed={currentId === node.id}
            onClick={() => onSelect(pokemonById.get(node.id))}>
            <FadeImage src={art(node.id)} alt="" loading="lazy"/>
            <span><strong>{nice(node.name)}</strong><small>{i === 0 ? 'Starting form' : node.details.length ?
              node.details.map(conditionText).join(' OR ') : 'Special evolution'}</small></span>
          </button>)}
        </div>
      </React.Fragment>)}</div>}
  </section>;
}
function EvolutionGuide({ chain }) {
  const steps = [];
  function visit(parent) {
    if (!parent) return;
    parent.next.forEach(child => {
      steps.push({ from: parent.name, fromId: parent.id, to: child.name, id: child.id, details: child.details });
      visit(child);
    });
  }
  visit(chain);
  return <section className="evolution-guide detail-panel">
    <div className="guide-heading"><div><span className="detail-id">EVOLUTION FIELD GUIDE</span><h3>How to evolve</h3></div>
      <span className="guide-count">{steps.length} steps</span></div>
    <p className="detail-muted">Conditions recorded by PokéAPI. Availability and methods may vary by game.</p>
    {steps.length ? <div className="guide-grid">{steps.map((step, index) => <article className="guide-step" key={step.id}>
      <span className="guide-step-number">Step {index + 1}</span>
      <div className="guide-forms">
        <div><PixelPokemon id={step.fromId}/><strong>{nice(step.from)}</strong></div>
        <ArrowRight size={19} aria-hidden="true"/>
        <div><PixelPokemon id={step.id}/><strong>{nice(step.to)}</strong></div>
      </div>
      {(step.details.length ? step.details : [null]).map((d, i) => <div className="guide-method" key={i}>
        <div className="guide-method-content">
          {(d?.item || d?.held_item) && <EvolutionItem key={d.item || d.held_item} item={d.item || d.held_item}/>}
          <span>{conditionText(d)}
            <small>{d?.location ? `Location: ${nice(d.location)}` : 'Location not specified in PokéAPI'}</small>
          </span>
        </div>
      </div>)}
    </article>)}</div> : <p className="detail-muted">No evolution steps recorded.</p>}
  </section>;
}
function defensiveTypes(types) {
  const groups = { weak: [], resist: [], immune: [] };
  Object.keys(matchups).forEach(attacker => {
    let multiplier = 1;
    types.forEach(defender => {
      const relation = matchups[defender];
      if (!relation) return;
      if (relation.zero.includes(attacker)) multiplier *= 0;
      else if (relation.double.includes(attacker)) multiplier *= 2;
      else if (relation.half.includes(attacker)) multiplier *= .5;
    });
    if (multiplier > 1) groups.weak.push([attacker, multiplier]);
    else if (multiplier === 0) groups.immune.push([attacker, multiplier]);
    else if (multiplier < 1) groups.resist.push([attacker, multiplier]);
  });
  return groups;
}
function Matchups({ types }) {
  const groups = defensiveTypes(types);
  return <section className="detail-panel"><h3>Type matchups</h3>
    {[['Weak to','weak'],['Resists','resist'],['Immune to','immune']].map(([label,key]) => <div className="matchup-row" key={key}>
      <span>{label}</span><div className="chip-row">{groups[key].length ? groups[key].map(([t,m]) =>
        <span className="matchup-chip" key={t}><TypeChip type={t}/><b>×{m}</b></span>) : <small>None</small>}</div>
    </div>)}
  </section>;
}
export function Details({ item, catalog, pokemonById, onSelect, initialView, favorite, onFavorite, onClose }) {
  const [imageView, setImageView] = useState(initialView);
  const [shiny, setShiny] = useState(false);
  const [flatPin, setFlatPin] = useState(false);
  const [moveMethod, setMoveMethod] = useState('level-up');
  const [moveSearch, setMoveSearch] = useState('');
  const [selectedMove, setSelectedMove] = useState(null);
  const extra = extraData.extra[item.id] || {};
  const moves = (extra.moves || []).filter(m => (moveMethod === 'all' || m.method === moveMethod) &&
    m.name.includes(moveSearch.trim().toLowerCase().replace(/ /g, '-')))
    .sort((a,b) => a.level - b.level || a.name.localeCompare(b.name));
  const methods = [...new Set((extra.moves || []).map(m => m.method))].sort();
  useEffect(() => { setMoveMethod('level-up'); setMoveSearch(''); setSelectedMove(null); }, [item.id]);
  const closeRef = useRef(null);
  const modalRef = useRef(null);
  const s = catalog.species[item.id] || {};
  const total = item.stats.reduce((sum,stat) => sum + stat.value, 0);
  useEffect(() => {
    const previous = document.activeElement;
    closeRef.current?.focus();
    const onKey = e => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && modalRef.current) {
        const focusable = [...modalRef.current.querySelectorAll('button:not(:disabled), [href], input, select, summary, [tabindex="0"]')];
        if (!focusable.length) return;
        if (e.shiftKey && document.activeElement === focusable[0]) { e.preventDefault(); focusable.at(-1).focus(); }
        else if (!e.shiftKey && document.activeElement === focusable.at(-1)) { e.preventDefault(); focusable[0].focus(); }
      }
    };
    document.addEventListener('keydown', onKey);
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = old; previous?.focus(); };
  }, [onClose]);
  const gender = s.genderRate === -1 ? 'Genderless' : s.genderRate == null ? '—' :
    `${(8 - s.genderRate) * 12.5}% male · ${s.genderRate * 12.5}% female`;
  const facts = [
    ['Species', s.genus], ['Generation', s.generation?.replace('generation-', '').toUpperCase()],
    ['Habitat', nice(s.habitat)], ['Color', nice(s.color)], ['Shape', nice(s.shape)],
    ['Growth rate', nice(s.growth)], ['Egg groups', s.eggGroups?.map(nice).join(', ')],
    ['Capture rate', s.captureRate], ['Base happiness', s.baseHappiness],
    ['Egg cycles', s.eggCycles], ['Gender ratio', gender],
    ['Classification', s.mythical ? 'Mythical' : s.legendary ? 'Legendary' : s.baby ? 'Baby' : 'Standard']
  ];
  return <div className="modal-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section ref={modalRef} className="detail-modal extended-modal" role="dialog" aria-modal="true" aria-labelledby="detail-title" style={palette(item.types[0])}>
      <button className="modal-close" ref={closeRef} onClick={onClose} aria-label="Close details"><X size={20}/></button>
      <div className="detail-top">
        <div className="detail-visual">
          <div className="detail-art"><span className="detail-ring"/>
            {imageView === 'pin' ? <EnamelPin item={item} interactive flat={flatPin}/> :
              <PokemonImage id={item.id} mode={imageView} shiny={shiny} alt={title(item.name)} loading="eager"/>}
          </div>
          <ViewPicker value={imageView} onChange={setImageView} includePin/>
          {imageView === 'pin' ? <div className="pin-controls">
            <button aria-pressed={!flatPin} onClick={() => setFlatPin(false)}>3D pin</button>
            <button aria-pressed={flatPin} onClick={() => setFlatPin(true)}>Flat</button>
            {!flatPin && <span>Drag to rotate</span>}
          </div> : <label className="shiny-toggle"><input type="checkbox" checked={shiny} onChange={e => setShiny(e.target.checked)}/> Shiny colors</label>}
        </div>
        <div className="detail-summary">
          <span className="detail-id">{number(item.id)} · National Pokédex</span>
          <h2 id="detail-title">{title(item.name)}</h2>
          <div className="chip-row">{item.types.map(t => <TypeChip key={t} type={t}/>)}</div>
          <p className="detail-description">{s.description || 'No description available.'}</p>
          <button className={`detail-favorite ${favorite ? 'favorited' : ''}`} onClick={onFavorite}>
            <Heart size={16} fill={favorite ? 'currentColor' : 'none'}/>{favorite ? 'Saved to favorites' : 'Add to favorites'}
          </button>
          <div className="measurements">
            <div><span>Height</span><strong>{(item.height / 10).toFixed(1)} m</strong></div>
            <div><span>Weight</span><strong>{(item.weight / 10).toFixed(1)} kg</strong></div>
            <div><span>Base XP</span><strong>{item.experience ?? '—'}</strong></div>
          </div>
        </div>
      </div>
      <div className="detail-lower">
        <Evolution chain={catalog.chains[s.chain]} currentId={item.id} onSelect={onSelect} pokemonById={pokemonById}/>
        <EvolutionGuide chain={catalog.chains[s.chain]}/>
        <BattleReadout item={item}/>
        <EncounterDetails key={item.id} pokemonId={item.id}/>
        <div className="detail-columns">
          <section className="detail-panel"><h3>Base stats <span className="stat-total">Total {total}</span></h3>
            <div className="stats">{item.stats.map(stat => <div className="stat" key={stat.name}>
              <span>{nice(stat.name)}</span><div className="stat-track"><i style={{ width: `${Math.min(stat.value / 180 * 100,100)}%` }}/></div><b>{stat.value}</b>
            </div>)}</div>
            <h3 className="detail-subtitle">Abilities</h3>
            <div className="ability-details">{(extra.abilities || item.abilities.map(name => ({ name }))).map(a =>
              <details key={a.name}><summary>{nice(a.name)} {a.hidden && <small>Hidden</small>}</summary>
                <p>{extraData.abilities[a.name] || 'No description available.'}</p></details>)}</div>
            {!!extra.effort?.length && <><h3 className="detail-subtitle">EV yield</h3>
              <p className="abilities">{extra.effort.map(e => `${e.value} ${nice(e.name)}`).join(' · ')}</p></>}
          </section>
          <Matchups types={item.types}/>
          <section className="detail-panel facts-panel"><h3>Pokédex data</h3>
            <div className="facts-grid">{facts.map(([label,value]) => <div key={label}><span>{label}</span><strong>{value ?? '—'}</strong></div>)}</div>
          </section>
        </div>
        {!!extra.moves?.length && <details className="learnset detail-panel">
          <summary>Learnable moves <span>{extra.moves.length}</span></summary>
          <p className="detail-muted">Latest available version group · {nice(extra.version)}</p>
          <div className="move-controls">
            <label>Method <select value={moveMethod} onChange={e => setMoveMethod(e.target.value)}>
              <option value="all">All methods</option>
              {[...new Set(['level-up', ...methods])].map(m => <option key={m} value={m}>{nice(m)}</option>)}
            </select></label>
            <input aria-label="Search moves" placeholder="Search moves..." value={moveSearch} onChange={e => setMoveSearch(e.target.value)}/>
          </div>
          <div className="move-list">{moves.length ? moves.map((m,i) => <button key={`${m.name}-${m.method}-${i}`}
            aria-pressed={selectedMove === m.name} onClick={() => setSelectedMove(m.name)}>
            <strong>{nice(m.name)}</strong><span>{m.method === 'level-up' ? `Lv. ${m.level}` : nice(m.method)}</span>
          </button>) : <p className="detail-muted">No matching moves.</p>}</div>
          {selectedMove && <MoveDetails key={selectedMove} name={selectedMove}/>}
        </details>}
      </div>
    </section>
  </div>;
}
