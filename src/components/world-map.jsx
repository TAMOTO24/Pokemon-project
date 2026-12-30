import React, { useEffect, useState } from 'react';
import { Compass, Search, X } from 'lucide-react';
import { title } from './pokemon-ui';
import FadeImage from './fade-image';
import BerryBag from './berry-bag';
import './assets/world-map.css';

const games = [
  ['red','Red',1,'Kanto'], ['blue','Blue',1,'Kanto'], ['yellow','Yellow',1,'Kanto'],
  ['gold','Gold',2,'Johto'], ['silver','Silver',2,'Johto'], ['crystal','Crystal',2,'Johto'],
  ['ruby','Ruby',3,'Hoenn'], ['sapphire','Sapphire',3,'Hoenn'], ['emerald','Emerald',3,'Hoenn'],
  ['diamond','Diamond',4,'Sinnoh'], ['pearl','Pearl',4,'Sinnoh'], ['platinum','Platinum',4,'Sinnoh'],
  ['black','Black',5,'Unova'], ['white','White',5,'Unova'],
  ['x','X',6,'Kalos'], ['y','Y',6,'Kalos'], ['sun','Sun',7,'Alola'], ['moon','Moon',7,'Alola'],
  ['sword','Sword',8,'Galar'], ['shield','Shield',8,'Galar'], ['legends-arceus','Legends: Arceus',9,'Hisui'],
  ['scarlet','Scarlet',10,'Paldea'], ['violet','Violet',10,'Paldea']
];
function PixelPin() {
  return <svg viewBox="0 0 16 20" width="17" height="21" aria-hidden="true" shapeRendering="crispEdges">
    <path fill="#654368" d="M4 0h8v2h2v2h2v8h-3v3h-2v3H9v2H7v-2H5v-3H3v-3H0V4h2V2h2z"/>
    <path fill="#ed775d" d="M4 2h8v2h2v5H2V4h2z"/>
    <path fill="#f9e9bd" d="M2 10h12v2h-3v3H9v3H7v-3H5v-3H2z"/>
    <path fill="#fff7d7" d="M6 7h4v4H6z"/>
  </svg>;
}
const cache = new Map();
async function fetchData(path, signal) {
  if (cache.has(path)) return cache.get(path);
  const response = await fetch('https://pokeapi.co/api/v2/' + path, { signal });
  if (!response.ok) throw new Error('Unable to load map data');
  const data = await response.json();
  cache.set(path, data);
  return data;
}
const resourceId = url => Number(url.split('/').filter(Boolean).pop());
function useResource(path) {
  const [result, setResult] = useState({ path: '', data: null, error: false });
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    fetchData(path, controller.signal).then(data => {
      if (!controller.signal.aborted) setResult({ path, data, error: false });
    }).catch(() => {
      if (!controller.signal.aborted) setResult({ path, data: null, error: true });
    });
    return () => controller.abort();
  }, [path]);
  return result.path === path ? result : { data: null, error: false };
}
function ResourceMessage({ resource }) {
  return <p className="map-message" role="status">{resource.error ? 'Could not load PokéAPI data. Try changing the selection.' : 'Loading map data…'}</p>;
}
export default function WorldMap({ onClose, onPokemon }) {
  const [game, setGame] = useState('red');
  const [, , regionId, region] = games.find(g => g[0] === game);
  const [locationId, setLocationId] = useState(null);
  const [areaId, setAreaId] = useState(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const regionData = useResource('region/' + regionId);
  const location = useResource(locationId ? 'location/' + locationId : '');
  const areas = location.data?.areas || [];
  const activeArea = areas.some(a => resourceId(a.url) === areaId) ? areaId : areas[0] ? resourceId(areas[0].url) : null;
  const area = useResource(activeArea ? 'location-area/' + activeArea : '');
  const locations = (regionData.data?.locations || []).filter(l => title(l.name).toLowerCase().includes(search.toLowerCase()));
  const encounters = (area.data?.pokemon_encounters || []).flatMap(p => {
    const version = p.version_details.find(v => v.version.name === game);
    return version ? [{ name: p.pokemon.name, id: resourceId(p.pokemon.url), chance: version.max_chance,
      levels: version.encounter_details.map(d => [d.min_level, d.max_level]) }] : [];
  }).sort((a,b) => b.chance - a.chance);
  const pageCount = Math.max(1, Math.ceil(locations.length / 16));
  const safePage = Math.min(page, pageCount - 1);
  const markers = locations.slice(safePage * 16, (safePage + 1) * 16);
  function changeGame(value) {
    setGame(value); setLocationId(null); setAreaId(null); setSearch(''); setPage(0);
  }
  return <section className="world-map" aria-labelledby="map-title">
    <div className="map-heading"><div><div className="section-kicker"><span className="kicker-line"/> WORLD ATLAS</div>
      <h2 id="map-title"><Compass size={24}/> {region} map</h2></div>
      <button className="map-close" onClick={onClose} aria-label="Close map"><X size={19}/></button>
    </div>
    <div className="map-controls">
      <label>Game <select value={game} onChange={e => changeGame(e.target.value)}>
        {games.map(([id, name, , r]) => <option key={id} value={id}>{name} · {r}</option>)}
      </select></label>
      <label className="map-search"><Search size={16}/><input value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} placeholder="Find a location" aria-label="Find a location"/></label>
    </div>
    <p className="map-note">Schematic location map · Select a location to see encounters recorded for the chosen game. Positions are illustrative.</p>
    <div className="map-layout">
      <div className="map-canvas">
      <div className="map-board" aria-label="Locations">
        {!regionData.data ? <ResourceMessage resource={regionData}/> : locations.length ?
          markers.map(l => <button key={l.name} className={locationId === resourceId(l.url) ? 'map-node node-selected' : 'map-node'}
            aria-pressed={locationId === resourceId(l.url)} onClick={() => { setLocationId(resourceId(l.url)); setAreaId(null); }}>
            {locationId === resourceId(l.url) && encounters.length ?
              <FadeImage className="marker-pokemon" src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${encounters[0].id}.png`} alt=""/> :
              <PixelPin/>}<span>{title(l.name)}</span></button>) : <p className="map-message">No matching locations.</p>}
      </div>
      {pageCount > 1 && <div className="map-pagination">
        <button disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Previous</button>
        <span>{safePage + 1} / {pageCount}</span>
        <button disabled={safePage === pageCount - 1} onClick={() => setPage(safePage + 1)}>Next</button>
      </div>}
      </div>
      <aside className="map-info">
        {!locationId ? <p className="map-message">Choose a location on the map.</p> :
          !location.data ? <ResourceMessage resource={location}/> : <>
            <h3>{title(location.data.name)}</h3>
            {areas.length > 1 && <label>Area <select value={activeArea || ''} onChange={e => setAreaId(Number(e.target.value))}>
              {areas.map(a => <option key={a.name} value={resourceId(a.url)}>{title(a.name)}</option>)}
            </select></label>}
            {!activeArea ? <p className="map-message">No encounter areas recorded.</p> : !area.data ? <ResourceMessage resource={area}/> :
              encounters.length ? <div className="encounter-list">{encounters.map(p => {
                const levels = p.levels.flat();
                return <button key={p.id} onClick={() => onPokemon(p.id)} disabled={p.id > 1000}>
                  <FadeImage src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${p.id}.png`} alt="" loading="lazy"/><span><strong>{title(p.name)}</strong>
                  <small>Lv. {Math.min(...levels)}–{Math.max(...levels)} · {p.chance}% max</small></span>
                </button>;
              })}</div> : <p className="map-message">No encounters recorded here for this game.</p>}
          </>}
      </aside>
    </div>
    <BerryBag/>
  </section>;
}
