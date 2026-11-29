/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { pluginCompartilhar } from './scripts/plugin-compartilhar.ts';
import { pluginFotos } from './scripts/plugin-fotos.ts';
import { pluginLoja } from './scripts/plugin-loja.ts';

// GitHub Pages publica em https://nossoprojeto3d.com.br/catalogo/. As outras lojas usam este
// mesmo código, montado pelo repositório de dados delas com BASE=/<loja>/ e VITE_LOJA=<loja>.
const BASE = process.env.BASE || '/catalogo/';

export default defineConfig({
  base: BASE,
  plugins: [react(), tailwindcss(), pluginFotos(), pluginCompartilhar(BASE), pluginLoja(BASE)],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1200,
    // O painel é uma página à parte: o cliente não baixa o código dele.
    rollupOptions: { input: { main: 'index.html', painel: 'painel/index.html' } },
  },
  // Libera links temporários do túnel do Cloudflare (cloudflared tunnel --url http://localhost:5181).
  preview: { allowedHosts: ['.trycloudflare.com'] },
  test: { environment: 'node' },
});
