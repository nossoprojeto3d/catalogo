import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { aplicarMarcaLembrada } from './lib/marca';
import { irParaHttps } from './lib/https';
import './styles.css';

irParaHttps();
aplicarMarcaLembrada();

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
