/* Boraí — monta o blog a partir dos textos em scripts/blog-fontes/<slug>/{pt,en,es}.md
   Rode:  node scripts/blog.js   (e depois node scripts/versionar.js)
   - Cada matéria: uma pasta com pt.md, en.md e es.md e uma linha na lista MATERIAS abaixo.
   - Gera blog.html (a lista, em /blog) e blog/<slug>.html (a matéria, em /blog/<slug>).
   - Markdown aceito: # título, *linha fina*, ## seção, parágrafo, "- " lista, **negrito**.
     Parágrafo que começa com aspas vira citação. */
const fs = require('fs');
const path = require('path');
const RAIZ = path.join(__dirname, '..');
const FONTES = path.join(__dirname, 'blog-fontes');

const MATERIAS = [
  {
    slug: 'concierge-que-so-cobra-quando-o-viajante-chega',
    data: '2026-12-18',
    capa: '/assets/blog/concierge-capa.webp',
    capaAlt: { pt: 'Vale da Serra da Mantiqueira, em Campos do Jordão (SP), com camadas de montanhas', en: 'The Mantiqueira mountain valley in Campos do Jordão (SP), with layers of hills', es: 'El valle de la Serra da Mantiqueira, en Campos do Jordão (SP), con capas de montañas' },
    partilha: '/assets/blog/concierge-partilha.jpg',
    categoria: { pt: 'Bastidores', en: 'Behind the scenes', es: 'Detrás de escena' },
    autor: 'Erling Sriubas',
    ordem: 99
  }
];
// As outras matérias se descrevem sozinhas: scripts/blog-fontes/<slug>/meta.json
// { ordem, data, categoria{pt,en,es}, autor?, capa{autor,licenca,fonte,alt{pt,en,es}} }.
// A capa fica em /assets/blog/<slug>-capa.webp e a imagem de partilha em /assets/blog/<slug>-partilha.jpg.
for (const slug of fs.readdirSync(FONTES)) {
  const mj = path.join(FONTES, slug, 'meta.json');
  if (!fs.existsSync(mj) || MATERIAS.some(m => m.slug === slug)) continue;
  const j = JSON.parse(fs.readFileSync(mj, 'utf8'));
  MATERIAS.push({ slug, data: j.data || '2026-12-18', ordem: j.ordem || 50, capa: '/assets/blog/' + slug + '-capa.webp', capaAlt: j.capa.alt, partilha: '/assets/blog/' + slug + '-partilha.jpg', categoria: j.categoria, autor: j.autor || 'Boraí', credito: j.capa.autor ? j.capa : null, cartao: j.cartao ? '/assets/blog/' + slug + '-cartao.webp' : '', cartaoPos: j.cartaoPos || '', galeria: j.galeria || [] });
}
MATERIAS.sort((a, b) => a.ordem - b.ordem);
const FOTO = { pt: 'Foto', en: 'Photo', es: 'Foto' };

const MESES = {
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
};
const T = {
  min: { pt: 'min de leitura', en: 'min read', es: 'min de lectura' },
  ler: { pt: 'Ler a matéria', en: 'Read the story', es: 'Leer la nota' },
  lang: { pt: 'pt-BR', en: 'en', es: 'es' }
};
const IDIOMAS = ['pt', 'en', 'es'];
/* anúncios discretos do app, com telas reais da 0.1.33 (o download ainda é "em breve") */
const anuncio = (img, k, t, d) => `<aside class="bl-anuncio sobe" aria-label="Boraí">
  <span class="bl-an-cel"><img src="/assets/app/${img}" alt="" width="540" height="1170" loading="lazy" decoding="async" data-paralaxe="-0.06"></span>
  <span class="bl-an-txt"><span class="bl-an-selo">Boraí app</span><b data-t="blog.${k}T">${t}</b><span data-t="blog.${k}D">${d}</span><a class="bl-an-btn" href="/#baixar" data-t="blog.anB">App em breve</a></span>
</aside>`;
const ANUNCIO = {
  plano: anuncio('h2-plano-0133.webp', 'an1', 'O fim de semana inteiro, montado em segundos.', 'Conte o que você quer viver e o concierge monta onde ficar, onde comer e o que fazer. Grátis para quem viaja.'),
  qr: anuncio('h4-qr-0133.webp', 'an2', 'Chegou? Mostre o QR e pronto.', 'Cada reserva vira um QR Code no app. Na porta do lugar, um toque e a visita está comprovada.')
};
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inline = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/\*(.+?)\*/g, '<em>$1</em>');
function data(iso, l) {
  const [a, m, d] = iso.split('-').map(Number);
  if (l === 'en') return `${MESES.en[m - 1]} ${d}, ${a}`;
  return `${d} de ${MESES[l][m - 1]} de ${a}`;
}

