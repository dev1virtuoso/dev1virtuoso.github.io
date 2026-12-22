import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import '@fontsource-variable/geist';
import '@fontsource-variable/geist-mono';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './styles/global.css';
import './styles/home.css';
import './styles/projects.css';
import App from './App';
import { UiProvider } from './lib/ui';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <UiProvider>
      <HashRouter>
        <App />
      </HashRouter>
    </UiProvider>
  </StrictMode>,
);
