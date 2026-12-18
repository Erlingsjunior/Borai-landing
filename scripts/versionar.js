/* Boraí — carimba CSS e JS com o conteúdo no nome (borai.3f9a1c2d4e.css).
   Rode antes de cada commit que mexe em css/ ou js/:  node scripts/versionar.js
   - Edite sempre os originais: css/borai.css, js/borai.js, js/textos/en.js, js/textos/es.js.
   - O script cria a cópia carimbada, apaga as cópias antigas e troca as referências nas páginas.
   - Arquivo carimbado nunca muda: a Vercel o guarda por 1 ano (immutable). Uma página nova nunca
     encontra CSS velho, porque o nome do CSS novo só existe na publicação nova. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const RAIZ = path.join(__dirname, '..');
const ARQUIVOS = ['css/borai.css', 'js/borai.js', 'js/textos/en.js', 'js/textos/es.js'];
const PAGINAS = fs.readdirSync(RAIZ).filter(f => f.endsWith('.html'))
  .concat(fs.existsSync(path.join(RAIZ, 'blog')) ? fs.readdirSync(path.join(RAIZ, 'blog')).filter(f => f.endsWith('.html')).map(f => 'blog/' + f) : []);
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const novos = {};
for (const rel of ARQUIVOS) {
  const abs = path.join(RAIZ, rel);
  const dados = fs.readFileSync(abs);
  const carimbo = crypto.createHash('sha256').update(dados).digest('hex').slice(0, 10);
  const ext = path.extname(rel), base = rel.slice(0, -ext.length);
  const nome = `${base}.${carimbo}${ext}`;
  const dir = path.dirname(abs), raiz = path.basename(base);
  for (const f of fs.readdirSync(dir)) {
    if (new RegExp(`^${esc(raiz)}\\.[0-9a-f]{10}${esc(ext)}$`).test(f) && f !== path.basename(nome)) fs.unlinkSync(path.join(dir, f));
  }
  fs.writeFileSync(path.join(RAIZ, nome), dados);
  novos[rel] = { base, ext, nome };
}
for (const p of PAGINAS) {
  const abs = path.join(RAIZ, p);
  let html = fs.readFileSync(abs, 'utf8'), antes = html;
  for (const rel of ARQUIVOS) {
    const { base, ext, nome } = novos[rel];
    html = html.replace(new RegExp(`/${esc(base)}(?:\\.[0-9a-f]{10})?${esc(ext)}(?:\\?v=\\d+)?`, 'g'), '/' + nome);
  }
  if (html !== antes) fs.writeFileSync(abs, html);
}
console.log(Object.values(novos).map(n => n.nome).join('\n'));