function ler(slug, l) {
  const linhas = fs.readFileSync(path.join(FONTES, slug, l + '.md'), 'utf8').replace(/\r/g, '').split('\n');
  let titulo = '', fina = '', corpo = [], lista = null, palavras = 0;
  const fechaLista = () => { if (lista) { corpo.push('<ul>' + lista.join('') + '</ul>'); lista = null; } };
  for (const ln of linhas) {
    const t = ln.trim();
    if (!t || t === '— appborai.com') { fechaLista(); continue; }
    palavras += t.split(/\s+/).length;
    if (t.startsWith('# ')) { titulo = t.slice(2); continue; }
    if (!fina && /^\*[^*].*\*$/.test(t)) { fina = t.slice(1, -1); continue; }
    if (t.startsWith('## ')) { fechaLista(); corpo.push(`<h2>${inline(t.slice(3))}</h2>`); continue; }
    if (t.startsWith('- ')) { (lista = lista || []).push(`<li>${inline(t.slice(2))}</li>`); continue; }
    fechaLista();
    if (/^["“]/.test(t)) {
      const m = /^["“](.+?)["”],?\s*(.*)$/.exec(t);
      if (m) { corpo.push(`<blockquote class="bl-citacao"><p>“${inline(m[1].replace(/,$/, ""))}”</p><footer>— ${inline(m[2].replace(/^(afirma|says|afirma)\s+/i, '').replace(/\.$/, ''))}</footer></blockquote>`); continue; }
    }
    corpo.push(`<p>${inline(t)}</p>`);
  }
  fechaLista();
  const h2 = corpo.map((c, i) => c.startsWith('<h2>') ? i : -1).filter(i => i >= 0);
  if (h2.length >= 4) corpo.splice(h2[h2.length - 1], 0, ANUNCIO.qr);
  if (h2.length >= 2) corpo.splice(h2[1], 0, ANUNCIO.plano);
  return { titulo, fina, corpo: corpo.join('\n'), minutos: Math.max(1, Math.round(palavras / 220)) };
}

const CABECA = (o) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<script>document.documentElement.classList.add("js");try{if(matchMedia("(prefers-reduced-motion: reduce)").matches||/[?&]calmo=1/.test(location.search))document.documentElement.classList.add("calmo")}catch(e){}</script>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.titulo)}</title>
<meta name="description" content="${esc(o.descricao)}">
<link rel="canonical" href="https://appborai.com${o.url}">
<meta property="og:type" content="${o.tipo}">
<meta property="og:site_name" content="Boraí">
<meta property="og:locale" content="pt_BR">
<meta property="og:title" content="${esc(o.ogTitulo || o.titulo)}">
<meta property="og:description" content="${esc(o.descricao)}">
<meta property="og:url" content="https://appborai.com${o.url}">
<meta property="og:image" content="https://appborai.com${o.imagem}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(o.imagemAlt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://appborai.com${o.imagem}">
${o.extra || ''}<link rel="icon" href="/favicon.svg?v=4" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/marca/borai-icone.png?v=3">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/borai.css">
<script>window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body class="blog-pagina">
<header class="topo-site" id="topo">
  <div class="caixa">
    <a href="/" class="marca" aria-label="Boraí"><img src="/assets/marca/borai-logo.svg?v=2" alt="" width="96" height="32"></a>
    <nav class="menu" aria-label="Seções">
      <a href="/" data-t="doc.inicio">Início</a>
      <a href="/blog" data-t="blog.nav"${o.tipo === 'website' ? ' aria-current="page"' : ''}>Blog</a>
      <a href="/cidade" data-t="cid.rod">Cidades</a>
    </nav>
    <div class="topo-acoes">
      <div class="idiomas" role="group" aria-label="Idioma / Language / Idioma">
        <span class="pilula" aria-hidden="true"></span>
        <button type="button" data-idioma-btn="pt" aria-pressed="true" lang="pt-BR">pt</button>
        <button type="button" data-idioma-btn="en" aria-pressed="false" lang="en">en</button>
        <button type="button" data-idioma-btn="es" aria-pressed="false" lang="es">es</button>
      </div>
      <a href="/parceiro" class="btn-topo btn-topo-tinta" data-t="pa.nav">Torne-se parceiro</a>
    </div>
  </div>
