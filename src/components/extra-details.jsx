import React, { useEffect, useState } from 'react';
import { title } from './pokemon-ui';
import './assets/extra-details.css';

const cache = new Map();
function usePokeData(path) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ path: '', data: null, error: false });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    async function load() {
      try {
        let data = cache.get(path);
        if (!data) {
          const response = await fetch('https://pokeapi.co/api/v2/' + path, { signal: controller.signal });
          if (!response.ok) throw new Error('Request failed');
          data = await response.json();
          cache.set(path, data);
        }
        if (!controller.signal.aborted) setResult({ path, data, error: false });
      } catch {
        if (!controller.signal.aborted) setResult({ path, data: null, error: true });
      }
    }
    load();
    return () => controller.abort();
  }, [path, attempt]);
  const current = result.path === path ? result : { data: null, error: false };
  return { ...current, retry: () => { setResult({ path: '', data: null, error: false }); setAttempt(n => n + 1); } };
}
function DataStatus({ error, retry }) {
  return <p className="detail-muted" role="status">{error ? <>Could not load data. <button className="data-retry" onClick={retry}>Retry</button></> : 'Loading PokéAPI data…'}</p>;
}
function EncounterList({ pokemonId }) {
  const { data, error, retry } = usePokeData('pokemon/' + pokemonId + '/encounters');
  const [version, setVersion] = useState('');
  const [query, setQuery] = useState('');
  const versions = [...new Set((data || []).flatMap(a => a.version_details.map(v => v.version.name)))].sort();
  const active = versions.includes(version) ? version : versions[0] || '';
  const rows = (data || []).flatMap(a => {
    const v = a.version_details.find(d => d.version.name === active);
    return v && a.location_area.name.includes(query.trim().toLowerCase().replace(/ /g, '-')) ? [{ name: a.location_area.name, ...v }] : [];
  });
  if (!data) return <DataStatus error={error} retry={retry}/>;
  if (!versions.length) return <p className="detail-muted">No encounter locations recorded.</p>;
  return <>
    <div className="encounter-controls">
      <label>Game <select value={active} onChange={e => setVersion(e.target.value)}>
        {versions.map(v => <option key={v} value={v}>{title(v)}</option>)}
      </select></label>
      <input aria-label="Search encounter locations" placeholder="Find a location…" value={query} onChange={e => setQuery(e.target.value)}/>
    </div>
    <div className="detail-encounters">{rows.length ? rows.map(row => <div key={row.name}>
      <strong>{title(row.name)}</strong><small>Maximum encounter chance · {row.max_chance}%</small>
      {row.encounter_details.map((d,i) => <span key={i}>{title(d.method.name)} · Lv. {d.min_level}–{d.max_level}
        {d.condition_values.length > 0 && ` · ${d.condition_values.map(c => title(c.name)).join(', ')}`}</span>)}
    </div>) : <p className="detail-muted">No matching locations.</p>}</div>
  </>;
}
export function EncounterDetails({ pokemonId }) {
  const [open, setOpen] = useState(false);
  return <details className="detail-panel extra-encounter-panel" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>Where to find this Pokémon</summary>
    {open && <EncounterList pokemonId={pokemonId}/>}
  </details>;
}
export function MoveDetails({ name }) {
  const { data, error, retry } = usePokeData('move/' + name);
  if (!data) return <DataStatus error={error} retry={retry}/>;
  const effect = data.effect_entries.find(e => e.language.name === 'en')?.short_effect;
  return <div className="move-details">
    <h4>{title(data.name)}</h4>
    <div className="move-facts">
      {[['Type', title(data.type.name)], ['Class', title(data.damage_class.name)], ['Power', data.power],
        ['Accuracy', data.accuracy == null ? null : data.accuracy + '%'], ['PP', data.pp],
        ['Priority', data.priority]].map(([label,value]) => <span key={label}>{label} <b>{value ?? '—'}</b></span>)}
    </div>
    {effect && <p>{effect.replace(/\$effect_chance/g, String(data.effect_chance ?? '—'))}</p>}
  </div>;
}
