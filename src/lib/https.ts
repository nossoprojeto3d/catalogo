import { ehLocal } from '../painel/local';

// Loja com domínio próprio aberta por http:// (GitHub Pages com "Enforce HTTPS" desligado, ou o
// certificado ainda saindo): leva para https://. Sem isso o login do painel não funciona.
export function irParaHttps(endereco: Location = location) {
  if (endereco.protocol === 'http:' && !ehLocal(endereco.hostname)) endereco.replace(endereco.href.replace(/^http:/, 'https:'));
}
