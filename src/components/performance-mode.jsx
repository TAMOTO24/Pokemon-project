import React, { createContext, useContext, useEffect, useState } from 'react';
import { Gauge } from 'lucide-react';

const PerformanceContext = createContext({ lightweight: false, scrollBehavior: 'smooth' });
const storageKey = 'pokedex-performance';
const modes = ['auto', 'low', 'full'];
const reducedQuery = '(prefers-reduced-motion: reduce)';
function readMode() {
  try {
    const mode = localStorage.getItem(storageKey);
    return modes.includes(mode) ? mode : 'auto';
  } catch { return 'auto'; }
}
function deviceSignals() {
  const nav = typeof navigator === 'undefined' ? {} : navigator;
  return {
    limited: (typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4) ||
      (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4) ||
      Boolean(nav.connection?.saveData),
    reduced: Boolean(window.matchMedia?.(reducedQuery).matches)
  };
}
export function PerformanceProvider({ children }) {
  const [mode, setMode] = useState(readMode);
  const [signals, setSignals] = useState(deviceSignals);
  useEffect(() => {
    const media = window.matchMedia?.(reducedQuery);
    const connection = navigator.connection;
    const update = () => setSignals(deviceSignals());
    media?.addEventListener?.('change', update);
    connection?.addEventListener?.('change', update);
    return () => {
      media?.removeEventListener?.('change', update);
      connection?.removeEventListener?.('change', update);
    };
  }, []);
  const changeMode = value => {
    if (!modes.includes(value)) return;
    setMode(value);
    try { localStorage.setItem(storageKey, value); } catch {}
  };
  const lightweight = mode === 'low' || (mode === 'auto' && signals.limited);
  const reduceMotion = lightweight || signals.reduced;
  return <PerformanceContext.Provider value={{ mode, changeMode, lightweight, reduceMotion,
    scrollBehavior: reduceMotion ? 'auto' : 'smooth' }}>
    <div className="performance-root" data-performance={lightweight ? 'low' : 'full'}
      data-reduced-motion={reduceMotion ? 'true' : 'false'}>{children}</div>
  </PerformanceContext.Provider>;
}
export const usePerformance = () => useContext(PerformanceContext);
export function PerformanceControl() {
  const { mode, changeMode, lightweight } = usePerformance();
  return <label className="performance-control" title="Choose how much visual detail and motion to use">
    <Gauge size={15} aria-hidden="true"/>
    <span className="performance-label">Performance</span>
    <select aria-label="Performance mode" value={mode} onChange={e => changeMode(e.target.value)}>
      <option value="auto">Auto</option>
      <option value="low">Low power</option>
      <option value="full">Full effects</option>
    </select>
    <span className="sr-only" role="status">{lightweight ? 'Low power effects enabled' : 'Standard effects enabled'}</span>
  </label>;
}
