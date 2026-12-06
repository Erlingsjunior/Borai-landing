/* Boraí — landing. Sem bibliotecas. */
(function () {
  'use strict';
  var doc = document.documentElement;
  // movimento reduzido: a classe vem do <head> (sistema ou ?calmo=1)
  var calmo = doc.classList.contains('calmo') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var toqueFino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------------- idioma (sem recarregar) ---------------- */
  var TEXTOS = window.BORAI_TEXTOS || {};
  var original = {};           // o português vem do próprio HTML
  var CHAVE = 'borai-idioma';
  var LANG_HTML = { pt: 'pt-BR', en: 'en', es: 'es' };

  function guardarOriginal() {
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var k = el.getAttribute('data-t');
      if (!(k in original)) original[k] = el.textContent;
    });
    document.querySelectorAll('[data-t-html]').forEach(function (el) {
      var k = el.getAttribute('data-t-html');
      if (!(k in original)) original[k] = el.innerHTML;
    });
    document.querySelectorAll('[data-t-attr]').forEach(function (el) {
      el.getAttribute('data-t-attr').split(';').forEach(function (par) {
        var p = par.split(':'); if (!(p[1] in original)) original[p[1]] = el.getAttribute(p[0]);
      });
    });
  }
  function texto(k, idioma) {
    if (idioma !== 'pt' && TEXTOS[idioma] && TEXTOS[idioma][k] != null) return TEXTOS[idioma][k];
    return original[k];
  }
  function aplicarIdioma(idioma, guardar) {
    if (!LANG_HTML[idioma]) idioma = 'pt';
    document.querySelectorAll('[data-t]').forEach(function (el) {
      var v = texto(el.getAttribute('data-t'), idioma); if (v != null) el.textContent = v;
    });
    document.querySelectorAll('[data-t-html]').forEach(function (el) {
      var v = texto(el.getAttribute('data-t-html'), idioma); if (v != null) el.innerHTML = v;
    });
    document.querySelectorAll('[data-t-attr]').forEach(function (el) {
      el.getAttribute('data-t-attr').split(';').forEach(function (par) {
        var p = par.split(':'); var v = texto(p[1], idioma); if (v != null) el.setAttribute(p[0], v);
      });
    });
    doc.lang = LANG_HTML[idioma];
    doc.setAttribute('data-idioma', idioma);
    document.querySelectorAll('[data-idioma-btn]').forEach(function (b) {
      b.setAttribute('aria-pressed', b.getAttribute('data-idioma-btn') === idioma ? 'true' : 'false');
    });
    moverPilulaIdioma();
    moverPilulaAbas();
    quebrarFrases();
    montarGira();
    if (guardar) { try { localStorage.setItem(CHAVE, idioma); } catch (e) {} }
  }
  function moverPilulaIdioma() {
    var g = document.querySelector('.idiomas'); if (!g) return;
    var b = g.querySelector('[aria-pressed="true"]'), p = g.querySelector('.pilula');
    if (!b || !p) return;
    p.style.width = b.offsetWidth + 'px';
    p.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)';
  }
  function idiomaInicial() {
    var q = new URLSearchParams(location.search).get('lang');
    if (q && LANG_HTML[q]) return q;
    try { var s = localStorage.getItem(CHAVE); if (s && LANG_HTML[s]) return s; } catch (e) {}
    var n = (navigator.language || 'pt').slice(0, 2).toLowerCase();
    return (n === 'en' || n === 'es') ? n : 'pt';
  }
  guardarOriginal();
  document.querySelectorAll('[data-idioma-btn]').forEach(function (b) {
    b.addEventListener('click', function () { aplicarIdioma(b.getAttribute('data-idioma-btn'), true); });
  });

  /* ---------------- frases do mosaico: uma palavra de cada vez ---------------- */
  // Cada palavra vira <span class="pw"> com --w (ordem). O CSS faz o resto quando o cartão ganha .visivel;
  // nada espera fim de transição, e no modo calmo as palavras já aparecem prontas.
  function quebrarFrases() {
    document.querySelectorAll('.frase-txt').forEach(function (el) {
      var n = 0, partes = [];
      Array.prototype.slice.call(el.childNodes).forEach(function (no) {
        if (no.nodeType === 3) {
          no.textContent.split(/(\s+)/).forEach(function (t) {
            if (!t) return;
            if (/^\s+$/.test(t)) { partes.push(document.createTextNode(t)); return; }
            var s = document.createElement('span'); s.className = 'pw'; s.style.setProperty('--w', n++); s.textContent = t; partes.push(s);
          });
        } else if (no.nodeType === 1) {
          if (!no.classList.contains('pw')) { no.classList.add('pw'); no.style.setProperty('--w', n++); } partes.push(no);
        }
      });
      el.textContent = '';
      partes.forEach(function (p) { el.appendChild(p); });
    });
  }
  quebrarFrases();

  /* ---------------- título do topo: o verbo que se troca ---------------- */
  // As palavras ficam empilhadas no mesmo lugar (a caixa tem a largura da maior, nada pula).
  // O leitor de tela ouve só a primeira; quem pede menos movimento vê só a primeira, parada.
  var relogioGira = null;
  function montarGira() {
    var el = document.querySelector('.hero h1 .gira');
    if (!el || el.getAttribute('data-montado')) return;
    clearTimeout(relogioGira); relogioGira = null;
    var verbos = (el.getAttribute('data-verbos') || '').split('|').filter(Boolean);
    if (verbos.length < 2) return;
    el.setAttribute('data-montado', '1');
    el.textContent = '';
    var sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = verbos[0]; el.appendChild(sr);
    var pilha = document.createElement('span'); pilha.className = 'gira-pilha'; pilha.setAttribute('aria-hidden', 'true'); el.appendChild(pilha);
    var ps = verbos.map(function (v, i) { var s = document.createElement('span'); s.className = 'gw' + (i ? '' : ' on'); s.textContent = v; pilha.appendChild(s); return s; });
    // o grifo amarelo começa onde a palavra começa (o vão fica à esquerda, sem grifo)
    var em = el.parentElement;
    // Largura da caixa: no meio entre a menor e a maior palavra. As curtas ficam perto do "hoje?",
    // as grandes avançam um pouco para a esquerda (sem passar da borda da tela). A altura do título nunca muda.
    var atual = 0;
    function medir() {
      var ls = ps.map(function (p) { return p.offsetWidth; });
      var maior = Math.max.apply(null, ls), menor = Math.min.apply(null, ls);
      var folga = Math.max(0, el.getBoundingClientRect().left - 8);           // quanto dá para avançar à esquerda
      var w = Math.max(Math.round((maior + menor) / 2), maior - folga);
      pilha.style.width = w + 'px';
      vao(ps[atual]);
    }
    function vao(p) { em.style.setProperty('--vao', (pilha.offsetWidth - p.offsetWidth) + 'px'); }
    medir();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    window.addEventListener('resize', medir);
    if (calmo) return;
    // ritmo rápido: cada palavra fica 1,6 s parada e a troca leva 0,3 s; a primeira troca vem 1,2 s depois de abrir
    function trocar() {
      if (!document.hidden) {
        var velho = ps[atual]; atual = (atual + 1) % ps.length; var novo = ps[atual];
        velho.classList.remove('on'); velho.classList.add('sai');
        novo.classList.add('on'); vao(novo);
        setTimeout(function () { velho.classList.add('volta'); velho.classList.remove('sai'); void velho.offsetWidth; velho.classList.remove('volta'); }, 340);
      }
      relogioGira = setTimeout(trocar, 1900);
    }
    relogioGira = setTimeout(trocar, 1200);
  }
  montarGira();

  /* ---------------- topo muda ao rolar ---------------- */
  var topo = document.getElementById('topo');
  function topoRolou() { if (topo) topo.classList.toggle('rolou', window.scrollY > 12); }

  /* ---------------- surgir ao rolar ---------------- */
  var sobe = document.querySelectorAll('.sobe');
  if ('IntersectionObserver' in window && !calmo) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    sobe.forEach(function (el) { io.observe(el); });
  } else { sobe.forEach(function (el) { el.classList.add('visivel'); }); }
  // rede de segurança: o que já está na tela aparece mesmo se o observador atrasar
  setTimeout(function () { sobe.forEach(function (el) { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('visivel'); }); }, 1200);

  /* ---------------- parallax suave nas fotos ---------------- */
  var paralaxe = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  function rolarParalaxe() {
    var h = window.innerHeight;
    paralaxe.forEach(function (img) {
      var caixa = img.parentElement.getBoundingClientRect();
      if (caixa.bottom < -100 || caixa.top > h + 100) return;
      var centro = caixa.top + caixa.height / 2 - h / 2;
      var f = parseFloat(img.getAttribute('data-parallax')) || 0.1;
      img.style.setProperty('--py', (-centro * f).toFixed(1) + 'px');
    });
  }
  var pedido = false;
  function aoRolar() {
    if (pedido) return; pedido = true;
    requestAnimationFrame(function () { pedido = false; topoRolou(); if (!calmo) rolarParalaxe(); });
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  window.addEventListener('resize', function () { aoRolar(); moverPilulaIdioma(); moverPilulaAbas(); });

  /* ---------------- palco do topo responde ao mouse ---------------- */
  var palco = document.getElementById('palco');
  if (palco && toqueFino && !calmo) {
    var camadas = palco.querySelectorAll('[data-depth]');
    var alvo = { x: 0, y: 0 }, atual = { x: 0, y: 0 };
    window.addEventListener('pointermove', function (e) {
      alvo.x = (e.clientX / window.innerWidth - 0.5) * 2;
      alvo.y = (e.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
    (function laco() {
      atual.x += (alvo.x - atual.x) * 0.06; atual.y += (alvo.y - atual.y) * 0.06;
      camadas.forEach(function (c) {
        var d = parseFloat(c.getAttribute('data-depth')) || 10;
        c.style.transform = 'translate3d(' + (-atual.x * d).toFixed(2) + 'px,' + (-atual.y * d).toFixed(2) + 'px,0)';
      });
      requestAnimationFrame(laco);
    })();
  }

  /* ---------------- cartões que respondem ao mouse ---------------- */
  if (toqueFino && !calmo) {
    document.querySelectorAll('.toque').forEach(function (c) {
      c.addEventListener('pointermove', function (e) {
        var r = c.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', (x * 100) + '%'); c.style.setProperty('--my', (y * 100) + '%');
        c.style.transform = 'perspective(900px) rotateX(' + ((0.5 - y) * 5).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 6).toFixed(2) + 'deg) translateY(-4px)';
      });
      c.addEventListener('pointerleave', function () { c.style.transform = ''; });
    });
    document.querySelectorAll('.btn').forEach(function (b) {
      b.addEventListener('pointermove', function (e) {
        var r = b.getBoundingClientRect();
        b.style.setProperty('--mx', (e.clientX - r.left) + 'px'); b.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------------- celular passando as telas ---------------- */
  var celular = document.getElementById('celular');
  if (celular) {
    var telas = celular.querySelectorAll('.tela');
    var botoes = document.querySelectorAll('.legenda-telas [data-tela]');
    var agora = 0, relogio = null, pausado = false;
    function mostrar(i) {
      if (i === agora) return;
      telas[agora].classList.remove('ativa'); telas[agora].classList.add('sai');
      var velha = telas[agora];
      setTimeout(function () { velha.classList.remove('sai'); }, 700);
      agora = (i + telas.length) % telas.length;
      telas[agora].classList.add('ativa');
      botoes.forEach(function (b, k) { b.setAttribute('aria-current', k === agora ? 'true' : 'false'); });
    }
    function seguir() { clearInterval(relogio); relogio = setInterval(function () { if (!pausado && !document.hidden) mostrar(agora + 1); }, 3800); }
    botoes.forEach(function (b) { b.addEventListener('click', function () { mostrar(parseInt(b.getAttribute('data-tela'), 10)); seguir(); }); });
    palco.addEventListener('pointerenter', function () { pausado = true; });
    palco.addEventListener('pointerleave', function () { pausado = false; });
    seguir();
  }

  /* ---------------- 3 passos que abrem (um por vez) ---------------- */
  original['passo.fechar'] = 'Fechar';
  var cartoesPasso = Array.prototype.slice.call(document.querySelectorAll('.passo'));
  function rotuloSaiba(p) {
    var idi = doc.getAttribute('data-idioma') || 'pt';
    var s = p.querySelector('.saiba [data-t]');
    if (!s) return;
    var k = p.classList.contains('aberto') ? 'passo.fechar' : 'passo.mais';
    s.setAttribute('data-t', k); s.textContent = texto(k, idi);
  }
  function digitar(p) {
    var d = p.querySelector('.digita'); if (!d) return;
    var cheio = texto(d.getAttribute('data-t'), doc.getAttribute('data-idioma') || 'pt') || d.textContent;
    if (calmo) { d.textContent = cheio; return; }
    var n = 0; d.textContent = '';
    clearInterval(d._t); d._t = setInterval(function () { n++; d.textContent = cheio.slice(0, n); if (n >= cheio.length) clearInterval(d._t); }, 38);
  }
  function abrirPasso(p, abrir) {
    p.classList.toggle('aberto', abrir);
    p.querySelector('.saiba').setAttribute('aria-expanded', abrir ? 'true' : 'false');
    rotuloSaiba(p);
    if (abrir) digitar(p);
  }
  cartoesPasso.forEach(function (p) {
    var b = p.querySelector('.saiba'); if (!b) return;
    function alternar() {
      var abrir = !p.classList.contains('aberto');
      cartoesPasso.forEach(function (o) { if (o !== p && o.classList.contains('aberto')) abrirPasso(o, false); });
      abrirPasso(p, abrir);
    }
    b.addEventListener('click', function (e) { e.stopPropagation(); alternar(); });
    p.addEventListener('click', function (e) { if (e.target.closest('a,button')) return; alternar(); });
  });

  /* ---------------- avisos de reserva aparecendo sobre a foto do topo ---------------- */
  var avisos = document.getElementById('avisos');
  if (avisos && palco) {
    var foto = palco.querySelector('.palco-foto');
    var fotoBase = foto.querySelector('img');
    var LISTA = [
      { i: 'folha', f: 'aula-yoga', pt: ['Yoga na praia', 'amanhã 7h · reservado'], en: ['Beach yoga', 'tomorrow 7am · booked'], es: ['Yoga en la playa', 'mañana 7h · reservado'] },
      { i: 'onda', f: 'aula-surf', pt: ['Aula de surfe', 'sábado 8h · prancha inclusa'], en: ['Surf lesson', 'Saturday 8am · board included'], es: ['Clase de surf', 'sábado 8h · tabla incluida'] },
      { i: 'taca', f: 'jantar-a-dois', pt: ['Mesa para dois', 'hoje 20h · varanda'], en: ['Table for two', 'tonight 8pm · terrace'], es: ['Mesa para dos', 'hoy 20h · terraza'] },
      { i: 'estrela', sol: true, pt: ['Só quem foi avalia', 'visita comprovada · ★ 5'], en: ['Only real guests review', 'verified visit · ★ 5'], es: ['Solo quien fue opina', 'visita comprobada · ★ 5'] },
      { i: 'barco', f: 'vista-mar', pt: ['Passeio de veleiro', 'domingo 10h · 4 pessoas'], en: ['Sailing trip', 'Sunday 10am · 4 people'], es: ['Paseo en velero', 'domingo 10h · 4 personas'] },
      { i: 'pasta', f: 'viagem-negocios', pt: ['Pub para reunião de negócios', 'quinta 19h · mesa reservada'], en: ['Pub for a business meeting', 'Thursday 7pm · table booked'], es: ['Pub para reunión de negocios', 'jueves 19h · mesa reservada'] },
      { i: 'cama', f: 'hero-praia', pt: ['Pousada', 'sexta a domingo · vista pro mar'], en: ['Guesthouse', 'Friday to Sunday · sea view'], es: ['Posada', 'viernes a domingo · vista al mar'] },
      { i: 'bussola', f: 'vista-montanha', pt: ['Trilha ao nascer do sol', 'confirmada'], en: ['Sunrise trail', 'confirmed'], es: ['Sendero al amanecer', 'confirmado'] },
      { i: 'garfo', f: 'viagem-negocios', pt: ['Café perto do hotel', 'amanhã 8h'], en: ['Coffee near the hotel', 'tomorrow 8am'], es: ['Café cerca del hotel', 'mañana 8h'] }
    ];
    // fotos de cada tema, carregadas só depois que a página abriu
    var fotosTema = {}, fotoAtiva = null;
    function prepararFotos() {
      LISTA.forEach(function (a) {
        if (!a.f || fotosTema[a.f]) return;
        if (fotoBase.getAttribute('src').indexOf(a.f) >= 0) { fotosTema[a.f] = fotoBase; return; }
        var im = new Image(); im.alt = ''; im.className = 'troca'; im.decoding = 'async';
        im.setAttribute('data-parallax', fotoBase.getAttribute('data-parallax') || '0.12');
        im.src = '/assets/fotos/' + a.f + '.webp';
        foto.insertBefore(im, fotoBase.nextSibling); fotosTema[a.f] = im; paralaxe.push(im);
      });
      rolarParalaxe();
    }
    function trocarFoto(nome) {
      var alvoF = fotosTema[nome]; if (!alvoF || alvoF === fotoAtiva) return;
      if (!alvoF.complete) return; // ainda carregando: mantém a atual
      foto.querySelectorAll('img.troca').forEach(function (im) { im.classList.toggle('on', im === alvoF); });
      fotoAtiva = alvoF;
    }
    var estreito = window.matchMedia('(max-width: 640px)');
    var vagasLargas = [0.16, 0.5, 0.33, 0.68];   // altura (fração do palco), alternando para não encostar
    var vagasEstreitas = [[0.04, 'd'], [0.42, 'e'], [0.2, 'd'], [0.6, 'e'], [0.3, 'd'], [0.08, 'e']]; // celular: por cima do celular e da foto
    var k = 0, vaga = 0, vivos = [], rodando = false, relogioAv = null, visivelAv = true;
    function criar() {
      var a = LISTA[k % LISTA.length]; k++;
      var idi = doc.getAttribute('data-idioma') || 'pt';
      var t = a[idi] || a.pt;
      var el = document.createElement('div'); el.className = 'aviso-r';
      el.innerHTML = '<span class="bola' + (a.sol ? ' sol' : '') + '"><svg class="ic p"' + (a.sol ? ' style="fill:currentColor"' : '') + '><use href="#i-' + a.i + '"/></svg></span>' +
        '<span><span></span><small></small></span>' + (a.sol ? '' : '<span class="ok"><svg class="ic"><use href="#i-v"/></svg></span>');
      el.querySelector('span > span').textContent = t[0]; el.querySelector('small').textContent = t[1];
      avisos.appendChild(el);
      var W = palco.clientWidth, H = palco.clientHeight;
      var moldura = palco.querySelector('.celular-moldura');
      var limite = moldura ? moldura.offsetLeft + moldura.offsetWidth + 12 : 0; // não cobre o celular
      var w = el.offsetWidth, h = el.offsetHeight, x, y;
      if (estreito.matches) {
        var v = vagasEstreitas[vaga % vagasEstreitas.length]; vaga++;
        x = v[1] === 'd' ? Math.max(0, W - w - 4) : 4;
        y = Math.round((H - 70) * v[0]);
      }
      else {
        var folga = Math.max(0, W - limite - w + 18);
        x = W - w + 18 - Math.random() * Math.min(folga, 70);
        x = Math.max(limite, x);
        y = Math.max(80, Math.round(H * vagasLargas[vaga % vagasLargas.length])); vaga++;
      }
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
      if (a.f) trocarFoto(a.f);
      vivos.push(el);
      setTimeout(function () { el.classList.add('sai'); setTimeout(function () { el.remove(); vivos.splice(vivos.indexOf(el), 1); }, 800); }, calmo ? 3200 : (estreito.matches ? 3800 : 3600));
    }
    function passo() { if (visivelAv && !document.hidden) criar(); }
    function comecar() {
      if (rodando) return; rodando = true; palco.classList.add('vivo');
      passo(); relogioAv = setInterval(passo, calmo ? 4000 : (estreito.matches ? 2400 : 2200));
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visivelAv = es[0].isIntersecting; }, { threshold: 0.15 }).observe(palco);
    }
    function iniciarAvisos() { prepararFotos(); fotosTema['hero-praia'] = fotosTema['hero-praia'] || fotoBase; setTimeout(comecar, 900); }
    if (document.readyState === 'complete') iniciarAvisos(); else window.addEventListener('load', iniciarAvisos);
  }

  /* ---------------- QR Code ilustrativo (desenho, não lê) ---------------- */
  document.querySelectorAll('.qr-desenho').forEach(function (svg) {
    var n = 29, out = '', seed = 20261206;
    function q(x, y, w, h, c) { out += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>'; }
    function r() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    function mira(x, y) { q(x, y, 7, 7, '#16191C'); q(x + 1, y + 1, 5, 5, '#fff'); q(x + 2, y + 2, 3, 3, '#0A6E8C'); }
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      var naMira = (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9);
      var meio = (x >= 11 && x <= 17 && y >= 11 && y <= 17);
      if (!naMira && !meio && r() > 0.52) q(x, y, 1, 1, '#16191C');
    }
    mira(0, 0); mira(n - 7, 0); mira(0, n - 7);
    q(11, 11, 7, 7, '#fff');
    out += '<rect x="12" y="12" width="5" height="5" rx="1.4" fill="#0A6E8C"/>';
    svg.innerHTML = out;
  });

  /* ---------------- conversa que acontece de verdade ---------------- */
  // textos de botão que só o JS escreve (o português vem daqui)
  original['chat.reservado'] = 'Reservado ✓';
  original['cv.escolhido'] = 'Escolhido ✓';
  var cena = document.getElementById('cena-plano');
  var msgs = document.querySelectorAll('#msgs-vivas .msg');
  var dig = document.getElementById('digitando');
  var botaoDois = document.getElementById('reservar-dois');
  if (cena && msgs.length) {
    // nomes próprios: "rodando" era o mesmo dos balões do topo e travava a conversa
    var conversando = false, conversaVisivel = false, timers = [];
    function depois(ms, fn) { timers.push(setTimeout(fn, ms)); }
    function entra(m) { m.classList.add('mostra'); void m.offsetWidth; m.classList.add('on'); m.parentElement.insertBefore(dig, m.nextSibling); crescer(); }
    // a cena cresce para caber a conversa inteira (sem cortar nem invadir a seção seguinte) e não encolhe ao recomeçar
    var conversaJanela = cena.querySelector('.conversa');
    function crescer() {
      if (!conversaJanela) return;
      var falta = conversaJanela.offsetTop + conversaJanela.offsetHeight + 40;
      if (falta > cena.offsetHeight) cena.style.minHeight = falta + 'px';
    }
    // ao mudar o tamanho da tela (celular ↔ computador) a janela muda de forma: mede de novo
    window.addEventListener('resize', function () { cena.style.minHeight = ''; crescer(); });
    // opções do jantar: trilho que desliza sozinho (o visitante também pode arrastar)
    var trilho = document.getElementById('opc-trilho');
    var pontos = cena.querySelectorAll('.opc-pontos i');
    var escolher1 = document.getElementById('escolher-1');
    function irPara(i, suave) {
      if (!trilho) return;
      var alvo = trilho.children[i]; if (!alvo) return;
      trilho.scrollTo({ left: alvo.offsetLeft - trilho.offsetLeft, behavior: suave && !calmo ? 'smooth' : 'auto' });
      pontos.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    }
    if (trilho) trilho.addEventListener('scroll', function () {
      var i = Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth));
      pontos.forEach(function (p, k) { p.classList.toggle('on', k === i); });
    }, { passive: true });
    function idiomaAgora() { return doc.getAttribute('data-idioma') || 'pt'; }
    function limpar() {
      timers.forEach(clearTimeout); timers = [];
      msgs.forEach(function (m) { m.classList.remove('on', 'mostra'); });
      dig.classList.remove('on');
      botaoDois.classList.remove('feito', 'aperta');
      botaoDois.querySelector('span').textContent = texto('chat.reservar', idiomaAgora());
      if (escolher1) { escolher1.classList.remove('feito', 'aperta'); escolher1.querySelector('span').textContent = texto('cv.escolher', idiomaAgora()); }
      irPara(0, false);
    }
    function apertar(botao, chave) {
      botao.classList.add('aperta');
      depois(220, function () {
        botao.classList.remove('aperta'); botao.classList.add('feito');
        botao.querySelector('span').textContent = texto(chave, idiomaAgora()) || '✓';
      });
    }
    function rodar() {
      limpar(); conversando = true;
      entra(msgs[0]);
      var t = 350;
      function fala(i, espera) {                       // concierge: "digitando" e depois a fala
        depois(t, function () { dig.classList.add('on'); }); t += 900;
        depois(t, function () { dig.classList.remove('on'); entra(msgs[i]); }); t += espera;
      }
      // eu1, ele1 (convite), opções (desliza 1 → 2 → 3 → 1, escolhe), eu2, ele2, plano (reserva), ele3
      fala(1, 700);
      depois(t, function () { entra(msgs[2]); }); t += 1700;
      depois(t, function () { irPara(1, true); }); t += 1700;
      depois(t, function () { irPara(2, true); }); t += 1700;
      depois(t, function () { irPara(0, true); }); t += 900;
      depois(t, function () { apertar(escolher1, 'cv.escolhido'); }); t += 900;
      depois(t, function () { entra(msgs[3]); }); t += 1100;
      fala(4, 900);
      depois(t, function () { entra(msgs[5]); }); t += 1600;
      depois(t, function () { apertar(botaoDois, 'chat.reservado'); }); t += 900;
      fala(6, 7000);
      depois(t, function () { conversando = false; if (conversaVisivel) rodar(); });
    }
    if (calmo) {
      msgs.forEach(function (m) { m.classList.add('mostra', 'on'); }); crescer();
      // a troca de idioma reescreve os textos pelo data-t: por isso o botão passa a apontar para o texto de "feito"
      function feito(botao, chave) { var s = botao.querySelector('span'); botao.classList.add('feito'); s.setAttribute('data-t', chave); s.textContent = texto(chave, idiomaAgora()); }
      if (escolher1) feito(escolher1, 'cv.escolhido');
      feito(botaoDois, 'chat.reservado');
    }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          conversaVisivel = e.isIntersecting;
          // saiu da tela: para e volta ao começo, para recomeçar na hora quando voltar
          if (!conversaVisivel && conversando) { limpar(); conversando = false; entra(msgs[0]); dig.classList.remove("on"); }
          if (conversaVisivel && !conversando) rodar();
        });
      }, { threshold: 0.2 }).observe(cena);
    } else { rodar(); }
  }

  /* ---------------- abas dos negócios ---------------- */
  var abas = document.querySelectorAll('.abas-neg [role="tab"]');
  var pilulaAbas = document.querySelector('.abas-neg .pilula');
  var abaAtual = 0, abaAuto = null, mexeu = false;
  function moverPilulaAbas() {
    if (!pilulaAbas || !abas.length) return;
    var b = abas[abaAtual];
    pilulaAbas.style.width = b.offsetWidth + 'px';
    pilulaAbas.style.transform = 'translateX(' + b.offsetLeft + 'px)';
  }
  function abrirAba(i, foco) {
    abaAtual = i;
    abas.forEach(function (b, k) {
      var on = k === i;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
      var painel = document.getElementById(b.getAttribute('aria-controls'));
      if (painel) {
        painel.classList.toggle('ativo', on);
        painel.inert = !on;
        if (on) painel.removeAttribute('aria-hidden'); else painel.setAttribute('aria-hidden', 'true');
        if (on) painel.querySelectorAll('li').forEach(function (li) { li.style.animation = 'none'; void li.offsetWidth; li.style.animation = ''; });
      }
    });
    // celular no bolso: o aviso muda junto com a aba
    var aviso = document.getElementById('bolso-aviso');
    if (aviso) {
      aviso.querySelectorAll('.b-txt').forEach(function (t) { t.classList.toggle('on', +t.getAttribute('data-n') === i); });
      if (!calmo) { aviso.classList.remove('chega'); void aviso.offsetWidth; aviso.classList.add('chega'); }
    }
    if (foco) abas[i].focus();
    var trilho = abas[i].parentElement;
    if (trilho.scrollWidth > trilho.clientWidth) trilho.scrollTo({ left: abas[i].offsetLeft - 20, behavior: calmo ? 'auto' : 'smooth' });
    moverPilulaAbas();
  }
  abas.forEach(function (b, i) {
    b.addEventListener('click', function () { mexeu = true; abrirAba(i); });
    b.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault(); mexeu = true;
        abrirAba((i + (e.key === 'ArrowRight' ? 1 : -1) + abas.length) % abas.length, true);
      }
    });
  });
  // painéis empilhados: os que não estão abertos ficam fora do teclado e do leitor de tela.
  // A classe .pronto liga o efeito de troca; sem ela (JS antigo no cache) as abas usam o hidden de sempre.
  var paineis = document.querySelector('.paineis');
  if (paineis) paineis.classList.add('pronto');
  abas.forEach(function (b, k) {
    var p = document.getElementById(b.getAttribute('aria-controls'));
    if (p && k !== 0) { p.inert = true; p.setAttribute('aria-hidden', 'true'); }
  });
  if (abas.length && !calmo) {
    var neg = document.getElementById('negocios');
    abaAuto = setInterval(function () {
      if (mexeu || document.hidden) return;
      var r = neg.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) abrirAba((abaAtual + 1) % abas.length);
    }, 7000);
  }

  /* ---------------- confete discreto na celebração ---------------- */
  var festa = document.getElementById('aval-festa');
  if (festa && !calmo) {
    var cores = ['#E9A23B', '#0A6E8C', '#F3C77A', '#7FB8C9'];
    for (var i = 0; i < 14; i++) {
      var c = document.createElement('i');
      c.className = 'confete'; c.setAttribute('aria-hidden', 'true');
      c.style.left = (6 + (i * 37) % 88) + '%';
      c.style.background = cores[i % cores.length];
      c.style.animationDelay = (-(i * 0.43)).toFixed(2) + 's';
      c.style.animationDuration = (5 + (i % 4)) + 's';
      festa.appendChild(c);
    }
    var est = document.getElementById('estrelas-festa');
    if (est && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) { est.classList.remove('anima'); void est.offsetWidth; est.classList.add('anima'); }
        });
      }, { threshold: 0.6 }).observe(est);
    }
  }

  /* ---------------- faixa de momentos sem fim ---------------- */
  var trilhoMom = document.getElementById('momentos');
  if (trilhoMom) {
    Array.prototype.slice.call(trilhoMom.children).forEach(function (f) {
      if (f.nodeType !== 1) return;
      var copia = f.cloneNode(true); copia.setAttribute('aria-hidden', 'true'); trilhoMom.appendChild(copia);
    });
  }

  /* ---------------- lista de espera ("me avise quando lançar") ----------------
     O destino fica num lugar só: o atributo data-destino do formulário, no index.html.
     Vazio = o campo só aparece em localhost ou com ?previa=lista, e nada é enviado. */
  var lista = document.getElementById('lista-espera');
  if (lista) {
    original['lista.enviando'] = 'Enviando…';
    original['lista.ok'] = 'Pronto! Avisamos você quando o Boraí lançar.';
    original['lista.invalido'] = 'Confira o e-mail, parece que falta alguma coisa.';
    original['lista.erro'] = 'Não deu certo agora. Tente de novo em instantes.';
    original['lista.previa'] = 'Prévia: nada foi enviado. A lista ainda não está aberta.';
    var destino = (lista.getAttribute('data-destino') || '').trim();
    var previa = !destino && (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || /[?&]previa=lista\b/.test(location.search));
    var destinoValido = /^https:\/\//.test(destino);
    if (destinoValido || previa) lista.hidden = false;
    var campo = lista.querySelector('input[type=email]');
    var status = lista.querySelector('.lista-status');
    var botaoLista = lista.querySelector('button');
    var dizer = function (k, tipo) {
      status.textContent = texto(k, doc.getAttribute('data-idioma') || 'pt');
      status.setAttribute('data-tipo', tipo || '');
    };
    lista.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = (campo.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) { dizer('lista.invalido', 'erro'); campo.focus(); return; }
      if (lista.querySelector('.pote').value) { dizer('lista.ok', 'ok'); return; } // robô: finge que deu certo
      if (!destinoValido) { dizer('lista.previa', 'aviso'); return; }
      botaoLista.disabled = true; dizer('lista.enviando', '');
      fetch(destino, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ email: email, idioma: doc.getAttribute('data-idioma') || 'pt', pagina: 'appborai.com' })
      }).then(function (r) {
        if (!r.ok) throw new Error(r.status);
        lista.classList.add('feito'); campo.value = ''; dizer('lista.ok', 'ok');
      }).catch(function () { dizer('lista.erro', 'erro'); })
        .then(function () { botaoLista.disabled = false; });
    });
  }

  /* ---------------- começar ---------------- */
  aplicarIdioma(idiomaInicial(), false);
  topoRolou(); rolarParalaxe();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moverPilulaIdioma(); moverPilulaAbas(); });
})();
