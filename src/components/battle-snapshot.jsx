import React from 'react';
import { Activity, Sparkles, TrendingUp } from 'lucide-react';
import extraData from '../pokemon-extra.json';
import { title } from './pokemon-ui';
import FadeImage from './fade-image';
import matchups from '../type-matchups.json';

const statLabels = {
  hp: 'HP', attack: 'Attack', defense: 'Defense',
  'special-attack': 'Sp. Attack', 'special-defense': 'Sp. Defense', speed: 'Speed'
};
const statShort = { hp: 'HP', attack: 'ATK', defense: 'DEF', 'special-attack': 'SpA', 'special-defense': 'SpD', speed: 'SPD' };
const sprite = id => `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;

export function PixelPokemon({ id, className = '' }) {
  return <FadeImage className={`pixel-pokemon ${className}`} src={sprite(id)} alt="" loading="lazy"/>;
}
export function CardInsights({ item }) {
  const abilities = extraData.extra[item.id]?.abilities || item.abilities.map(name => ({ name }));
  const total = item.stats.reduce((sum, s) => sum + s.value, 0);
  return <div className="card-insights">
    <div className="card-abilities"><span className="insight-label"><Sparkles size={13}/> Abilities</span>
      <div>{abilities.map(a => <span className="ability-tag" key={a.name}>{title(a.name)}{a.hidden ? ' · Hidden' : ''}</span>)}</div>
    </div>
    <div className="card-stat-heading"><span className="insight-label"><Activity size={13}/> Base stats</span><b>Total {total}</b></div>
    <div className="mini-stats">{item.stats.map(s => <div className="mini-stat" key={s.name} title={statLabels[s.name] || title(s.name)}>
      <span>{statShort[s.name] || title(s.name)}</span><i><b style={{ width: `${Math.min(s.value / 180 * 100,100)}%` }}/></i><strong>{s.value}</strong>
    </div>)}</div>
  </div>;
}
export function BattleReadout({ item }) {
  const sorted = [...item.stats].sort((a,b) => b.value - a.value);
  const values = Object.fromEntries(item.stats.map(s => [s.name,s.value]));
  const offense = values.attack === values['special-attack'] ? 'Balanced' :
    values.attack > values['special-attack'] ? 'Physical' : 'Special';
  const effort = extraData.extra[item.id]?.effort || [];
  return <section className="detail-panel battle-readout">
    <h3><TrendingUp size={17}/> Battle & training overview</h3>
    <div className="battle-facts">
      <div><span>Highest base stat</span><strong>{statLabels[sorted[0]?.name] || '—'} · {sorted[0]?.value ?? '—'}</strong></div>
      <div><span>Offensive tendency</span><strong>{offense}</strong></div>
      <div><span>Speed</span><strong>{values.speed ?? '—'}</strong></div>
      <div><span>EV yield</span><strong>{effort.map(e => `${e.value} ${statLabels[e.name] || title(e.name)}`).join(', ') || 'No data'}</strong></div>
    </div>
    <div className="stab-guide"><strong>Same-type attack coverage</strong>
      {item.types.map(type => {
        const targets = Object.entries(matchups).filter(([, relation]) => relation.double.includes(type)).map(([target]) => title(target));
        return <p key={type}><b>{title(type)}</b> moves are super effective against single-type {targets.join(', ') || 'no types'}.</p>;
      })}
    </div>
    <p className="detail-muted">Base stats are species values. Nature, level, IVs, EVs, moves and abilities also affect battle performance.</p>
  </section>;
}
