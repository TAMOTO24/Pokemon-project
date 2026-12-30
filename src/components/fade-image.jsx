import React, { useState } from 'react';

export default function FadeImage({ src, className = '', onLoad, onError, ...props }) {
  const [settled, setSettled] = useState('');
  const loaded = settled === src;
  return <img {...props} src={src} className={`fade-image ${loaded ? 'image-loaded' : 'image-loading'} ${className}`}
    onLoad={event => { setSettled(src); onLoad?.(event); }}
    onError={event => { setSettled(src); onError?.(event); }}/>;
}
