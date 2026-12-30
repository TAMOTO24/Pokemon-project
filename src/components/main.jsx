import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, CircleDot, Heart, Layers2, Map as MapIcon, Pin, Search, X } from 'lucide-react';
import { typeInfo, art, number, title, palette, Ball, TypeChip } from './pokemon-ui';
import { PokemonImage, ViewPicker, viewModes } from './pokemon-views';
import { PerformanceControl, PerformanceProvider, usePerformance } from './performance-mode';
import catalog from '../species.json';
import FadeImage from './fade-image';
import { CardInsights, PixelPokemon } from './battle-snapshot';
import GenerationShowcase, { generations } from './generation-showcase';
import pokemon from '../pokemon.json';
import './assets/pokedex.css';

const Details = React.lazy(() => import('./pokemon-details').then(module => ({ default: module.Details })));
const EnamelPin = React.lazy(() => import('./enamel-pin').then(module => ({ default: module.EnamelPin })));
const WorldMap = React.lazy(() => import('./world-map'));
const primaryTypes = ['fire', 'water', 'grass', 'electric', 'psychic', 'ghost'];
const otherTypes = Object.keys(typeInfo).filter(t => !primaryTypes.includes(t));
const featured = pokemon.find(p => p.id === 94);
const pokemonById = new Map(pokemon.map(p => [p.id, p]));