</header>
`;

const RODAPE = (titulos) => `
<footer class="rodape">
  <div class="caixa">
    <div><a href="/" class="marca" aria-label="Boraí"><img src="/assets/marca/borai-logo.svg?v=2" alt="" width="96" height="32"></a><p class="frase" data-t="rod.frase">Boraí, seu concierge pessoal.</p></div>
    <div><h4 data-t="rod.legal">Seus dados</h4><ul><li><a href="/privacidade" data-t="rod.priv">Política de Privacidade</a></li><li><a href="/termos" data-t="rod.termos">Termos de Uso</a></li><li><a href="/exclusao-de-dados" data-t="rod.excl">Exclusão de conta e dados</a></li></ul></div>
    <div><h4 data-t="rod.fale">Fale com a gente</h4><ul><li><a href="mailto:privacidade@apptagged.com" data-t="rod.contato">Contato</a></li><li><a href="/blog" data-t="blog.nav">Blog</a></li><li><a href="/cidade" data-t="cid.rod">Cidades</a></li><li><a href="/parceiro" data-t="pa.nav">Torne-se parceiro</a></li><li><a href="https://tisunami.com" rel="noopener" data-t="rod.tis">Um produto T.I.Sunami</a></li></ul></div>
    <div class="base"><span>© 2026 T.I.Sunami</span></div>
  </div>
</footer>
<script>
/* o título da aba acompanha o idioma escolhido */
(function () {
  var t = ${JSON.stringify(titulos)}, h = document.documentElement;
  function p() { var l = h.getAttribute('data-idioma') || 'pt'; if (t[l]) document.title = t[l]; }
  new MutationObserver(p).observe(h, { attributes: true, attributeFilter: ['data-idioma'] }); p();
})();
</script>
<script>
/* parallax leve: [data-paralaxe] anda mais devagar (ou ao contrário) que a página. No modo calmo, tudo fica parado. */
(function () {
  if (document.documentElement.classList.contains('calmo')) return;
  var els = [].slice.call(document.querySelectorAll('[data-paralaxe]')), pedido = false;
  function mover() {
    pedido = false; var vh = innerHeight;
    els.forEach(function (e) { var r = e.parentNode.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      e.style.translate = '0 ' + ((r.top + r.height / 2 - vh / 2) * -parseFloat(e.getAttribute('data-paralaxe'))).toFixed(1) + 'px'; });
  }
  addEventListener('scroll', function () { if (!pedido) { pedido = true; requestAnimationFrame(mover); } }, { passive: true });
  addEventListener('resize', mover); mover();
})();
</script>
<script src="/js/textos/en.js"></script>
<script src="/js/textos/es.js"></script>
<script src="/js/borai.js"></script>
</body>
</html>
`;

const textos = MATERIAS.map(m => ({ m, t: Object.fromEntries(IDIOMAS.map(l => [l, ler(m.slug, l)])) }));

// ---------- página de cada matéria ----------
for (const { m, t } of textos) {
  const SUF = { pt: 'Blog do Boraí', en: 'Boraí Blog', es: 'Blog de Boraí' };
  const titulos = Object.fromEntries(IDIOMAS.map(l => [l, `${t[l].titulo} — ${SUF[l]}`]));
  const ld = { '@context': 'https://schema.org', '@type': 'BlogPosting', headline: t.pt.titulo, description: t.pt.fina, image: ['https://appborai.com' + m.partilha, 'https://appborai.com' + m.capa], datePublished: m.data, dateModified: m.data, inLanguage: 'pt-BR', author: m.autor === 'Boraí' ? { '@type': 'Organization', name: 'Boraí' } : { '@type': 'Person', name: m.autor }, publisher: { '@type': 'Organization', name: 'Boraí', logo: { '@type': 'ImageObject', url: 'https://appborai.com/assets/marca/borai-icone.png' } }, mainEntityOfPage: 'https://appborai.com/blog/' + m.slug };
  let h = CABECA({ titulo: titulos.pt, ogTitulo: t.pt.titulo, descricao: t.pt.fina, url: '/blog/' + m.slug, tipo: 'article', imagem: m.partilha, imagemAlt: t.pt.titulo, extra: `<meta property="article:published_time" content="${m.data}">\n<script type="application/ld+json">${JSON.stringify(ld)}</script>\n` });
  h += `<div class="bl-progresso" aria-hidden="true"><i></i></div>
