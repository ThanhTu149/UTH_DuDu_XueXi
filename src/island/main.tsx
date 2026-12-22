import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/be-vietnam-pro/400.css';
import '@fontsource/be-vietnam-pro/500.css';
import '@fontsource/be-vietnam-pro/600.css';
import '@fontsource/be-vietnam-pro/700.css';
import '@fontsource/be-vietnam-pro/800.css';
import './island.css';
import IslandApp from './IslandApp';

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <IslandApp />
  </StrictMode>,
);
