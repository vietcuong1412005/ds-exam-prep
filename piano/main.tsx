import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PianoApp } from './PianoApp';
import './piano.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PianoApp />
  </StrictMode>
);
