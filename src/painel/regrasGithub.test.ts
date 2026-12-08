import { describe, expect, it } from 'vitest';
import { arvorePermitida, blobPermitido } from '../../supabase/functions/catalogo-github/regras';

const sha = 'a'.repeat(40);
const item = (path: string, extra = {}) => ({ tree: [{ path, mode: '100644', type: 'blob', sha, ...extra }] });
const b64 = (t: string) => ({ content: btoa(t), encoding: 'base64' });

describe('arquivos que a função grava no repositório da loja', () => {
  it('aceita o que o painel grava', () => {
    for (const p of ['public/catalogo.json', 'public/imagens/KID-01.jpg', 'public/marca/logo-abc.svg', 'public/marca/icone-x.png'])
      expect(arvorePermitida(item(p))).toBe(true);
    expect(arvorePermitida(item('public/imagens/KID-01.jpg', { sha: null }))).toBe(true);
  });
  it('recusa página, rotina, caminho fora e conteúdo direto', () => {
    for (const p of ['public/x.html', 'public/imagens/a.svg', '.github/workflows/publicar.yml', 'public/imagens/../x.jpg', 'public/index.js'])
      expect(arvorePermitida(item(p))).toBe(false);
    expect(arvorePermitida(item('public/marca/a.svg', { mode: '120000' }))).toBe(false);
    expect(arvorePermitida(item('public/marca/a.svg', { content: '<svg/>' }))).toBe(false);
    expect(arvorePermitida({ tree: [] })).toBe(false);
  });
  it('recusa SVG com código, em qualquer codificação', () => {
    expect(blobPermitido(b64('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>'))).toBe(true);
    expect(blobPermitido({ content: '{"categorias":[]}', encoding: 'utf-8' })).toBe(true);
    expect(blobPermitido(b64('\xFF\xD8\xFF<script'))).toBe(true); // JPEG não é lido
    for (const t of ['<svg><script>x</script></svg>', '<svg onload="x()"/>', '<svg><x:script xmlns:x="s"/></svg>', '  <svg><a href="javascript:x"/></svg>'])
      expect(blobPermitido(b64(t))).toBe(false);
    const utf16 = '\xFF\xFE' + [...'<svg onload="x()"/>'].map((c) => c + '\0').join('');
    expect(blobPermitido(b64(utf16))).toBe(false);
    expect(blobPermitido({ content: '<svg onload=1>', encoding: 'utf-8' })).toBe(false);
  });
});
