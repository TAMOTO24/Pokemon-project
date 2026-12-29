import React from 'react';
import { EnamelBadge } from './enamel-badge';
import { art, title } from './pokemon-ui';
import './assets/enamel-pin.css';

export function EnamelPin({ item, flat = false, interactive = false }) {
  return <div className={`enamel-pin ${interactive ? 'pin-interactive' : 'pin-preview'}`}>
    <EnamelBadge logo={art(item.id)} alt={interactive ? `${title(item.name)} enamel pin` : ''}
      mode={flat ? '2d' : '3d'} variant="original" finish="gold" seams={false}
      shadow={false} interactive={interactive} style={{ width: '100%' }}/>
  </div>;
}
