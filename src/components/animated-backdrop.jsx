import React from 'react';
import { LazyMotion, MotionConfig, m } from 'motion/react';
import { usePerformance } from './performance-mode';

const loadFeatures = () => import('./motion-features').then(module => module.default);
export function AnimatedBackdrop({ children, onMouseDown }) {
  const { reduceMotion } = usePerformance();
  if (reduceMotion) return <div className="modal-backdrop" onMouseDown={onMouseDown}>{children}</div>;
  return <LazyMotion features={loadFeatures} strict>
    <MotionConfig reducedMotion="user">
      <m.div className="modal-backdrop" onMouseDown={onMouseDown}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .18 }}>
        {children}
      </m.div>
    </MotionConfig>
  </LazyMotion>;
}
