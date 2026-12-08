import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import { Painel } from './Painel';
import { Portao } from './Portao';
import { irParaHttps } from '../lib/https';
import '../styles.css';

irParaHttps();

// Demonstração local (npm run dev:demo): o painel grava no navegador, não no GitHub.
if (import.meta.env.VITE_DEMO) (await import('../demo')).instalarGithubFalso();

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    {/* A demonstração não usa login: o painel abre direto. */}
    {import.meta.env.VITE_DEMO ? <Painel /> : <Portao />}
    <Toaster position="top-center" />
  </StrictMode>,
);
