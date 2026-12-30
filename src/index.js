import React from 'react';
import ReactDOM from 'react-dom/client';
import Main from './components/main';
import './components/assets/global.css';
import './components/assets/mobile.css';
import './components/assets/image-loading.css';
import './components/assets/battle-snapshot.css';
import './components/assets/performance.css';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<Main />);
