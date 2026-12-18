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
    var cam = /\/(en|es)\/?$/.exec(location.pathname); if (cam) return cam[1];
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
  // As palavras ficam empilhadas no mesmo lugar; a caixa acompanha a largura da palavra da vez.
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
    // A caixa tem a largura da palavra da vez e muda junto com ela (0,3 s): o "hoje?" desliza e fica sempre colado.
    var atual = 0;
    function medir() { pilha.style.width = ps[atual].offsetWidth + 'px'; }
    medir();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(medir);
    window.addEventListener('resize', medir);
    if (calmo) return;
    // ritmo rápido: cada palavra fica 1,6 s parada e a troca leva 0,3 s; a primeira troca vem 1,2 s depois de abrir
    function trocar() {
      if (!document.hidden) {
        var velho = ps[atual]; atual = (atual + 1) % ps.length; var novo = ps[atual];
        velho.classList.remove('on'); velho.classList.add('sai');
        novo.classList.add('on'); medir();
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
  /* faixa de trabalho: a foto sobe do rosto ao celular e ao notebook */
  var subir = Array.prototype.slice.call(document.querySelectorAll('[data-subir]'));
  function rolarSubir(fixo) {
    var h = window.innerHeight;
    subir.forEach(function (img) {
      var caixa = img.parentElement.getBoundingClientRect();
      if (!fixo && (caixa.bottom < -100 || caixa.top > h + 100)) return;
      var p = fixo ? 0.4 : Math.min(1, Math.max(0, (h - caixa.top) / (h + caixa.height)));
      var sobra = img.offsetHeight - caixa.height;
      img.style.setProperty('--sobe', (-p * sobra).toFixed(1) + 'px');
    });
  }
  if (calmo) rolarSubir(true);
  var pedido = false;
  function aoRolar() {
    if (pedido) return; pedido = true;
    requestAnimationFrame(function () { pedido = false; topoRolou(); if (!calmo) { rolarParalaxe(); rolarSubir(); } });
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

  /* ---------------- celulares que contam a história: saída surpresa (sininho) e sua viagem (5 passos) ---------------- */
  function palcoCelular(raiz, tempos, telaCalma, aoMudar) {
    if (!raiz) return;
    var telas = [].slice.call(raiz.querySelectorAll('.celular .tela, .cel-print .tela'));
    var passos = [].slice.call(raiz.querySelectorAll('[data-passo]'));
    var i = 0, rel = null, visivel = false, comecou = false;
    function marcar() {
      passos.forEach(function (p) { var on = +p.getAttribute('data-passo') === i; p.classList.toggle('on', on); if (p.hasAttribute('aria-selected')) p.setAttribute('aria-selected', on ? 'true' : 'false'); });
      raiz.style.setProperty('--dur', tempos[i] + 'ms');
      if (aoMudar) aoMudar(i);
    }
    function ir(n, reinicia) {
      var velha = telas[i];
      n = (n + telas.length) % telas.length;
      if (n !== i) { velha.classList.remove('ativa'); velha.classList.add('sai'); setTimeout(function () { velha.classList.remove('sai'); }, 700); }
      else if (reinicia) { velha.classList.remove('ativa'); void velha.offsetWidth; }
      i = n; telas[i].classList.add('ativa');
      passos.forEach(function (p) { var b = p.querySelector('i'); if (b) { b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; } });
      marcar(); agenda();
    }
    function agenda() { clearTimeout(rel); if (calmo || !visivel || document.hidden) return; rel = setTimeout(function () { ir(i + 1); }, tempos[i]); }
    passos.forEach(function (p) { p.addEventListener('click', function () { ir(+p.getAttribute('data-passo'), true); }); });
    if (calmo) { ir(telaCalma, false); return; }
    marcar();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        visivel = es[0].isIntersecting;
        if (visivel && !comecou) { comecou = true; ir(0, true); } else agenda();
      }, { threshold: 0.35 }).observe(raiz);
    } else { visivel = true; ir(0, true); }
    document.addEventListener('visibilitychange', agenda);
  }
  palcoCelular(document.getElementById('ns-cena'), [3400, 2700, 8200], 2);
  (function () {
    var cena = document.getElementById('vj-cena');
    if (!cena) return;
    var fotos = [].slice.call(cena.querySelectorAll('.vj-fotos i')), avisos = [].slice.call(cena.querySelectorAll('.vj-avisos .aviso-r'));
    palcoCelular(cena, [5200, 5200, 5200, 5600, 5600], 0, function (n) {
      fotos.forEach(function (f, k) { f.classList.toggle('on', k === n); });
      avisos.forEach(function (a, k) { a.classList.toggle('on', k === n); });
    });
  })();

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
    // pedidos e reservas em cidades diferentes, um atrás do outro: parece muita gente usando ao mesmo tempo.
    // Lugares e cidades do catálogo de demonstração do app.
    var LISTA = [
      { fala: true, pt: ['Mesa para dois hoje à noite?', 'Viajante · Ubatuba'], en: ['Table for two tonight?', 'Traveler · Ubatuba'], es: ['¿Mesa para dos esta noche?', 'Viajero · Ubatuba'] },
      { i: 'taca', f: 'jantar-a-dois', pt: ['Cozinha Caiçara Água Fria', 'Ubatuba · hoje 19h30'], en: ['Cozinha Caiçara Água Fria', 'Ubatuba · tonight 7:30pm'], es: ['Cozinha Caiçara Água Fria', 'Ubatuba · hoy 19:30'] },
      { fala: true, pt: ['Aula de surfe amanhã cedo, somos três', 'Viajante · Cananéia'], en: ['Surf lesson early tomorrow, three of us', 'Traveler · Cananéia'], es: ['Clase de surf mañana temprano, somos tres', 'Viajero · Cananéia'] },
      { i: 'onda', f: 'aula-surf', pt: ['Surf Clube Cambuci Dourado', 'Cananéia · amanhã 7h · 3 pessoas'], en: ['Surf Clube Cambuci Dourado', 'Cananéia · tomorrow 7am · 3 people'], es: ['Surf Clube Cambuci Dourado', 'Cananéia · mañana 7h · 3 personas'] },
      { i: 'barco', pt: ['Saveiro Jacatirão', 'Iguape · domingo 10h · 4 pessoas'], en: ['Saveiro Jacatirão', 'Iguape · Sunday 10am · 4 people'], es: ['Saveiro Jacatirão', 'Iguape · domingo 10h · 4 personas'] },
      { fala: true, pt: ['Uma pousada com vista para o fim de semana', 'Viajante · Caraguatatuba'], en: ['A guesthouse with a view for the weekend', 'Traveler · Caraguatatuba'], es: ['Una posada con vista para el fin de semana', 'Viajero · Caraguatatuba'] },
      { i: 'cama', f: 'pousada', pt: ['Pousada Tiê-Sangue', 'Caraguatatuba · sexta a domingo'], en: ['Pousada Tiê-Sangue', 'Caraguatatuba · Friday to Sunday'], es: ['Pousada Tiê-Sangue', 'Caraguatatuba · viernes a domingo'] },
      { i: 'estrela', sol: true, pt: ['Termas Serra Azulada', 'Socorro · visita comprovada · ★ 5'], en: ['Termas Serra Azulada', 'Socorro · verified visit · ★ 5'], es: ['Termas Serra Azulada', 'Socorro · visita comprobada · ★ 5'] },
      { fala: true, pt: ['Um spa para relaxar no sábado?', 'Viajante · Serra Negra'], en: ['A spa to unwind on Saturday?', 'Traveler · Serra Negra'], es: ['¿Un spa para relajarse el sábado?', 'Viajero · Serra Negra'] },
      { i: 'folha', pt: ['Refúgio Saracura Mansa', 'Serra Negra · sábado 15h · 2 pessoas'], en: ['Refúgio Saracura Mansa', 'Serra Negra · Saturday 3pm · 2 people'], es: ['Refúgio Saracura Mansa', 'Serra Negra · sábado 15h · 2 personas'] },
      { i: 'folha', f: 'aula-yoga', pt: ['Ioga Peroba Rosa', 'Bertioga · amanhã 7h'], en: ['Ioga Peroba Rosa', 'Bertioga · tomorrow 7am'], es: ['Ioga Peroba Rosa', 'Bertioga · mañana 7h'] },
      { fala: true, pt: ['Trilha ao nascer do sol, dá tempo?', 'Viajante · Campos do Jordão'], en: ['Sunrise trail, can we make it?', 'Traveler · Campos do Jordão'], es: ['Sendero al amanecer, ¿llegamos?', 'Viajero · Campos do Jordão'] },
      { i: 'bussola', f: 'vista-montanha', pt: ['Trilha Pinha Seca', 'Campos do Jordão · sábado 5h30'], en: ['Trilha Pinha Seca', 'Campos do Jordão · Saturday 5:30am'], es: ['Trilha Pinha Seca', 'Campos do Jordão · sábado 5:30'] },
      { i: 'garfo', pt: ['Café Remanso Claro', 'São Bento do Sapucaí · amanhã 8h'], en: ['Café Remanso Claro', 'São Bento do Sapucaí · tomorrow 8am'], es: ['Café Remanso Claro', 'São Bento do Sapucaí · mañana 8h'] },
      { fala: true, pt: ['Bar com música hoje, perto do cais', 'Viajante · Holambra'], en: ['A bar with live music tonight, near the pier', 'Traveler · Holambra'], es: ['Bar con música hoy, cerca del muelle', 'Viajero · Holambra'] },
      { i: 'taca', f: 'drink-por-do-sol', pt: ['Bar Neon do Cais', 'Holambra · hoje 21h · 6 pessoas'], en: ['Bar Neon do Cais', 'Holambra · tonight 9pm · 6 people'], es: ['Bar Neon do Cais', 'Holambra · hoy 21h · 6 personas'] },
      { i: 'barco', f: 'vista-mar', pt: ['Lancha Taioba Verde', 'São Sebastião · domingo 9h'], en: ['Lancha Taioba Verde', 'São Sebastião · Sunday 9am'], es: ['Lancha Taioba Verde', 'São Sebastião · domingo 9h'] },
      { fala: true, pt: ['Uma massagem depois da trilha?', 'Viajante · Cunha'], en: ['A massage after the hike?', 'Traveler · Cunha'], es: ['¿Un masaje después del sendero?', 'Viajero · Cunha'] },
      { i: 'folha', pt: ['Mãos de Vento Nordeste', 'Cunha · hoje 17h'], en: ['Mãos de Vento Nordeste', 'Cunha · today 5pm'], es: ['Mãos de Vento Nordeste', 'Cunha · hoy 17h'] }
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
    var vagasLargas = [0.1, 0.52, 0.3, 0.74, 0.2, 0.62, 0.4, 0.86];   // altura (fração do palco), alternando para não encostar
    var vagasEstreitas = [[0.03, 'd'], [0.4, 'e'], [0.74, 'd'], [0.2, 'e'], [0.56, 'd'], [0.88, 'e'], [0.3, 'd'], [0.64, 'e'], [0.1, 'e'], [0.46, 'd']]; // celular: por cima do celular e da foto
    var ultimaFoto = 0, k = 0, vaga = 0, vivos = [], rodando = false, relogioAv = null, visivelAv = true;
    function criar() {
      var a = LISTA[k % LISTA.length]; k++;
      var idi = doc.getAttribute('data-idioma') || 'pt';
      var t = a[idi] || a.pt;
      var el = document.createElement('div'); el.className = 'aviso-r' + (a.fala ? ' fala' : '');
      if (a.fala) { el.innerHTML = '<small></small><span></span>'; el.querySelector('small').textContent = t[1]; el.querySelector('span').textContent = t[0]; }
      else el.innerHTML = '<span class="bola' + (a.sol ? ' sol' : '') + '"><svg class="ic p"' + (a.sol ? ' style="fill:currentColor"' : '') + '><use href="#i-' + a.i + '"/></svg></span>' +
        '<span><span></span><small></small></span>' + (a.sol ? '' : '<span class="ok"><svg class="ic"><use href="#i-v"/></svg></span>');
      if (!a.fala) { el.querySelector('span > span').textContent = t[0]; el.querySelector('small').textContent = t[1]; }
      avisos.appendChild(el);
      var W = palco.clientWidth, H = palco.clientHeight;
      var moldura = palco.querySelector('.celular-moldura');
      var limite = moldura ? moldura.offsetLeft + moldura.offsetWidth + 12 : 0; // não cobre o celular
      var w = el.offsetWidth, h = el.offsetHeight, x, y, achou = false;
      // procura uma vaga que não encoste em nenhum aviso que ainda está na tela
      function livre(px, py) {
        return vivos.every(function (o) {
          if (o.classList.contains('sai')) return true;
          var ox = o.offsetLeft, oy = o.offsetTop;
          return px + w + 8 <= ox || ox + o.offsetWidth + 8 <= px || py + h + 8 <= oy || oy + o.offsetHeight + 8 <= py;
        });
      }
      for (var tent = 0; tent < 8 && !achou; tent++) {
        if (estreito.matches) {
          var v = vagasEstreitas[vaga % vagasEstreitas.length]; vaga++;
          x = v[1] === 'd' ? Math.max(0, W - w - 4) : 4;
          y = Math.round((H - h - 20) * v[0]);
        } else {
          var folga = Math.max(0, W - limite - w + 18);
          x = Math.max(limite, W - w + 18 - Math.random() * Math.min(folga, 70));
          y = Math.max(84, Math.round((H - h) * vagasLargas[vaga % vagasLargas.length])); vaga++;
        }
        achou = livre(x, y);
      }
      if (!achou) { el.remove(); k--; return; }   // tudo ocupado: espera a próxima batida
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('on'); }); });
      if (a.f && Date.now() - ultimaFoto > 4000) { trocarFoto(a.f); ultimaFoto = Date.now(); }
      vivos.push(el);
      setTimeout(function () { el.classList.add('sai'); setTimeout(function () { el.remove(); vivos.splice(vivos.indexOf(el), 1); }, 800); }, calmo ? 3200 : (estreito.matches ? 3600 : 4000));
    }
    function passo() { if (visivelAv && !document.hidden) criar(); }
    function comecar() {
      if (rodando) return; rodando = true; palco.classList.add('vivo');
      passo(); relogioAv = setInterval(passo, calmo ? 4000 : (estreito.matches ? 1300 : 1100));
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visivelAv = es[0].isIntersecting; }, { threshold: 0.15 }).observe(palco);
    }
    function iniciarAvisos() { prepararFotos(); fotosTema['hero-praia'] = fotosTema['hero-praia'] || fotoBase; setTimeout(comecar, 900); }
    if (document.readyState === 'complete') iniciarAvisos(); else window.addEventListener('load', iniciarAvisos);
  }

  /* ---------------- Como funciona: a cena viva em 6 atos ----------------
     1 você pede · 2 ele pergunta a todos os lugares · 3 monta o panorama · 4 você escolhe, ele reserva (QR dos dois lados)
     5 viagem sem dinheiro preso · 6 ele continua com você. Tudo é calculado a partir de (ato, tempo): no modo calmo
     cada ato aparece pronto e parado. Lugares do catálogo de demonstração do app. */
  /* ---------------- Parceiro: "Saiba mais" em cada tipo de parceiro (abre um por vez) ---------------- */
  original['pa.fechar'] = original['pa.fechar'] || 'Fechar';
  var tipos = [].slice.call(document.querySelectorAll('.pa-tipo'));
  function rotuloMais(c) {
    var s = c.querySelector('.pa-mais [data-t]'); if (!s) return;
    var k = c.classList.contains('aberto') ? 'pa.fechar' : 'pa.mais';
    s.setAttribute('data-t', k); s.textContent = texto(k, doc.getAttribute('data-idioma') || 'pt');
  }
  tipos.forEach(function (c) {
    var b = c.querySelector('.pa-mais');
    b.addEventListener('click', function () {
      var abrir = !c.classList.contains('aberto');
      tipos.forEach(function (o) { if (o !== c && o.classList.contains('aberto')) { o.classList.remove('aberto'); o.querySelector('.pa-mais').setAttribute('aria-expanded', 'false'); rotuloMais(o); } });
      c.classList.toggle('aberto', abrir); b.setAttribute('aria-expanded', abrir ? 'true' : 'false'); rotuloMais(c);
    });
  });

  /* ---------------- Parceiro: mural de avaliações (a mais nova entra no topo, a mais antiga sai por baixo) ---------------- */
  var mural = document.querySelector('.pa-mural-lista');
  if (mural) (function () {
    var cartas = [].slice.call(mural.children), VER = 3, prox = VER, relogio = null;
    cartas.forEach(function (c, i) { if (i < VER) c.classList.add('on'); });
    if (calmo || cartas.length <= VER) return;
    function chegar() {
      var c = cartas[prox]; prox = (prox + 1) % cartas.length;
      mural.insertBefore(c, mural.firstChild); void c.offsetHeight; c.classList.add('on');
      var vis = [].slice.call(mural.querySelectorAll('.pa-nt.on')); vis[vis.length - 1].classList.remove('on');
    }
    function ligar() { if (!relogio) relogio = setInterval(chegar, 2800); }
    function parar() { clearInterval(relogio); relogio = null; }
    if ('IntersectionObserver' in window) {
      var visto = false;
      new IntersectionObserver(function (es) { visto = es[0].isIntersecting; if (visto && !document.hidden) ligar(); else parar(); }, { threshold: 0.3 }).observe(mural);
      document.addEventListener('visibilitychange', function () { if (document.hidden) parar(); else if (visto) ligar(); });
    } else ligar();
  })();

  /* ---------------- Parceiro: números que sobem contando (preços dos pacotes e os passos 01 a 04) ---------------- */
  if (document.body.classList.contains('negativo')) (function () {
    var alvos = [].slice.call(document.querySelectorAll('.pk-preco b:not(.pk-consulta), .pa-passo .n'));
    function contar(el) {
      if (el._contou) return; el._contou = true;
      var fim = el.textContent, m = /(d+)/.exec(fim); if (!m) return;
      var alvo = +m[1], zeros = m[1].length, ini = performance.now(), dur = alvo > 9 ? 1100 : 700;
      if (calmo || !alvo) return;
      function fmt(v) { var s = String(v); while (s.length < zeros) s = '0' + s; return fim.replace(m[1], s); }
      el.textContent = fmt(0);
      (function passo(agora) {
        var p = Math.min(1, (agora - ini) / dur), e = 1 - Math.pow(1 - p, 3);
        el.textContent = p < 1 ? fmt(Math.round(alvo * e)) : fim;
        if (p < 1) requestAnimationFrame(passo);
      })(ini);
    }
    if ('IntersectionObserver' in window) {
      var io2 = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { contar(e.target); io2.unobserve(e.target); } }); }, { threshold: 0.6 });
      alvos.forEach(function (el) { io2.observe(el); });
    }
  })();

  /* ---------------- Parceiro: o celular do lado do negócio (pedido → aceite → agenda → caixa → resumo) ---------------- */
  var paDemo = document.getElementById('pa-demo');
  if (paDemo) (function () {
    var etapas = [].slice.call(paDemo.querySelectorAll('[data-de],[data-ate]'));
    var passos = [].slice.call(document.querySelectorAll('.pa-passo'));
    var s = -1, relogio = null;
    function por(n) {
      s = n;
      etapas.forEach(function (e) {
        var de = e.getAttribute('data-de'), ate = e.getAttribute('data-ate');
        e.classList.toggle('on', (de == null || n >= +de) && (ate == null || n < +ate));
      });
      passos.forEach(function (p) { var k = +p.getAttribute('data-s'); p.classList.toggle('on', k === n || (n === 3 && k === 2)); });
    }
    if (calmo) { por(4); return; }
    por(0);
    function seguir() { por((s + 1) % 5); }
    function ligar() { if (!relogio) relogio = setInterval(seguir, 2400); }
    function parar() { clearInterval(relogio); relogio = null; }
    if ('IntersectionObserver' in window) {
      var vistos = new Set(), lista = document.querySelector('.pa-passos');
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vistos.add(e.target); else vistos.delete(e.target); }); if (vistos.size && !document.hidden) ligar(); else parar(); }, { threshold: 0.3 });
      io.observe(paDemo); if (lista) io.observe(lista);
    } else ligar();
  })();

  /* ---------------- Parceiro: a cena do lado do negócio, em 5 atos ----------------
     1 o concierge do viajante acha você · 2 reserva no manual (um toque) · 3 no automático a lista cresce
     4 ele chega e você lê o QR Code · 5 receba com cortesia. Mesmo jeito da cena da página inicial:
     tudo vem de (ato, tempo); no modo calmo cada passo aparece pronto e parado. */
  var pcPalco = document.getElementById('pc-palco');
  if (pcPalco) (function () {
    var DUR = [7.5, 7, 8.4, 10.5, 7.5], PASSO = [[1], [2, 3], [4], [5]], TELA = ['', 'espera', 'pedido', 'lista', 'leitor', 'leitor'];
    var quieto = calmo, cena = pcPalco.closest('.pc-cena');
    var botoes = [].slice.call(cena.querySelectorAll('.fx-passo')), legendas = [].slice.call(cena.querySelectorAll('.fx-leg'));
    var rede = pcPalco.querySelector('.pc-rede'), fios = pcPalco.querySelector('.pc-fios'), NS = 'http://www.w3.org/2000/svg';
    var estreito = pcPalco.clientWidth < 600, HUB = estreito ? [50, 66] : [50, 58], VOCE = estreito ? [82, 44] : [80, 34], RY = estreito ? 30 : 36, N = 18;
    var hubEl = pcPalco.querySelector('.pc-hub'), voceEl = pcPalco.querySelector('.pc-voce');
    hubEl.style.top = HUB[1] + '%'; voceEl.style.left = VOCE[0] + '%'; voceEl.style.top = VOCE[1] + '%';
    function linha(x, y, em, cls) {
      var l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', HUB[0]); l.setAttribute('y1', HUB[1]); l.setAttribute('x2', x); l.setAttribute('y2', y);
      l.setAttribute('pathLength', '1'); l.setAttribute('data-em', em); l.setAttribute('data-ate', '3:0');
      if (cls) l.setAttribute('class', cls); fios.appendChild(l);
    }
    function no(x, y, em, cls) {
      var s = document.createElement('i'); s.className = 'pc-no' + (cls ? ' ' + cls : '');
      s.style.left = x + '%'; s.style.top = y + '%'; s.setAttribute('data-em', em); s.setAttribute('data-ate', '3:0'); rede.appendChild(s);
    }
    for (var i = 0; i < N; i++) {
      var f = 0.38 + 0.62 * Math.sqrt((i + 0.6) / N), ang = i * 2.39996 + 0.9;
      var x = HUB[0] + Math.cos(ang) * 44 * f, y = HUB[1] + Math.sin(ang) * RY * f;
      if (Math.abs(x - VOCE[0]) < 12 && Math.abs(y - VOCE[1]) < 14) continue;
      var em = '1:' + (0.9 + i * 0.13).toFixed(2);
      linha(x.toFixed(1), y.toFixed(1), em); no(x.toFixed(1), y.toFixed(1), em);
    }
    linha(VOCE[0], VOCE[1], '1:3.4', 'ouro'); no(VOCE[0], VOCE[1], '1:3.4', 'voce');
    function marca(e) { var a = e.getAttribute('data-em').split(':'), b = (e.getAttribute('data-ate') || '').split(':'); return { e: e, a: +a[0], t: +a[1], so: e.hasAttribute('data-so'), aa: b[0] ? +b[0] : 0, at: +b[1] || 0, on: null }; }
    var marcados = [].slice.call(pcPalco.querySelectorAll('[data-em]')).map(marca);
    // ato 4: a tela se divide 1 → 2 → 4 → 8 (no celular, empilhado)
    var tls = [].slice.call(pcPalco.querySelectorAll('.pc-tl')), nTl = -1;
    function grade(c) {
      var e = pcPalco.clientWidth < 700, cols = c <= 1 ? 1 : e ? (c <= 2 ? 1 : 2) : (c <= 4 ? 2 : 4), lin = Math.ceil(Math.max(c, 1) / cols);
      if (!e && c === 2) { cols = 2; lin = 1; }
      tls.forEach(function (el, i) {
        var k = i < c ? i : i, cc = i < c ? cols : (e ? 2 : 4), ll = i < c ? lin : (e ? 4 : 2);
        el.style.setProperty('--x', (k % cc) * 100 / cc); el.style.setProperty('--y', Math.floor(k / cc) * 100 / ll);
        el.style.setProperty('--w', 100 / cc); el.style.setProperty('--h', 100 / ll);
      });
    }
    var telas = [].slice.call(pcPalco.querySelectorAll('.pc-tela')), itens = [].slice.call(pcPalco.querySelectorAll('.pc-item')), contador = document.getElementById('pc-n');
    var ato = 1, t = 0, rodando = false, ultimo = 0, visivel = false;
    function chega(a, t0) { return ato > a || (ato === a && t >= t0); }
    function passoDe(a) { for (var k = 0; k < PASSO.length; k++) if (PASSO[k].indexOf(a) >= 0) return k; return 0; }
    function aplicar() {
      var pa = passoDe(ato), feito = t, total = 0;
      PASSO[pa].forEach(function (a) { total += DUR[a - 1]; if (a < ato) feito += DUR[a - 1]; });
      botoes.forEach(function (b, i) {
        var on = i === pa;
        if (b._on !== on) { b._on = on; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }
        b.style.setProperty('--p', on ? Math.min(1, feito / total).toFixed(3) : (i < pa ? 1 : 0));
      });
      legendas.forEach(function (l, i) { var on = i === ato - 1; if (l._on !== on) { l._on = on; l.classList.toggle('on', on); } });
      marcados.forEach(function (m) {
        var on = m.so ? (ato === m.a && t >= m.t) : chega(m.a, m.t);
        if (on && m.aa && chega(m.aa, m.at)) on = false;
        if (m.on !== on) { m.on = on; m.e.classList.toggle('on', on); }
      });
      telas.forEach(function (e) { e.classList.toggle('on', e.getAttribute('data-tela') === TELA[ato]); });
      for (var k = 1; k <= 5; k++) pcPalco.classList.toggle('a' + k, k === ato);
      var c = 0; tls.forEach(function (e) { if (e.classList.contains('on')) c++; }); if (c !== nTl) { nTl = c; grade(c); }
      var n = 4; itens.forEach(function (e) { if (e.classList.contains('on')) n++; });
      if (contador && contador.textContent !== String(n)) contador.textContent = n;
    }
    function quadro(agora) {
      if (!rodando) return;
      var dt = ultimo ? Math.min(0.1, (agora - ultimo) / 1000) : 0; ultimo = agora; t += dt;
      if (t >= DUR[ato - 1]) { ato = ato % 5 + 1; t = 0; }
      aplicar(); requestAnimationFrame(quadro);
    }
    function ligar() { if (rodando || quieto) return; rodando = true; ultimo = 0; requestAnimationFrame(quadro); }
    function desligar() { rodando = false; }
    botoes.forEach(function (b, i) {
      b.addEventListener('click', function () { var p = PASSO[i]; ato = quieto ? p[p.length - 1] : p[0]; t = quieto ? DUR[ato - 1] - 0.01 : 0; aplicar(); });
    });
    if (quieto) { ato = 3; t = DUR[2] - 0.01; }
    // para conferir um quadro parado: ?pquadro=3:5 (ato:segundos)
    var qd = /[?&]pquadro=(\d):([\d.]+)/.exec(location.search);
    if (qd) { ato = +qd[1]; t = +qd[2]; quieto = true; }
    aplicar();
    window.addEventListener('resize', function () { nTl = -1; aplicar(); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel && !document.hidden) ligar(); else desligar(); }, { threshold: 0.2 }).observe(pcPalco);
    } else ligar();
    document.addEventListener('visibilitychange', function () { if (document.hidden) desligar(); else if (visivel) ligar(); });
  })();

  /* ---------------- Cidades: foto da cidade troca no hover; o clique abre a cidade num modal ---------------- */
  var cidPalco = document.querySelector('.cid-palco');
  if (cidPalco) (function () {
    var fotos = cidPalco.querySelector('.cid-fotos'), nome = document.getElementById('cid-nome'), cred = document.getElementById('cid-cred');
    var links = [].slice.call(document.querySelectorAll('.cid-chips [data-cid]'));
    var modal = document.getElementById('cid-modal'), quadro = document.getElementById('cid-quadro');
    var capas = {}, atual = null, local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    var pedido = (location.search.match(/[?&]motor=([^&]+)/) || [])[1];
    function motor() {
      if (local && pedido) return Promise.resolve(decodeURIComponent(pedido).replace(/\/+$/, ''));
      return fetch('/motor.json', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (x) { return String((x && x.motor) || '').replace(/\/+$/, ''); });
    }
    function mostrar(a) {
      if (!a || a === atual) return;
      atual = a; links.forEach(function (l) { l.classList.toggle('on', l === a); });
      nome.textContent = a.textContent; nome.classList.remove('troca'); void nome.offsetWidth; nome.classList.add('troca');
      var c = capas[a.getAttribute('data-cid')];
      if (c) { cred.hidden = false; cred.textContent = (doc.getAttribute('data-idioma') === 'en' ? 'Photo: ' : 'Foto: ') + c.autor + ' · ' + c.licenca; cred.href = c.fonte; } else cred.hidden = true;
      if (!c) return;
      var velha = fotos.querySelector('img.on');
      var nova = new Image(); nova.alt = ''; nova.decoding = 'async'; nova.src = c.url;
      fotos.appendChild(nova);
      function entra() { requestAnimationFrame(function () { requestAnimationFrame(function () {
        nova.classList.add('on'); if (velha) { velha.classList.remove('on'); velha.classList.add('sai'); setTimeout(function () { if (velha.parentNode) velha.parentNode.removeChild(velha); }, 1200); }
      }); }); }
      if (nova.complete) entra(); else { nova.onload = entra; nova.onerror = function () { nova.remove(); }; }
    }
    links.forEach(function (a) {
      a.addEventListener('mouseenter', function () { mostrar(a); });
      a.addEventListener('focus', function () { mostrar(a); });
      a.addEventListener('click', function (e) {
        if (!modal || !modal.showModal || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); mostrar(a);
        var src = a.getAttribute('href') + '?idioma=' + (doc.getAttribute('data-idioma') || 'pt') + (local && pedido ? '&motor=' + pedido : '');
        if (quadro.getAttribute('src') !== src) quadro.setAttribute('src', src);
        quadro.title = a.textContent; modal.showModal();
      });
    });
    if (modal) {
      document.getElementById('cid-fechar').addEventListener('click', function () { modal.close(); });
      modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    }
    // capas das cidades vêm do motor (fotos com licença livre e crédito); sem motor, fica a foto do site
    motor().then(function (m) { return fetch(m + '/cidades', { headers: { Accept: 'application/json' } }); })
      .then(function (r) { return r.json(); })
      .then(function (x) { (x.cidades || []).forEach(function (c) { if (c.capa && c.capa.url) capas[c.slug] = c.capa; }); atual = null; mostrar(links[0]); })
      .catch(function () {});
    nome.textContent = links[0] ? links[0].textContent : '';
  })();

  var fxPalco = document.getElementById('fx-palco');
  if (fxPalco) (function () {
    var LUG = [["Cozinha Caiçara Água Fria","Ubatuba",125],["Rancho Quaresmeira Lilás","Iguape",80],["Quiosque Brisa de Março","Caraguatatuba",140],["Bistrô Ipê da Ladeira","Cananéia",125],["Mesa Trilho Velho","Cananéia",115],["Fogão a Lenha Bromélia Rubi","Socorro",75],["Cozinha da Roça Rio Manso","Serra Negra",80],["Forno Pitanga Madura","São Bento do Sapucaí",110],["Café Remanso Claro","São Bento do Sapucaí",30],["Empório Uvaia Mansa","Embu das Artes",50],["Bar Orvalho Novo","Serra Negra",80],["Balcão Jequitibá Antigo","Bertioga",75],["Cervejaria Coqueiro Torto","Socorro",65],["Brassagem Araçá Doce","Cunha",55],["Quiosque Céu de Agosto","Caraguatatuba",50],["Barraca Siriema Alegre","Bertioga",40],["Adega Cuíca do Vale","Serra Negra",115],["Aula de Surf Juçara do Morro","Ubatuba",150],["Surf Clube Cambuci Dourado","Cananéia",190],["Aula de Surf Araucária Torta","Ubatuba",165],["Ioga Peroba Rosa","Bertioga",60],["Espaço Guapuruvu Velho","Cananéia",60],["Escalada Grumixama Azul","São Luiz do Paraitinga",285],["Rocha Viva Embaúba Prata","Holambra",235],["Remada Maré de Lua","Caraguatatuba",95],["Aula de Cozinha Cajá Manso","Águas de Lindóia",205],["Saveiro Jacatirão","Iguape",210],["Escuna Pé de Serra Alta","Iguape",235],["Lancha Taioba Verde","São Sebastião",200],["Trilha das Águas Garoupa Mansa","Cunha",145],["Roteiro Biguá Sereno","Águas de Lindóia",115],["Trilha Pinha Seca","Campos do Jordão",110],["Caminhos Sabiá da Tarde","Caraguatatuba",80],["Rafting Fim de Tarde","Holambra",115],["Corredeira Canoa Lenta","Holambra",125],["Spa Manacá Branco","Analândia",205],["Refúgio Saracura Mansa","Serra Negra",345],["Mãos de Vento Nordeste","Cunha",215],["Termas Serra Azulada","Socorro",120],["Barbearia Sapucaia","Serra Negra",60],["Ateliê Pedra do Vigia","São Francisco Xavier",140],["Olaria Areia Fina Leste","Analândia",120],["Casa da Memória Marola Mansa","Socorro",35],["Caminhada Histórica Mirante Calmo","Analândia",60],["Pousada Neblina Clara","Embu das Artes",450],["Pousada Ingá Doce","Santo Antônio do Pinhal",525],["Pousada Tiê-Sangue","Caraguatatuba",490],["Pousada Sol de Inverno","Santo Antônio do Pinhal",600],["Hotel Canela-Sassafrás","Campos do Jordão",675],["Chalé Tucano Bico-Verde","Iguape",380],["Balada Tambor de Areia","Holambra",60],["Clube Estrela Cadente Leste","Cananéia",80],["Balada Cigarra Elétrica","Socorro",115],["Clube Coruja Acordada","Bertioga",75],["Balada Vagalume Azul","Holambra",55],["Bar Neon do Cais","Holambra",85],["Lounge Sereno da Madrugada","São Sebastião",40],["Bar Lua Cheia de Março","São Sebastião",80],["Lounge Maré Alta Noturna","Brotas",75],["Pousada Pinheirinho Bravo","Ubatuba",570],["Hotel Boto Cinza","Socorro",860],["Pousada Bambuzal Sereno","Holambra",400],["Empório Jabuticaba Preta","Analândia",35],["Trilha das Águas Mangue Manso","Santo Antônio do Pinhal",150],["Chalé Restinga Alta","Cananéia",815],["Pousada Ostra Clara","Iguape",405]];
    var ESC = ['Pousada Pinheirinho Bravo', 'Cozinha Caiçara Água Fria', 'Aula de Surf Juçara do Morro'];
    var DUR = [7.5, 8, 6.5, 9.5, 7, 11.5];
    var TROCAS = [[1, 0.8, 2.4], [2, 4.4, 6.0], [1, 8.0, 9.6]];   // ato 6: [qual escolhido, ida, volta]
    var palco = fxPalco, cel = palco.querySelector('.fx-cel');
    var botoes = [].slice.call(document.querySelectorAll('.fx-passo'));
    var legendas = [].slice.call(document.querySelectorAll('.fx-leg'));
    var telas = {}; palco.querySelectorAll('.fx-tela').forEach(function (e) { telas[e.getAttribute('data-tela')] = e; });
    function marca(e, attr) { var a = e.getAttribute(attr).split(':'), b = (e.getAttribute('data-ate') || '').split(':'); return { e: e, a: +a[0], t: +a[1], so: e.hasAttribute('data-so'), aa: b[0] ? +b[0] : 0, at: +b[1] || 0, on: null }; }
    var marcados = [].slice.call(palco.querySelectorAll('[data-em]')).map(function (e) { return marca(e, 'data-em'); });
    var escolhas = [].slice.call(palco.querySelectorAll('[data-esc]')).map(function (e) { return marca(e, 'data-esc'); });
    var hud = palco.querySelector('.fx-hud'), n1 = document.getElementById('fx-n1'), n2 = document.getElementById('fx-n2'), n3 = document.getElementById('fx-n3');
    var cv = palco.querySelector('canvas'), cx = cv.getContext('2d');
    var W = 0, H = 0, dpr = 1, hubX = 0, hubY = 0, nos = [], idxEsc = [], estreito = false;
    function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function lerp(a, b, v) { return a + (b - a) * v; }
    function idi() { return doc.getAttribute('data-idioma') || 'pt'; }
    function tt(c) { return texto(c, idi()); }
    function medir() {
      dpr = Math.min(2, window.devicePixelRatio || 1); W = palco.clientWidth; H = palco.clientHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      estreito = W < 700;
      var rx, ry;
      if (estreito) { var topo = 112; hubX = W / 2; hubY = topo + (cel.offsetTop - topo) / 2; rx = W / 2 - 18; ry = (cel.offsetTop - topo) / 2 - 12; }
      else { var esq = cel.offsetLeft + cel.offsetWidth; hubX = esq + (W - esq) / 2; hubY = H / 2 - 34; rx = Math.min((W - esq) / 2 - 30, 330); ry = H / 2 - 80; }
      var N = LUG.length; idxEsc = [];
      nos = LUG.map(function (l, i) {
        var f = Math.sqrt((i + 0.6) / N), ang = i * 2.39996 + 0.5, r = 0.26 + 0.74 * f;
        var e = ESC.indexOf(l[0]);
        if (e >= 0) idxEsc[e] = i;
        return { x: hubX + Math.cos(ang) * rx * r, y: hubY + Math.sin(ang) * ry * r, nome: l[0], preco: l[2], esc: e,
          cheio: e < 0 && rnd(i + 7) < 0.2, ida: 0.4 + i * 0.028, rapido: e >= 0 || rnd(i + 11) < 0.34,
          volta: 0.4 + i * 0.028 + 0.6 + ((e >= 0 || rnd(i + 11) < 0.34) ? 0.25 + rnd(i + 3) * 0.3 : 1.1 + rnd(i + 3) * 1.8),
          rot: e >= 0 || i % (estreito ? 13 : 9) === 4 };
      });
    }
    var caixas = [];
    var AZUL = '#0A6E8C', VERDE = '#2E8B57', CINZA = '#A3ABB0', VERDE_F = '#1F6E43', TINTA = '#16191C';
    function ponto(x, y, r, cor, a) { if (a <= 0) return; cx.globalAlpha = a; cx.fillStyle = cor; cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill(); }
    function halo(x, y, r, cor, a) { if (a <= 0) return; cx.globalAlpha = a; var g = cx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, cor); g.addColorStop(1, 'rgba(0,0,0,0)'); cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, r, 0, 6.2832); cx.fill(); }
    function raio(n, t0, t1, t, volta, cor) {          // a mensagem viajando entre o concierge e o lugar
      var v = (t - t0) / (t1 - t0); if (v <= 0 || v >= 1) return;
      var e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2;
      var x0 = volta ? n.x : hubX, y0 = volta ? n.y : hubY, x1 = volta ? hubX : n.x, y1 = volta ? hubY : n.y;
      var x = lerp(x0, x1, e), y = lerp(y0, y1, e), xr = lerp(x0, x1, Math.max(0, e - 0.25)), yr = lerp(y0, y1, Math.max(0, e - 0.25));
      var g = cx.createLinearGradient(xr, yr, x, y); g.addColorStop(0, 'rgba(10,110,140,0)'); g.addColorStop(1, cor);
      cx.globalAlpha = 0.9; cx.strokeStyle = g; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(xr, yr); cx.lineTo(x, y); cx.stroke();
      halo(x, y, 10, cor, 0.5); ponto(x, y, 3, cor, 1);
    }
    function rotulo(n, sub, cor, a) {
      if (a <= 0) return;
      cx.font = '600 11.5px Inter, system-ui, sans-serif'; cx.textBaseline = 'middle'; cx.textAlign = 'left';
      var nome = n.nome, w = Math.max(cx.measureText(nome).width, sub ? cx.measureText(sub).width : 0) + 16, h = sub ? 36 : 22;
      var x = n.x + 10, y = n.y - h / 2;
      if (x + w > W - 6) x = n.x - 10 - w;
      function bate(px, py) { return caixas.some(function (b) { return px < b[0] + b[2] + 4 && b[0] < px + w + 4 && py < b[1] + b[3] + 4 && b[1] < py + h + 4; }); }
      var cima = estreito ? 92 : 6, baixo = estreito ? cel.offsetTop - 6 : H - 84;
      if (y < cima) y = cima; if (y + h > baixo) y = baixo - h;
      if (bate(x, y)) { var x2 = x > n.x ? n.x - 10 - w : n.x + 10; if (x2 >= 6 && x2 + w <= W - 6 && !bate(x2, y)) x = x2; else if (n.esc < 0) return; }
      caixas.push([x, y, w, h]);
      cx.globalAlpha = a * 0.96; cx.fillStyle = '#FFFFFF'; cx.beginPath();
      if (cx.roundRect) cx.roundRect(x, y, w, h, 9); else cx.rect(x, y, w, h); cx.fill(); cx.strokeStyle = '#E2DED4'; cx.lineWidth = 1; cx.stroke();
      cx.globalAlpha = a; cx.fillStyle = TINTA; cx.fillText(nome, x + 8, y + (sub ? 12 : 11));
      if (sub) { cx.fillStyle = cor; cx.fillText(sub, x + 8, y + 26); }
    }
    function caixa(x, y, w, h, r) { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); }
    function alvo() { return [cel.offsetLeft + cel.offsetWidth / 2, cel.offsetTop + Math.min(150, cel.offsetHeight * 0.3)]; }
    function bate(x, y, w, h) { return caixas.some(function (b) { return x < b[0] + b[2] + 4 && b[0] < x + w + 4 && y < b[1] + b[3] + 4 && b[1] < y + h + 4; }); }
    function pontinhos(x, y, a, t, cor) {               // "digitando…": três pontos que pulsam
      for (var k = 0; k < 3; k++) ponto(x + k * 7, y, 2.3, cor, a * (0.35 + 0.65 * Math.max(0, Math.sin(t * 7 - k * 0.9))));
    }
    // o balão em cima da bolinha: primeiro carregando, depois a resposta (e a etiqueta de quem responde na hora)
    function balao(n, t) {
      var esperando = t < n.volta, a = cl((t - n.ida - 0.6) / 0.25) * (1 - cl((t - n.volta - 0.75) / 0.2));
      if (a <= 0) return;
      cx.font = '600 11.5px Inter, system-ui, sans-serif'; cx.textBaseline = 'middle'; cx.textAlign = 'left';
      var sub = esperando ? '' : (n.cheio ? tt('fx.cs') : tt('fx.cl') + ' · R$ ' + n.preco);
      var w = Math.max(cx.measureText(n.nome).width, sub ? cx.measureText(sub).width : 34) + 18, h = 38;
      var etq = !esperando && n.rapido && !n.cheio, we = 0;
      if (etq) { cx.font = '700 10px Inter, system-ui, sans-serif'; we = cx.measureText(tt('fx.rh')).width + 14; }
      var x = n.x - w / 2, y = n.y - 12 - h, ht = etq ? h + 18 : h, yt = y - (etq ? 18 : 0);
      x = Math.max(6, Math.min(W - 6 - w, x));
      var cima = estreito ? 92 : 6; if (yt < cima) { y += cima - yt; yt = cima; }
      if (bate(x, yt, w, ht) && n.esc < 0) return;
      caixas.push([x, yt, w, ht]);
      var pop = esperando ? 1 : 1 + 0.12 * Math.max(0, 1 - (t - n.volta) / 0.18);
      cx.save(); cx.translate(n.x, n.y - 10); cx.scale(pop, pop); cx.translate(-n.x, -(n.y - 10));
      var cor = esperando ? AZUL : (n.cheio ? '#6B757B' : VERDE);
      cx.globalAlpha = a; cx.fillStyle = '#FFFFFF'; caixa(x, y, w, h, 10); cx.fill();
      cx.globalAlpha = a * 0.9; cx.strokeStyle = cor; cx.lineWidth = 1.2; caixa(x, y, w, h, 10); cx.stroke();
      cx.globalAlpha = a; cx.fillStyle = '#FFFFFF'; cx.beginPath(); cx.moveTo(n.x - 6, y + h - 0.5); cx.lineTo(n.x, y + h + 7); cx.lineTo(n.x + 6, y + h - 0.5); cx.fill();
      cx.globalAlpha = a; cx.font = '600 11.5px Inter, system-ui, sans-serif'; cx.fillStyle = TINTA; cx.fillText(n.nome, x + 9, y + 12);
      if (esperando) pontinhos(x + 12, y + 27, a, t + n.ida * 3, AZUL);
      else { cx.fillStyle = cor; cx.fillText(sub, x + 9, y + 27); }
      if (etq) {
        cx.font = '700 10px Inter, system-ui, sans-serif'; var xe = x + (w - we) / 2;
        cx.globalAlpha = a; cx.fillStyle = VERDE_F; caixa(xe, yt, we, 15, 7.5); cx.fill();
        cx.fillStyle = '#FFFFFF'; cx.fillText(tt('fx.rh'), xe + 7, yt + 8);
      }
      cx.restore();
    }
    // a resposta voando de volta para o concierge (o celular só recebe o panorama já montado, no ato 3)
    function voo(n, t, grande) {
      var v = (t - n.volta - (grande ? 0.75 : 0.15)) / 0.75; if (v <= 0 || v >= 1) return;
      var e = v * v * (3 - 2 * v), p = [hubX, hubY], x0 = n.x, y0 = n.y - (grande ? 30 : 10);
      var mx = (x0 + p[0]) / 2, my = Math.min(y0, p[1]) - 60;
      var x = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * p[0], y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * p[1];
      var cor = n.cheio ? CINZA : VERDE_F, a = 1 - cl((v - 0.75) / 0.25);
      if (grande && !n.cheio) {
        cx.font = '700 11px Inter, system-ui, sans-serif'; cx.textBaseline = 'middle'; cx.textAlign = 'center';
        var s = 'R$ ' + n.preco, w = cx.measureText(s).width + 16, k = 1 - 0.35 * e;
        cx.save(); cx.translate(x, y); cx.scale(k, k);
        cx.globalAlpha = a; cx.fillStyle = cor; caixa(-w / 2, -10, w, 20, 10); cx.fill();
        cx.fillStyle = '#FFFFFF'; cx.fillText(s, 0, 1); cx.restore();
      } else { halo(x, y, 9, cor, a * 0.7); cx.globalAlpha = a; cx.fillStyle = cor; caixa(x - 7, y - 4.5, 14, 9, 4.5); cx.fill(); }
    }
    // o concierge manda o panorama montado para o celular (só ida: nada volta do celular)
    function panorama(t0, t1, t) {
      var v = (t - t0) / (t1 - t0); if (v <= 0 || v >= 1) return;
      var e = v < 0.5 ? 2 * v * v : 1 - Math.pow(-2 * v + 2, 2) / 2, p = alvo();
      var mx = (hubX + p[0]) / 2, my = Math.min(hubY, p[1]) - 50;
      var x = (1 - e) * (1 - e) * hubX + 2 * (1 - e) * e * mx + e * e * p[0], y = (1 - e) * (1 - e) * hubY + 2 * (1 - e) * e * my + e * e * p[1];
      var a = 1 - cl((v - 0.8) / 0.2);
      halo(x, y, 10, VERDE, a * 0.6); cx.globalAlpha = a; cx.fillStyle = VERDE; caixa(x - 8, y - 5, 16, 10, 5); cx.fill();
    }
    function desenhar(ato, t) {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      var geral = ato === 5 ? 0.2 : 1;
      var aHub = (ato === 1 ? cl((t - 3.0) / 0.8) : 1) * geral;
      var foco = ato === 4 ? cl((t - 3.0) / 0.6) : (ato === 6 ? 1 : 0);
      nos.forEach(function (n, i) {
        var a, cor, r = 2.6, chegou = false, voltou = false;
        if (ato === 1) { a = cl((t - 3.6 - i * 0.025) / 0.4) * 0.5; cor = '#8FB8C6'; }
        else if (ato === 2) { chegou = t >= n.ida + 0.6; voltou = t >= n.volta + 0.6; a = chegou ? 1 : 0.45; cor = voltou ? (n.cheio ? CINZA : VERDE) : (chegou ? AZUL : '#8FB8C6'); if (chegou && !voltou) r = 3.4; }
        else { cor = n.cheio ? CINZA : VERDE; a = 1; if (n.esc < 0) a = lerp(1, 0.16, foco); else r = lerp(2.6, 5.5, foco); }
        a *= geral;
        var fio = ato === 2 ? (chegou ? 0.1 : 0) : ato === 3 ? 0.1 : ato >= 4 ? (n.esc >= 0 ? lerp(0.1, 0.35, foco) : lerp(0.1, 0.02, foco)) : 0;
        if (fio > 0 && ato !== 5) { cx.globalAlpha = fio; cx.strokeStyle = cor; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(hubX, hubY); cx.lineTo(n.x, n.y); cx.stroke(); }
        halo(n.x, n.y, r * 3.5, cor, a * 0.14); ponto(n.x, n.y, r, cor, a);
      });
      if (ato === 2) nos.forEach(function (n) {
        raio(n, n.ida, n.ida + 0.6, t, false, AZUL);
        if (!n.rot && t >= n.ida + 0.6 && t < n.volta) { cx.globalAlpha = 0.95; cx.fillStyle = '#FFFFFF'; caixa(n.x - 11, n.y - 19, 22, 11, 5.5); cx.fill(); cx.strokeStyle = '#D5E3E8'; cx.lineWidth = 1; cx.stroke(); pontinhos(n.x - 6, n.y - 13.5, 0.9, t + n.ida * 3, AZUL); }
        if (!n.rot && t >= n.volta && t < n.volta + 0.25) { cx.globalAlpha = 1 - (t - n.volta) / 0.25; cx.fillStyle = n.cheio ? CINZA : VERDE; caixa(n.x - 7, n.y - 17, 14, 9, 4.5); cx.fill(); }
        voo(n, t, n.rot);
      });
      if (ato === 3) for (var k = 0; k < 12; k++) panorama(0.15 + k * 0.09, 0.95 + k * 0.09, t);
      if (ato === 4) ESC.forEach(function (x, e) { var n = nos[idxEsc[e]]; if (!n) return; raio(n, 3.4 + e * 0.18, 4.1 + e * 0.18, t, false, '#08566E'); raio(n, 4.6 + e * 0.18, 5.3 + e * 0.18, t, true, VERDE); });
      if (ato === 6) TROCAS.forEach(function (q) { var n = nos[idxEsc[q[0]]]; if (!n) return; raio(n, q[1], q[1] + 0.6, t, false, '#08566E'); raio(n, q[2] - 0.7, q[2] - 0.1, t, true, VERDE); });
      // o concierge no centro: ondas enquanto pergunta
      if (ato === 2) for (var w = 0; w < 3; w++) { var o = (t * 0.7 + w / 3) % 1; cx.globalAlpha = (1 - o) * 0.4 * cl(6.5 - t); cx.strokeStyle = AZUL; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(hubX, hubY, 26 + o * (estreito ? 70 : 120), 0, 6.2832); cx.stroke(); }
      halo(hubX, hubY, 80, 'rgba(10,110,140,0.55)', 0.3 * aHub); ponto(hubX, hubY, 27, '#E3EEF1', aHub); ponto(hubX, hubY, 24, '#FFFFFF', aHub);
      if (aHub > 0) {
        cx.globalAlpha = aHub; cx.textAlign = 'center'; cx.textBaseline = 'middle';
        cx.font = '700 15px Poppins, system-ui, sans-serif'; cx.fillStyle = '#0A6E8C'; cx.fillText('Bor', hubX - 7, hubY + 1);
        cx.fillStyle = '#E9A23B'; cx.fillText('aí', hubX + 12, hubY + 1);
        cx.font = '600 12px Inter, system-ui, sans-serif'; cx.fillStyle = '#08566E'; cx.fillText(tt('fx.ch'), hubX, hubY + 40);
      }
      // nomes dos lugares (os escolhidos primeiro; um nome nunca cobre outro)
      caixas = [];
      nos.slice().sort(function (a, b) { return (b.esc >= 0) - (a.esc >= 0); }).forEach(function (n) {
        if (!n.rot) return;
        if (ato === 2) balao(n, t);
        else if (ato === 3 && n.esc < 0) rotulo(n, null, '', cl(1 - t / 0.8));
        else if ((ato === 4 || ato === 6) && n.esc >= 0) {
          var aR = ato === 4 ? cl((t - 3.0) / 0.5) * (estreito ? 1 - cl((t - 5.1) / 0.3) : 1) : 1, ok = ato === 6 || t >= 5.3 + n.esc * 0.18;
          rotulo(n, ok ? tt('fx.cr') : 'R$ ' + n.preco, ok ? VERDE : AZUL, aR);
        }
      });
      cx.globalAlpha = 1;
    }
    var ato = 1, t = 0, rodando = false, ultimo = 0, visivel = false, raf = 0;
    function chega(a, t0) { return ato > a || (ato === a && t >= t0); }
    function aplicar() {
      var pa = Math.floor((ato - 1) / 2), feito = (ato % 2 === 0 ? DUR[ato - 2] : 0) + t;
      botoes.forEach(function (b, i) {
        var on = i === pa;
        if (b._on !== on) { b._on = on; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }
        b.style.setProperty('--p', on ? Math.min(1, feito / (DUR[2 * i] + DUR[2 * i + 1])).toFixed(3) : (i < pa ? 1 : 0));
        b.classList.toggle('seg', on && ato % 2 === 0);
      });
      legendas.forEach(function (l, i) { var on = i === ato - 1; if (l._on !== on) { l._on = on; l.classList.toggle('on', on); } });
      marcados.forEach(function (m) {
        var on = m.so ? (ato === m.a && t >= m.t) : chega(m.a, m.t);
        if (on && m.aa && chega(m.aa, m.at)) on = false;
        if (m.on !== on) { m.on = on; m.e.classList.toggle('on', on); }
      });
      escolhas.forEach(function (m) { var on = chega(m.a, m.t); if (m.on !== on) { m.on = on; m.e.classList.toggle('esc', on); } });
      var tela = ato <= 2 ? 'chat' : ato === 3 ? (t >= 1.4 ? 'pano' : 'chat') : ato === 4 ? (t >= 6.4 ? 'qr' : 'pano') : ato === 5 ? 'qr' : 'chat2';
      for (var nome in telas) telas[nome].classList.toggle('on', nome === tela);
      hud.classList.toggle('on', ato === 2 || ato === 3);
      palco.classList.toggle('viagem', ato === 5);
      if (ato === 2 || ato === 3) {
        var lug = 0, resp = 0;
        nos.forEach(function (n) { if (ato === 3 || t >= n.ida + 0.6) lug++; if (ato === 3 || t >= n.volta + (n.rot ? 1.5 : 0.9)) resp++; });
        n1.textContent = lug; n2.textContent = lug * 3; n3.textContent = resp * 3;
      }
    }
    function quadro(agora) {
      if (!rodando) return;
      var dt = ultimo ? Math.min(0.1, (agora - ultimo) / 1000) : 0; ultimo = agora; t += dt;
      if (t >= DUR[ato - 1]) { ato = ato % 6 + 1; t = 0; }
      // o laço nunca morre: se um quadro der erro, o próximo segue
      try { aplicar(); desenhar(ato, t); } catch (err) { if (window.console) console.error(err); }
      raf = requestAnimationFrame(quadro);
    }
    function ligar() { if (rodando || calmo) return; rodando = true; ultimo = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(quadro); }
    function desligar() { rodando = false; cancelAnimationFrame(raf); }
    function irPara(i) { ato = i + 1; t = calmo ? DUR[i] - 0.01 : 0; aplicar(); desenhar(ato, t); }
    botoes.forEach(function (b, i) { b.addEventListener('click', function () { irPara(calmo ? 2 * i + 1 : 2 * i); }); });
    function refazer() { medir(); desenhar(ato, t); }
    medir();
    if (calmo) { ato = 2; t = DUR[1] - 0.01; }
    // para conferir um quadro parado: ?quadro=2:3.5 (ato:segundos)
    var qd = /[?&]quadro=(\d):([\d.]+)/.exec(location.search);
    if (qd) { ato = +qd[1]; t = +qd[2]; calmo = true; }
    aplicar(); desenhar(ato, t);
    window.addEventListener('resize', refazer);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refazer);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel && !document.hidden) ligar(); else desligar(); }, { threshold: 0, rootMargin: "0px 0px 20% 0px" }).observe(palco);
    } else ligar();
    document.addEventListener('visibilitychange', function () { if (document.hidden) desligar(); else if (visivel) ligar(); });
  })();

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

  /* ---------------- voltar ao topo ---------------- */
  (function () {
    var flut = document.querySelector('.topo-flut');
    var marca = document.querySelector('.topo-site .marca');
    function mostrar() { if (flut) flut.classList.toggle('on', window.scrollY > window.innerHeight * 1.2); }
    document.querySelectorAll('[data-topo]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: calmo ? 'auto' : 'smooth' });
        if (marca) marca.focus({ preventScroll: true });
      });
    });
    window.addEventListener('scroll', mostrar, { passive: true });
    mostrar();
  })();

  /* ---------------- começar ---------------- */
  aplicarIdioma(idiomaInicial(), false);
  topoRolou(); rolarParalaxe();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { moverPilulaIdioma(); moverPilulaAbas(); });
})();