<main class="bl-materia">
  <section class="bl-capa">
    <img class="bl-capa-img" data-paralaxe="0.22" src="${m.capa}" alt="" width="1400" height="788" fetchpriority="high" decoding="async">
    <div class="caixa bl-capa-txt">
${IDIOMAS.map(l => `      <div data-lang="${l}" lang="${T.lang[l]}">
        <a class="bl-volta" href="/blog">← Blog</a>
        <span class="bl-cat">${esc(m.categoria[l])}</span>
        <h1>${inline(t[l].titulo)}</h1>
        <p class="bl-fina">${inline(t[l].fina)}</p>
        <p class="bl-meta"><time datetime="${m.data}">${data(m.data, l)}</time> · ${t[l].minutos} ${T.min[l]}</p>
      </div>`).join('\n')}
    </div>
${m.credito ? IDIOMAS.map(l => `    <a class="bl-cred" data-lang="${l}" href="${esc(m.credito.fonte)}" rel="noopener license" target="_blank">${FOTO[l]}: ${esc(m.credito.autor)} · ${esc(m.credito.licenca)}</a>`).join('\n') + '\n' : ''}  </section>
  <article class="bl-corpo">
${IDIOMAS.map(l => `    <div data-lang="${l}" lang="${T.lang[l]}">
${t[l].corpo}
    </div>`).join('\n')}
  </article>
${m.galeria && m.galeria.length ? `  <section class="bl-galeria caixa" aria-label="Fotos">
${m.galeria.map((g, i) => `    <figure class="bl-gal-item${i === 0 && m.galeria.length % 2 === 1 ? ' grande' : ''}"><img src="/assets/blog/${m.slug}-g${i + 1}.webp" alt="${esc(g.alt.pt)}" loading="lazy" decoding="async" data-alt-en="${esc(g.alt.en)}" data-alt-es="${esc(g.alt.es)}"><figcaption>${IDIOMAS.map(l => `<span data-lang="${l}">${esc(g.legenda ? g.legenda[l] : '')}</span>`).join('')}<a href="${esc(g.fonte)}" rel="noopener license" target="_blank">${esc(g.autor)} · ${esc(g.licenca)}</a></figcaption></figure>`).join('\n')}
  </section>
` : ''}  <aside class="bl-fim caixa">
    <div class="bl-fim-cartao">
      <img src="/assets/marca/borai-icone.svg" alt="" width="56" height="56">
      <div>
        <h2 data-t="blog.ctaT">Já decidiu o que vai viver hoje?</h2>
        <p data-t="blog.ctaD">Conheça o concierge do Boraí ou coloque o seu negócio nele.</p>
      </div>
      <div class="bl-fim-btns"><a class="btn btn-mare" href="/" data-t="blog.ctaB1">Conhecer o Boraí</a><a class="btn bl-btn-claro" href="/parceiro" data-t="pa.nav">Torne-se parceiro</a></div>
    </div>
    <a class="bl-todas" href="/blog" data-t="blog.todas">Ver todas as matérias</a>
  </aside>
