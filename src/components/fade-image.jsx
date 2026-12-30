import React, { useState } from 'react';

export default function FadeImage({ src, alt = '', className = '', onLoad, onError, ...props }) {
  const [settled, setSettled] = useState('');
  const loaded = settled === src;
  return <img decoding="async" {...props} src={src} alt={alt} className={`fade-image ${loaded ? 'image-loaded' : 'image-loading'} ${className}`}
    onLoad={event => { setSettled(src); onLoad?.(event); }}
    onError={event => { setSettled(src); onError?.(event); }}/>;
}