function FilterButton({ type, active, onClick }) {
  const Icon = type === 'all' ? CircleDot : typeInfo[type][2];
  return <button className={`filter-chip ${active ? 'is-active' : ''}`} style={type === 'all' ? undefined : palette(type)}
    aria-pressed={active} onClick={onClick}><Icon size={15} strokeWidth={2}/>{type === 'all' ? 'All types' : title(type)}</button>;
}
function Card({ item, favorite, onFavorite, onOpen, initialView }) {
  const { lightweight } = usePerformance();
  const [imageView, setImageView] = useState(initialView);
  const setCardView = () => setImageView(viewModes[(viewModes.findIndex(v => v.id === imageView) + 1) % viewModes.length].id);
  const nextView = viewModes[(viewModes.findIndex(v => v.id === imageView) + 1) % viewModes.length];
  return <article className="poke-card" style={palette(item.types[0])}>
    <button className="card-main" onClick={() => onOpen(imageView)} aria-label={`View ${title(item.name)} details`}>
      <div className="card-stage">
        <span className="card-number">{number(item.id)}</span>
        <span className="stage-ring" aria-hidden="true"/>
        {imageView === 'pin' ? lightweight ? <div className="enamel-pin static-pin">
          <img src={art(item.id)} alt="" loading="lazy" decoding="async"/>
        </div> : <React.Suspense fallback={<PokemonImage id={item.id}/>}><EnamelPin item={item}/></React.Suspense> :
          <PokemonImage id={item.id} mode={imageView} alt="" loading={item.id <= 2 ? 'eager' : 'lazy'}/>}
        <PixelPokemon id={item.id} className="card-pixel-sprite"/>
        {imageView !== 'artwork' && <span className="image-mode-badge">{lightweight && imageView === 'animated' ? 'Static sprite' : viewModes.find(v => v.id === imageView)?.label}</span>}
      </div>
      <div className="card-info">
        <h3>{title(item.name)}</h3>
        <div className="chip-row">{item.types.map(t => <TypeChip key={t} type={t}/>)}</div>
        <CardInsights item={item}/>
      </div>
    </button>
    <div className="card-actions">
    <button className={`card-pin-button ${imageView === 'pin' ? 'pin-active' : ''}`}
      onClick={() => setImageView(imageView === 'pin' ? 'artwork' : 'pin')} aria-pressed={imageView === 'pin'}
      aria-label={`Toggle ${title(item.name)} enamel pin`} title="Toggle enamel pin"><Pin size={15}/></button>
    <button className="card-view-button" onClick={() => setCardView()} aria-label={`Change ${title(item.name)} image to ${nextView.label}`} title={`Switch to ${nextView.label}`}><Layers2 size={16}/></button>
    <button className={`favorite-button ${favorite ? 'favorited' : ''}`} onClick={onFavorite}
      aria-label={`${favorite ? 'Remove' : 'Add'} ${title(item.name)} ${favorite ? 'from' : 'to'} favorites`} aria-pressed={favorite}>
      <Heart size={17} fill={favorite ? 'currentColor' : 'none'}/>
    </button>
    </div>
  </article>;
}
function readFavorites() {
  try { const saved = JSON.parse(localStorage.getItem('pokedex-favorites') || '[]'); return Array.isArray(saved) ? saved : []; }
  catch { return []; }
}
function Explorer() {
  const { scrollBehavior, lightweight } = usePerformance();
  const [query, setQuery] = useState('');
  const [types, setTypes] = useState([]);
  const [moreTypes, setMoreTypes] = useState(false);
  const [favorites, setFavorites] = useState(readFavorites);
  const [view, setView] = useState('explore');
  const [selected, setSelected] = useState(null);
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(8);
  const [imageView, setImageView] = useState('artwork');
  const [detailView, setDetailView] = useState('artwork');
  const [includeEvolutions, setIncludeEvolutions] = useState(false);
  const [generationFilter, setGenerationFilter] = useState('all');
  const [showcaseGeneration, setShowcaseGeneration] = useState('i');
  const [mapOpen, setMapOpen] = useState(false);
  const mapRef = useRef(null);
  const sectionRef = useRef(null);
  const searchRef = useRef(null);
  const closeDetails = React.useCallback(() => setSelected(null), []);
  useEffect(() => { try { localStorage.setItem('pokedex-favorites', JSON.stringify(favorites)); } catch {} }, [favorites]);
  useEffect(() => {
    if (mapOpen) mapRef.current?.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
  }, [mapOpen, scrollBehavior]);
  useEffect(() => {
    const handleShortcut = event => {
      const target = event.target;
      if (selected || event.key !== '/' || event.ctrlKey || event.metaKey || event.altKey ||
          target?.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName)) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener('keydown', handleShortcut);
    return () => document.removeEventListener('keydown', handleShortcut);
  }, [selected]);
  const toggleFavorite = id => setFavorites(old => old.includes(id) ? old.filter(x => x !== id) : [...old, id]);
  const resetFilters = () => { setPage(0); setQuery(''); setTypes([]); setGenerationFilter('all'); };
  const changeView = v => { setMapOpen(false); setView(v); resetFilters(); };
  const changeGeneration = id => {
    setGenerationFilter(id);
    if (id !== 'all') setShowcaseGeneration(id);
    setPage(0);
  };
  const toggleType = type => {
    setTypes(old => type === 'all' ? [] : old.includes(type) ? old.filter(t => t !== type) : [...old, type]);
    setPage(0);
  };
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    return pokemon.filter(p => (view !== 'favorites' || favorites.includes(p.id)) &&
      (generationFilter === 'all' || catalog.species[p.id]?.generation === 'generation-' + generationFilter) &&
      (view === 'favorites' || includeEvolutions || !catalog.species[p.id]?.evolutionFrom) &&
      (!q || p.name.includes(q.replace(/ /g, '-')) || String(p.id).padStart(4, '0').includes(q)) &&
      (!types.length || p.types.some(t => types.includes(t))));
  }, [query, types, view, favorites, includeEvolutions, generationFilter]);
  const pageSize = lightweight ? Math.min(perPage, 16) : perPage;
  const pageCount = Math.ceil(filtered.length / pageSize);
  const safePage = Math.min(page, Math.max(0, pageCount - 1));
  const visible = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);
  const goPage = p => { setPage(p); sectionRef.current?.scrollIntoView({ behavior: scrollBehavior, block: 'start' }); };
  const pages = Array.from({ length: pageCount }, (_, i) => i).filter(i => i === 0 || i === pageCount - 1 || Math.abs(i - safePage) <= 1);
  return <>
    <header className="site-header">
      <div className="header-inner">
        <button className="brand" onClick={() => changeView('explore')} aria-label="Pokédex home">
          <span className="brand-mark"><Ball/></span><span className="brand-name">Poké<span>dex</span><small>FIELD GUIDE</small></span>
        </button>
        <nav className="main-nav" aria-label="Main navigation">
          <button className={view === 'explore' ? 'nav-active' : ''} onClick={() => changeView('explore')}>Explore</button>
          <button className={view === 'favorites' ? 'nav-active' : ''} onClick={() => changeView('favorites')}>
            <Heart size={16}/> Favorites{favorites.length > 0 && <span className="nav-count">{favorites.length}</span>}
          </button>
          <button className={mapOpen ? 'nav-active' : ''} onClick={() => setMapOpen(!mapOpen)} aria-expanded={mapOpen}><MapIcon size={16}/> Map</button>
        </nav>
        <div className="header-tools"><PerformanceControl/><div className="header-label"><span/> National Pokédex</div></div>
      </div>
    </header>
    <main className="page-shell">
      <section className="hero" aria-label="Featured Pokémon">
        <div className="hero-orbits" aria-hidden="true"><i/><i/><i/><i/></div>
        <span className="hero-star star-one" aria-hidden="true">✦</span><span className="hero-star star-two" aria-hidden="true">✧</span>
        <span className="hero-star star-three" aria-hidden="true">✦</span>
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot"/> THE NATIONAL COLLECTION</div>
          <h1>Explore the Pokémon world<span>.</span></h1>
          <p>Discover, search and collect your favorite Pokémon in one beautifully organized Pokédex.</p>
          <button className="chromatic-button" onClick={() => { setDetailView(imageView); setSelected(featured); }}>Meet Gengar <ArrowRight size={17}/></button>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="hero-halo"/><FadeImage src={art(94)} alt="" loading="eager"/></div>
        <div className="featured-label"><span>FEATURED POKÉMON</span><strong>Gengar <b>#0094</b></strong></div>
      </section>
      {mapOpen && <div ref={mapRef}><React.Suspense fallback={<p role="status">Loading world map…</p>}><WorldMap onClose={() => setMapOpen(false)} onPokemon={id => {
        const p = pokemonById.get(id);
        if (p) { setDetailView('artwork'); setSelected(p); }
      }}/></React.Suspense></div>}
      <GenerationShowcase generation={showcaseGeneration} onGenerationChange={changeGeneration} onSelect={p => { setDetailView('artwork'); setSelected(p); }}/>
      <section className="explorer" ref={sectionRef}>
        <div className="section-heading">
          <div><div className="section-kicker"><span className="kicker-line"/> COLLECTION</div>
            <h2>{view === 'favorites' ? 'Your favorites' : 'Pokémon explorer'} <span className="count-pill">{filtered.length.toLocaleString()}</span></h2>
          </div>
          <label className="search-box"><Search size={19}/><input ref={searchRef} aria-keyshortcuts="/" placeholder="Search name or number..." value={query}
            onChange={e => { setQuery(e.target.value); setPage(0); }} aria-label="Search Pokémon by name or number"/>
            {!query && <kbd className="search-shortcut" aria-hidden="true">/</kbd>}
            {query && <button onClick={() => { setQuery(''); setPage(0); }} aria-label="Clear search"><X size={16}/></button>}
          </label>
        </div>
        <div className="filters">
          <div className="filter-heading">
            <div className="filter-label">Filter by type</div>
            <button className="more-button" aria-expanded={moreTypes} onClick={() => setMoreTypes(!moreTypes)}>
              {moreTypes ? 'Less' : 'More types'} <ArrowDown size={14} className={moreTypes ? 'rotate' : ''}/>
            </button>
          </div>
          <div className={`filter-list ${moreTypes ? 'filters-expanded' : ''}`}>
            <FilterButton type="all" active={!types.length} onClick={() => toggleType('all')}/>
            {[...primaryTypes, ...otherTypes.filter(t => moreTypes || types.includes(t))].map(t => <FilterButton key={t} type={t} active={types.includes(t)} onClick={() => toggleType(t)}/>)}
          </div>
        </div>
        <div className="catalog-toolbar">
          <label className="generation-select">Generation
            <select value={generationFilter} onChange={e => changeGeneration(e.target.value)}>
              <option value="all">All generations</option>
              {generations.map(([id, roman, region]) => <option key={id} value={id}>Gen {roman} · {region}</option>)}
            </select>
          </label>
          {view === 'explore' && <label className="evolution-toggle"><input type="checkbox" checked={includeEvolutions}
            onChange={e => { setIncludeEvolutions(e.target.checked); setPage(0); }}/> Include evolved forms</label>}
          <ViewPicker value={imageView} onChange={setImageView}/>
        </div>
        {visible.length ? <div className="card-grid">{visible.map(p => <Card key={`${p.id}-${imageView}`} item={p} initialView={imageView}
          favorite={favorites.includes(p.id)} onFavorite={() => toggleFavorite(p.id)} onOpen={mode => { setDetailView(mode); setSelected(p); }}/>)}</div> :
          <div className="empty-state"><Search size={30}/><h3>No Pokémon found</h3>
            <p>{view === 'favorites' && !favorites.length ? 'Save Pokémon with the heart button to build your collection.' : 'Try another search, clear filters, or include evolved forms.'}</p>
            {(query || types.length > 0 || generationFilter !== 'all') && <button onClick={resetFilters}>Clear search and filters</button>}
            {!includeEvolutions && view === 'explore' && <button onClick={() => { setIncludeEvolutions(true); setPage(0); }}>Include evolved forms</button>}
            <button onClick={() => { changeView('explore'); }}>Explore all Pokémon <ArrowRight size={15}/></button>
          </div>}
        {pageCount > 0 && <div className="pagination">
          <span>Showing {safePage * pageSize + 1}–{Math.min((safePage + 1) * pageSize, filtered.length)} of {filtered.length.toLocaleString()}</span>
          <div className="page-buttons">
            <button disabled={safePage === 0} onClick={() => goPage(safePage - 1)} aria-label="Previous page"><ArrowLeft size={16}/></button>
            {pages.map((p, i) => <React.Fragment key={p}>{i > 0 && p - pages[i - 1] > 1 && <span>…</span>}
              <button className={safePage === p ? 'current-page' : ''} onClick={() => goPage(p)} aria-current={safePage === p ? 'page' : undefined}>{p + 1}</button>
            </React.Fragment>)}
            <button disabled={safePage >= pageCount - 1} onClick={() => goPage(safePage + 1)} aria-label="Next page"><ArrowRight size={16}/></button>
          </div>
          <label>Per page <select value={pageSize} onChange={e => { setPerPage(Number(e.target.value)); setPage(0); }}>
            {[8, 16, 32, 10, 20, 50].filter(n => !lightweight || n <= 16).sort((a,b) => a-b).map(n => <option key={n} value={n}>{n}</option>)}
          </select></label>
        </div>}
      </section>
    </main>
    <footer className="site-footer"><Ball/> Pokédex Field Guide <a className="author-link" href="https://github.com/TAMOTO24" target="_blank" rel="noreferrer">Author · TAMOTO · GitHub ↗</a><span>Data & artwork · PokéAPI</span>
      <button className="back-top" onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior })}>
        <ArrowUp size={15}/> Back to top
      </button>
    </footer>
    {selected && <React.Suspense fallback={<div className="modal-backdrop" role="status"><div className="loading-dialog">Loading Pokémon details… <button onClick={closeDetails}>Close</button></div></div>}><Details item={selected} catalog={catalog} pokemonById={pokemonById} onSelect={setSelected} initialView={detailView} favorite={favorites.includes(selected.id)} onFavorite={() => toggleFavorite(selected.id)} onClose={closeDetails}/></React.Suspense>}
  </>;
}

export default function Main() { return <PerformanceProvider><Explorer/></PerformanceProvider>; }