</main>
`;
  h += RODAPE(titulos);
  fs.mkdirSync(path.join(RAIZ, 'blog'), { recursive: true });
  fs.writeFileSync(path.join(RAIZ, 'blog', m.slug + '.html'), h);
}

// ---------- lista em /blog ----------
{
  const titulos = { pt: 'Blog do Boraí — viagens, pousadas e restaurantes', en: 'Boraí Blog — trips, inns and restaurants', es: 'Blog de Boraí — viajes, posadas y restaurantes' };
  const desc = 'Histórias de viagem, pousadas e restaurantes, e os bastidores do Boraí, o concierge de viagem que só cobra quando o viajante chega.';
  const p = textos[0];
  let h = CABECA({ titulo: titulos.pt, descricao: desc, url: '/blog', tipo: 'website', imagem: p.m.partilha, imagemAlt: 'Blog do Boraí' });
  h += `<main class="bl-lista">
  <div class="aurora" aria-hidden="true"><span class="a1"></span><span class="a2"></span><span class="a3"></span></div>
  <div class="caixa">
    <header class="bl-lista-cab sobe">
      <span class="rotulo"><i></i><span data-t="blog.rotulo">Blog do Boraí</span></span>
      <h1 data-t="blog.titulo">Histórias de quem viaja e de quem recebe.</h1>
      <p data-t="blog.texto">Experiências de viagem, pousadas e restaurantes, contadas de perto. E os bastidores de como o Boraí nasceu.</p>
    </header>
${textos.map(({ m, t }, i) => `    <a class="bl-cartao${i === 0 ? ' destaque' : ''} sobe" href="/blog/${m.slug}">
      <span class="bl-cartao-img"><img data-paralaxe="0.08" src="${m.cartao || m.capa}"${m.cartaoPos ? ` style="object-position:${m.cartaoPos}"` : ""} alt="" width="1400" height="788" loading="${i === 0 ? 'eager' : 'lazy'}" decoding="async"></span>
${IDIOMAS.map(l => `      <span class="bl-cartao-txt" data-lang="${l}" lang="${T.lang[l]}">
        <span class="bl-cat">${esc(m.categoria[l])}</span>
        <span class="bl-cartao-t">${inline(t[l].titulo)}</span>
        <span class="bl-cartao-d">${inline(t[l].fina)}</span>
        <span class="bl-meta"><time datetime="${m.data}">${data(m.data, l)}</time> · ${t[l].minutos} ${T.min[l]}</span>
        <span class="bl-ler">${T.ler[l]} <span aria-hidden="true">→</span></span>
      </span>`).join('\n')}
    </a>`).join('\n')}
    <section class="bl-faixa sobe" aria-label="Boraí">
      <div class="bl-faixa-txt"><span class="bl-an-selo">Boraí app</span><h2 data-t="blog.faixaT">Leu e deu vontade? O concierge monta a viagem.</h2><p data-t="blog.faixaD">Onde ficar, onde comer e o que fazer, com horário, preço e o caminho pronto. Tudo na sua agenda, com um QR para cada reserva.</p><a class="btn btn-mare" href="/#baixar" data-t="blog.anB">App em breve</a></div>
      <div class="bl-faixa-cels" aria-hidden="true"><img src="/assets/app/h1-inicio-0133.webp" alt="" width="540" height="1170" loading="lazy" data-paralaxe="0.1"><img src="/assets/app/h2-plano-0133.webp" alt="" width="540" height="1170" loading="lazy" data-paralaxe="-0.06"><img src="/assets/app/h4-qr-0133.webp" alt="" width="540" height="1170" loading="lazy" data-paralaxe="0.14"></div>
    </section>
  </div>
</main>
`;
  h += RODAPE(titulos);
  fs.writeFileSync(path.join(RAIZ, 'blog.html'), h);
}
console.log('blog.html + ' + MATERIAS.map(m => 'blog/' + m.slug + '.html').join(', '));
