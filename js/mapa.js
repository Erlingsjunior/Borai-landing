/* Mapa de ruas da Central Boraí (o zoom do globo termina aqui).
 * Mapa gratuito e sem chave: OpenFreeMap (dados do OpenStreetMap, © OpenMapTiles), desenhado com a MapLibre GL JS,
 * hospedada no nosso site (js/vendor, licença BSD em js/vendor/maplibre-gl-LICENSE.txt). Só carrega quando abre.
 * Todo lugar tem o símbolo do seu tipo (bar, restaurante, hospedagem…), de verdade ou de exemplo; o exemplo tem
 * contorno tracejado e a etiqueta "Exemplo". Os que se encostam na tela viram um grupo com o símbolo do tipo que
 * mais aparece e o número; tocar aproxima. Tocar num símbolo abre o cartão do lugar, com a conversa e o envio de
 * promoção. Os símbolos são da página (não do desenho do mapa): saem no print e na impressão. Pessoas não entram. */
(function () {
  "use strict";
  var ESTILO = "https://tiles.openfreemap.org/styles/liberty";
  var CREDITO = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>';
  var icone = function (id) { return '<svg class="ic" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var GRUPOS = {
    bar: { nome: "Bares", um: "Bar", cor: "#E0892B", tipos: ["bar", "pub"], ic: "i-copo" },
    restaurante: { nome: "Restaurantes", um: "Restaurante", cor: "#D2483A", tipos: ["restaurante"], ic: "i-talher" },
    hospedagem: { nome: "Hospedagem", um: "Hospedagem", cor: "#2F7FB8", tipos: ["pousada", "hotel", "casa"], ic: "i-cama" },
    passeio: { nome: "Passeios", um: "Passeio", cor: "#2E9E6E", tipos: ["passeio"], ic: "i-trilha" },
    loja: { nome: "Lojas", um: "Loja", cor: "#8A5CC2", tipos: ["loja"], ic: "i-sacola" },
    outro: { nome: "Outros", um: "Lugar", cor: "#6B7280", tipos: ["servico", "transporte", "outro", ""], ic: "i-lugar" },
  };
  function grupoDe(tipo) {
    for (var k in GRUPOS) if (GRUPOS[k].tipos.indexOf(tipo || "") >= 0) return k;
    return "outro";
  }
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var sem = function (s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };

  var carregando = null;
  function carregarBiblioteca() {
    if (window.maplibregl) return Promise.resolve(window.maplibregl);
    if (carregando) return carregando;
    carregando = new Promise(function (ok, falha) {
      var css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "/css/vendor/maplibre-gl-5.24.2.css";
      document.head.appendChild(css);
      var s = document.createElement("script");
      s.src = "/js/vendor/maplibre-gl-5.24.2.js";
      s.onload = function () { ok(window.maplibregl); };
      s.onerror = function () { carregando = null; falha(new Error("não carregou o mapa")); };
      document.head.appendChild(s);
    });
    return carregando;
  }

  /**
   * @param {HTMLElement} caixa onde o mapa entra
   * @param {{ lugares: any[], cidades: any[], semEndereco?: any[] }} dados vindos de GET /admin/borai/mapa
   * @param {{ centro?: {lat:number,lng:number}, zoom?: number, aoVoltar?: Function, api: Function, balao?: Function, avisar?: Function, haQuanto?: Function }} op
   */
  window.BoraiMapa = function (caixa, dados, op) {
    op = op || {};
    var estado = { exemplos: false, grupos: Object.keys(GRUPOS).reduce(function (o, k) { o[k] = true; return o; }, {}) };
    var marcadores = [];
    var mapa = null;
    var pronto = false, prazo = null, espera = null, aberto = null;

    caixa.innerHTML =
      '<div class="mp-topo">' +
      '<button type="button" class="mp-voltar">← Voltar ao planeta</button>' +
      '<label class="mp-busca"><input type="search" placeholder="Ir para cidade ou lugar" list="mp-sugestoes" aria-label="Ir para cidade ou lugar"><datalist id="mp-sugestoes"></datalist></label>' +
      '<div class="mp-zoom"><button type="button" data-z="1" aria-label="Aproximar">+</button><button type="button" data-z="-1" aria-label="Afastar">−</button></div>' +
      "</div>" +
      '<div class="mp-filtros"></div>' +
      '<div class="mp-mapa"><div class="mp-carregando">Abrindo o mapa…</div></div>' +
      '<div class="mp-legenda"></div>';
    var el = function (sel) { return caixa.querySelector(sel); };

    var reais = dados.lugares.filter(function (l) { return !l.fake; });
    var exemplos = dados.lugares.filter(function (l) { return l.fake; });
    var semEnd = dados.semEndereco || [];

    function pintarFiltros() {
      var base = estado.exemplos ? dados.lugares : reais;
      el(".mp-filtros").innerHTML = Object.keys(GRUPOS).map(function (k) {
        var g = GRUPOS[k], n = base.filter(function (l) { return grupoDe(l.tipo) === k; }).length;
        if (!n) return "";
        return '<button type="button" class="mp-chip' + (estado.grupos[k] ? " ativo" : "") + '" data-g="' + k + '" aria-pressed="' + (estado.grupos[k] ? "true" : "false") + '"><span style="--cor:' + g.cor + '">' + icone(g.ic) + "</span>" + esc(g.nome) + " <b>" + n + "</b></button>";
      }).join("") +
        (exemplos.length ? '<label class="mp-chave"><input type="checkbox"' + (estado.exemplos ? " checked" : "") + "> Mostrar exemplos <b>" + exemplos.length + "</b></label>" : "");
      caixa.querySelectorAll(".mp-chip").forEach(function (b) {
        b.onclick = function () { estado.grupos[b.dataset.g] = !estado.grupos[b.dataset.g]; pintarFiltros(); atualizar(); };
      });
      var chave = el(".mp-chave input");
      if (chave) chave.onchange = function (e) { estado.exemplos = e.target.checked; pintarFiltros(); atualizar(); pintarLegenda(); pintarAviso(); };
    }
    function pintarLegenda() {
      el(".mp-legenda").innerHTML = (reais.length ? '<span><i class="real"></i>' + reais.length + (reais.length === 1 ? " parceiro de verdade no mapa" : " parceiros de verdade no mapa") + "</span>" : "") +
        (semEnd.length ? '<span><button type="button" class="mp-sem-end">' + semEnd.length + (semEnd.length === 1 ? " parceiro ainda sem endereço" : " parceiros ainda sem endereço") + "</button></span>" : "") +
        (estado.exemplos ? '<span><i class="exemplo"></i>' + exemplos.length + " de exemplo (não são parceiros)</span>" : "") +
        '<span class="mp-cred">' + CREDITO + "</span>";
      var b = el(".mp-sem-end");
      if (b) b.onclick = abrirSemEndereco;
    }
    var sugestoes = dados.cidades.map(function (c) { return c.nome; }).concat(reais.map(function (l) { return l.nome; }), semEnd.map(function (l) { return l.nome; }));
    el("#mp-sugestoes").innerHTML = sugestoes.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
    pintarFiltros();
    pintarLegenda();

    // sem nenhum parceiro de verdade com endereço: o mapa explica em vez de parecer vazio
    function pintarAviso() {
      var velho = el(".mp-vazio");
      if (velho) velho.remove();
      if (reais.length || estado.exemplos) return;
      var a = document.createElement("div");
      a.className = "mp-vazio";
      a.innerHTML = "<b>" + (semEnd.length ? semEnd.length + (semEnd.length === 1 ? " parceiro de verdade ainda sem endereço" : " parceiros de verdade ainda sem endereço") : "Ainda nenhum parceiro de verdade no mapa") + "</b>" +
        "<span>" + (semEnd.length ? esc(semEnd.slice(0, 3).map(function (x) { return x.nome; }).join(", ")) + (semEnd.length > 3 ? " e mais " + (semEnd.length - 3) : "") + ". " : "") + "O símbolo aparece aqui no endereço exato assim que ele estiver na página do parceiro.</span>" +
        '<div class="mp-vazio-bts">' + (semEnd.length ? '<button type="button" class="bt mini" data-cartoes>' + (semEnd.length === 1 ? "Abrir o cartão" : "Abrir os cartões") + "</button>" : '<a class="bt mini" href="#parceiros">Ver parceiros</a>') +
        (exemplos.length ? '<button type="button" class="bt mini claro" data-exemplos>Mostrar os exemplos</button>' : "") + "</div>";
      el(".mp-mapa").appendChild(a);
      var c = a.querySelector("[data-cartoes]");
      if (c) c.onclick = abrirSemEndereco;
      var b = a.querySelector("[data-exemplos]");
      if (b) b.onclick = function () { estado.exemplos = true; pintarFiltros(); pintarLegenda(); atualizar(); pintarAviso(); };
    }

    // exemplos e endereços sem ponto ficam todos no centro da cidade: espalha num caracol em volta, sempre igual,
    // para cada um ter o seu símbolo quando o mapa chega perto (o cartão diz que o ponto é aproximado)
    (function espalhar() {
      var porCentro = {};
      dados.lugares.forEach(function (l) {
        l.pLat = l.lat; l.pLng = l.lng;
        if (!l.aproximado) return;
        var k = l.lat.toFixed(4) + "," + l.lng.toFixed(4);
        (porCentro[k] = porCentro[k] || []).push(l);
      });
      Object.keys(porCentro).forEach(function (k) {
        var lista = porCentro[k].sort(function (a, b) { return a.fake - b.fake || String(a.id).localeCompare(String(b.id)); });
        lista.forEach(function (l, i) {
          l.ordem = i;
          var r = 70 * Math.sqrt(i + 0.6), a = i * 2.39996; // metros; ângulo de ouro
          l.pLat = l.lat + (r * Math.cos(a)) / 111320;
          l.pLng = l.lng + (r * Math.sin(a)) / (111320 * Math.cos((l.lat * Math.PI) / 180));
        });
      });
    })();
    function visiveis() {
      return dados.lugares.filter(function (l) { return (l.fake ? estado.exemplos : true) && estado.grupos[grupoDe(l.tipo)]; });
    }

    // ── símbolos: um por lugar; os que se encostam na tela viram um grupo ──
    var RAIO = 46; // px: mais perto que isso, junta
    var LEQUE = 11; // a partir deste zoom, os do centro da cidade abrem em leque na tela (um símbolo cada, sem empilhar)
    function agrupar() {
      var cx = mapa.getContainer(), w = cx.clientWidth, h = cx.clientHeight, folga = 60;
      var leque = mapa.getZoom() >= LEQUE;
      var grupos = [];
      visiveis()
        .sort(function (a, b) { return a.fake - b.fake; }) // os de verdade puxam o grupo
        .forEach(function (l) {
          var p;
          if (leque && l.aproximado) {
            // girassol: vizinhos a ~60 px ou mais, além do RAIO, então não se juntam
            var c = mapa.project([l.lng, l.lat]), r = 38 * Math.sqrt(l.ordem + 0.5), a = l.ordem * 2.39996;
            p = { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
          } else p = mapa.project([l.pLng, l.pLat]);
          l.px = p;
          if (p.x < -folga || p.y < -folga || p.x > w + folga || p.y > h + folga) return;
          var g = null;
          for (var i = 0; i < grupos.length; i++) {
            var o = grupos[i];
            if (Math.hypot(o.x - p.x, o.y - p.y) < RAIO) { g = o; break; }
          }
          if (!g) grupos.push({ x: p.x, y: p.y, sx: p.x, sy: p.y, itens: [l] });
          else { g.itens.push(l); g.sx += p.x; g.sy += p.y; }
        });
      // o grupo fica na média dos seus lugares: se dois grupos acabarem encostados, viram um só
      var junta = true;
      while (junta) {
        junta = false;
        grupos.forEach(function (g) { g.x = g.sx / g.itens.length; g.y = g.sy / g.itens.length; });
        for (var i = 0; i < grupos.length && !junta; i++) for (var j = i + 1; j < grupos.length && !junta; j++) {
          var A = grupos[i], B = grupos[j];
          if (Math.hypot(A.x - B.x, A.y - B.y) < RAIO * 0.9) {
            A.itens = A.itens.concat(B.itens); A.sx += B.sx; A.sy += B.sy;
            grupos.splice(j, 1);
            junta = true;
          }
        }
      }
      return grupos;
    }
    function contaTipos(itens) {
      var c = {};
      itens.forEach(function (l) { var k = grupoDe(l.tipo); c[k] = (c[k] || 0) + 1; });
      return Object.keys(c).sort(function (a, b) { return c[b] - c[a]; });
    }
    function marcadorDe(gr) {
      var gl = window.maplibregl;
      var d = document.createElement("button");
      d.type = "button";
      var l0 = gr.itens[0];
      if (gr.itens.length === 1) {
        var g = GRUPOS[grupoDe(l0.tipo)];
        d.className = "mp-pino" + (l0.fake ? " exemplo" : "") + (aberto && aberto.id === l0.id ? " escolhido" : "");
        d.dataset.id = l0.id;
        d.style.setProperty("--cor", g.cor);
        d.setAttribute("aria-label", l0.nome + (l0.fake ? " (exemplo)" : "") + ": abrir o cartão");
        d.innerHTML = "<span><i>" + icone(g.ic) + "</i></span><em>" + esc(l0.nome) + (l0.fake ? " <small>Exemplo</small>" : "") + "</em>";
        d.onclick = function (e) { e.stopPropagation(); abrirCartao(l0); };
        return new gl.Marker({ element: d, anchor: "bottom" }).setLngLat(mapa.unproject([l0.px.x, l0.px.y]));
      }
      var tipos = contaTipos(gr.itens), dono = GRUPOS[tipos[0]];
      var nReais = gr.itens.filter(function (l) { return !l.fake; }).length, nEx = gr.itens.length - nReais;
      var cidades = gr.itens.reduce(function (o, l) { if (l.cidade && o.indexOf(l.cidade) < 0) o.push(l.cidade); return o; }, []);
      var onde = cidades.length === 1 ? cidades[0] : cidades.length + " cidades";
      var diz = [nReais ? nReais + (nReais === 1 ? " parceiro de verdade" : " parceiros de verdade") : "", nEx ? nEx + (nEx === 1 ? " exemplo" : " exemplos") : ""].filter(Boolean).join(" e ");
      d.className = "mp-grupo" + (nReais ? "" : " exemplo");
      d.style.setProperty("--cor", dono.cor);
      d.setAttribute("aria-label", onde + ": " + diz + ". Tocar aproxima.");
      d.title = onde + ": " + diz;
      d.innerHTML = "<span><i>" + icone(dono.ic) + "</i><b>" + gr.itens.length + "</b>" +
        (tipos.length > 1 ? '<u aria-hidden="true">' + tipos.slice(1, 4).map(function (k) { return '<i style="background:' + GRUPOS[k].cor + '"></i>'; }).join("") + "</u>" : "") + "</span>" +
        "<em>" + esc(onde) + (nReais && nEx ? " <small>" + nReais + " de verdade</small>" : !nReais ? " <small>Exemplos</small>" : "") + "</em>";
      d.onclick = function (e) {
        e.stopPropagation();
        var b = new gl.LngLatBounds();
        gr.itens.forEach(function (l) { b.extend(l.aproximado ? [l.lng, l.lat] : [l.pLng, l.pLat]); });
        var z = mapa.getZoom(), so1 = b.getNorthEast().distanceTo(b.getSouthWest()) < 30;
        // todos no mesmo ponto (centro da cidade): chega ao zoom do leque, onde cada um ganha o seu símbolo
        if (so1) mapa.flyTo({ center: b.getCenter(), zoom: Math.max(z + 2, LEQUE + 1.5), duration: 700 });
        else mapa.fitBounds(b, { padding: 90, maxZoom: Math.max(z + 2, LEQUE + 1.5), duration: 700 });
      };
      return new gl.Marker({ element: d, anchor: "center" }).setLngLat(mapa.unproject([gr.x, gr.y]));
    }

    function atualizar() {
      if (!mapa || !pronto) return;
      marcadores.forEach(function (m) { m.remove(); });
      marcadores = agrupar().map(function (gr) { return marcadorDe(gr).addTo(mapa); });
      conferirLogo();
    }
    // nenhum nome cobre outro símbolo: o que bater some e aparece ao passar o mouse ou tocar
    // os símbolos só ficam no lugar depois que o mapa desenha: confere um instante depois de cada mudança
    function conferirLogo() { clearTimeout(espera); espera = setTimeout(semCobrir, 150); }
    function semCobrir() {
      var M = 4; // folga: nome encostado num símbolo também conta como cobrir
      var bate = function (a, b) { return a.left - M < b.right && b.left - M < a.right && a.top - M < b.bottom && b.top - M < a.bottom; };
      var pinos = marcadores.map(function (m) { var e = m.getElement(); return { e: e, ex: e.classList.contains("exemplo") ? 1 : 0, pino: e.querySelector("span").getBoundingClientRect() }; });
      pinos.sort(function (a, b) { return a.ex - b.ex; }); // os de verdade escolhem primeiro onde pôr o nome
      var vistos = [];
      pinos.forEach(function (p) {
        var em = p.e.querySelector("em");
        p.e.classList.remove("sem-nome");
        var r = em.getBoundingClientRect();
        var cobre = pinos.some(function (o) { return o !== p && bate(r, o.pino); }) || vistos.some(function (v) { return bate(r, v); });
        if (cobre) p.e.classList.add("sem-nome"); else vistos.push(r);
      });
    }

    // ── cartão do lugar: lateral no computador, gaveta por baixo no celular ──
    var hoje = function (mais) { var d = new Date(Date.now() + (mais || 0) * 864e5); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    var dataBR = function (iso) { return iso ? iso.split("-").reverse().join("/") : ""; };
    var quando = function (iso) { return op.haQuanto ? op.haQuanto(iso) : new Date(iso).toLocaleDateString("pt-BR"); };
    var nomeDoTipo = function (l) {
      var g = GRUPOS[grupoDe(l.tipo)], sub = String(l.subtipo || "");
      return sub && sub !== l.tipo && sub.length < 30 ? sub.charAt(0).toUpperCase() + sub.slice(1) : g.um;
    };
    function situacaoDe(l) {
      var s = l.situacao;
      if (!s) return null;
      if (!s.completo) return { txt: s.faltando ? (s.faltando === 1 ? "Falta 1 item na página: ainda não aparece no app" : "Faltam " + s.faltando + " itens na página: ainda não aparece no app") : "Página incompleta: ainda não aparece no app", cl: "atencao" };
      if (!s.visivel) return { txt: "Página em pausa: não aparece no app agora", cl: "atencao" };
      if (s.apareceNoBorai === false) return { txt: "Página completa, fora do app por enquanto", cl: "atencao" };
      return { txt: "Página completa e aparecendo no app", cl: "ok" };
    }
    function fatos(l) {
      var f = [];
      var sit = situacaoDe(l);
      if (sit) f.push(['<i class="mp-sit ' + sit.cl + '"></i>', "Situação da página", sit.txt]);
      if (l.nota != null) f.push([icone("i-estrela"), "Nota", String(l.nota).replace(".", ",") + (l.nAvaliacoes ? " · " + l.nAvaliacoes + (l.nAvaliacoes === 1 ? " avaliação" : " avaliações") : l.fake ? "" : " · nota nova")]);
      if (l.enviados) f.push([icone("i-enviar"), "Enviados x chegadas", l.enviados + (l.enviados === 1 ? " enviado" : " enviados") + " · " + (l.chegadas || 0) + ((l.chegadas || 0) === 1 ? " chegou" : " chegaram")]);
      if (l.ultimaAtividade) f.push([icone("i-balao"), "Última atividade", quando(l.ultimaAtividade)]);
      return f;
    }
    function cartaoHtml(l) {
      var g = GRUPOS[grupoDe(l.tipo)];
      var lugar = [l.endereco, l.bairro, [l.cidade, l.uf].filter(Boolean).join(" · ")].filter(Boolean).join(", ");
      var f = fatos(l);
      return '<button type="button" class="mp-c-fechar" aria-label="Fechar o cartão">×</button>' +
        '<div class="mp-c-alca" aria-hidden="true"></div>' +
        (l.foto ? '<img class="mp-c-foto" src="' + esc(l.foto) + '" alt="" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
        '<div class="mp-c-corpo">' +
        '<div class="mp-c-tipo' + (l.fake ? " exemplo" : "") + '" style="--cor:' + g.cor + '"><span>' + icone(g.ic) + "</span>" + esc(nomeDoTipo(l)) + (l.fake ? '<em class="mp-c-ex">Exemplo · não é parceiro</em>' : "") + "</div>" +
        "<h3>" + esc(l.nome) + "</h3>" +
        (lugar ? '<p class="mp-c-onde">' + icone("i-lugar") + "<span>" + esc(lugar) + "</span></p>" : "") +
        (l.semPonto ? '<p class="mp-c-aviso">Ainda sem endereço no mapa: o símbolo aparece quando o parceiro marcar o endereço na página.</p>' : l.aproximado && !l.fake ? '<p class="mp-c-aviso">Endereço sem ponto exato: o símbolo fica perto do centro da cidade.</p>' : "") +
        (f.length ? '<dl class="mp-c-fatos">' + f.map(function (x) { return "<div><dt>" + x[0] + esc(x[1]) + "</dt><dd>" + esc(x[2]) + "</dd></div>"; }).join("") + "</dl>" : "") +
        '<a class="mp-c-ficha" href="#lugar/' + encodeURIComponent(l.id) + '">Abrir a ficha completa →</a>' +
        '<div class="mp-c-acoes" role="tablist">' +
        '<button type="button" role="tab" aria-selected="false" data-aba="conversa"' + (l.fake ? ' aria-disabled="true"' : "") + ">" + icone("i-balao") + "Conversar" + (l.recadosNaoLidos ? " <b>" + l.recadosNaoLidos + "</b>" : "") + "</button>" +
        '<button type="button" role="tab" aria-selected="false" data-aba="promo"' + (l.fake ? ' aria-disabled="true"' : "") + ">" + icone("i-enviar") + "Enviar promoção</button></div>" +
        '<div class="mp-c-aba">' + (l.fake ? '<p class="mp-c-nota destaque">Lugar de exemplo: conversar e enviar promoção ficam disponíveis quando houver um parceiro de verdade.</p>' : "") + "</div>" +
        "</div>";
    }
    function painel() {
      var p = el(".mp-cartao");
      if (!p) {
        p = document.createElement("aside");
        p.className = "mp-cartao";
        el(".mp-mapa").appendChild(p);
      }
      return p;
    }
    function fecharCartao() {
      var p = el(".mp-cartao");
      if (p) p.remove();
      aberto = null;
      caixa.classList.remove("com-cartao");
      caixa.querySelectorAll(".mp-pino.escolhido").forEach(function (e) { e.classList.remove("escolhido"); });
    }
    function abrirCartao(l) {
      aberto = l;
      caixa.classList.add("com-cartao");
      caixa.querySelectorAll(".mp-pino").forEach(function (e) { e.classList.toggle("escolhido", e.dataset.id === l.id); });
      var p = painel();
      p.setAttribute("aria-label", "Cartão de " + l.nome);
      p.innerHTML = cartaoHtml(l);
      p.scrollTop = 0;
      p.querySelector(".mp-c-fechar").onclick = fecharCartao;
      p.querySelectorAll(".mp-c-acoes button").forEach(function (b) {
        b.onclick = function () {
          if (l.fake) return;
          p.querySelectorAll(".mp-c-acoes button").forEach(function (x) { x.setAttribute("aria-selected", x === b ? "true" : "false"); });
          if (b.dataset.aba === "conversa") abrirConversa(l, p); else abrirPromo(l, p);
          rolarAte(p);
        };
      });
    }
    // o cartão rola até a conversa ou a promoção que acabou de abrir
    function rolarAte(p) {
      var alvo = p.querySelector(".mp-c-acoes");
      if (alvo) p.scrollTo({ top: Math.max(0, alvo.offsetTop - 10), behavior: "smooth" });
    }
    function balao(r) {
      if (op.balao) return op.balao(r);
      return '<div class="balao ' + (r.de === "time" ? "meu" : "dele") + '">' + esc(r.texto) + "</div>";
    }
    function balaoDoMapa(r) {
      if (r.tipo !== "promocao") return balao(r);
      return balao({ de: r.de, autor: r.autor, em: r.em, lida: r.lida, texto: "Promoção: " + r.titulo + (r.validade ? " (até " + dataBR(r.validade) + ")" : "") + "\n" + r.texto }).replace('class="balao ', 'class="balao promo ');
    }
    function abrirConversa(l, p, aviso) {
      var aba = p.querySelector(".mp-c-aba");
      aba.innerHTML = '<div class="mp-c-conversa"><div class="recados-lista"><div class="mp-c-nota">Abrindo a conversa…</div></div>' +
        '<form class="recados-escrever"><textarea name="texto" maxlength="2000" rows="2" placeholder="Escreva para ' + esc(l.nome) + '…" required></textarea><button class="bt" type="submit">' + icone("i-enviar") + " Enviar</button></form>" +
        '<div class="mp-c-nota">Vai para o app parceiro, com o seu nome, e fica no livro de envios.</div></div>';
      var lista = aba.querySelector(".recados-lista"), f = aba.querySelector("form");
      op.api("GET", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/recados").then(function (d) {
        var itens = (d && d.itens) || [];
        lista.innerHTML = (aviso ? '<div class="mp-c-ok">' + esc(aviso) + "</div>" : "") + (itens.length ? itens.map(balaoDoMapa).join("") : '<div class="mp-c-nota">Nenhuma conversa ainda. Escreva para o parceiro: ele lê no app parceiro e responde aqui.</div>');
        lista.scrollTop = lista.scrollHeight;
        var n = p.querySelector('[data-aba="conversa"] b');
        if (n) n.remove();
        l.recadosNaoLidos = 0;
      }).catch(function (e) { lista.innerHTML = '<div class="mp-c-erro">' + esc(e.message) + "</div>"; });
      f.texto.onkeydown = function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) f.requestSubmit(); };
      f.onsubmit = function (e) {
        e.preventDefault();
        var t = f.texto.value.trim();
        if (!t) return;
        var bt = f.querySelector("button");
        bt.disabled = true;
        op.api("POST", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/recados", { texto: t }).then(function (r) {
          if (r && r.simulado) { lista.insertAdjacentHTML("beforeend", '<div class="mp-c-nota">Modo apresentação: nada foi enviado.</div>'); return; }
          if (!lista.querySelector(".balao")) lista.querySelectorAll(".mp-c-nota").forEach(function (x) { x.remove(); });
          lista.insertAdjacentHTML("beforeend", balaoDoMapa(r));
          lista.scrollTop = lista.scrollHeight;
          f.texto.value = "";
          if (op.avisar) op.avisar("Recado enviado.");
        }).catch(function (err) { lista.insertAdjacentHTML("beforeend", '<div class="mp-c-erro">' + esc(err.message) + "</div>"); }).then(function () { bt.disabled = false; });
      };
      f.texto.focus({ preventScroll: true });
    }
    function abrirPromo(l, p, antes) {
      var aba = p.querySelector(".mp-c-aba");
      var v = antes || { titulo: "", texto: "", validade: hoje(7) };
      aba.innerHTML = '<form class="mp-c-promo" novalidate>' +
        '<label class="campo"><span>Título</span><input name="titulo" maxlength="80" required placeholder="Ex.: Selo de Natal em dobro" value="' + esc(v.titulo) + '"></label>' +
        '<label class="campo"><span>Texto</span><textarea name="texto" maxlength="1000" rows="3" required placeholder="O que é, para quem e como usar">' + esc(v.texto) + "</textarea></label>" +
        '<label class="campo"><span>Vale até</span><input name="validade" type="date" required min="' + hoje() + '" max="' + hoje(365) + '" value="' + esc(v.validade) + '"></label>' +
        '<div class="mp-c-erro" hidden></div>' +
        '<button class="bt" type="submit">Ver prévia</button></form>';
      var f = aba.querySelector("form"), er = aba.querySelector(".mp-c-erro");
      f.onsubmit = function (e) {
        e.preventDefault();
        var d = { titulo: f.titulo.value.trim(), texto: f.texto.value.trim(), validade: f.validade.value };
        if (!d.titulo || !d.texto) { er.hidden = false; er.textContent = "Escreva o título e o texto."; return; }
        if (!d.validade || d.validade < hoje() || d.validade > hoje(365)) { er.hidden = false; er.textContent = "Escolha até quando vale: de hoje a um ano."; return; }
        previa(l, p, d);
      };
      f.titulo.focus({ preventScroll: true });
    }
    function previa(l, p, d) {
      var aba = p.querySelector(".mp-c-aba");
      rolarAte(p);
      aba.innerHTML = '<div class="mp-c-previa"><p class="mp-c-nota">Prévia: assim ' + esc(l.nome) + " recebe no app parceiro.</p>" +
        '<div class="mp-c-promo-cartao"><small>Promoção do time Boraí</small><b>' + esc(d.titulo) + "</b><p>" + esc(d.texto) + "</p><span>Vale até " + esc(dataBR(d.validade)) + "</span></div>" +
        '<p class="mp-c-nota">Vai com o seu nome e fica no livro de envios.</p>' +
        '<div class="mp-c-erro" hidden></div>' +
        '<div class="mp-c-bts"><button type="button" class="bt claro" data-volta>Voltar e editar</button><button type="button" class="bt ouro" data-manda>Confirmar e enviar</button></div></div>';
      var er = aba.querySelector(".mp-c-erro"), manda = aba.querySelector("[data-manda]");
      aba.querySelector("[data-volta]").onclick = function () { abrirPromo(l, p, d); };
      manda.onclick = function () {
        manda.disabled = true;
        op.api("POST", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/recados", { tipo: "promocao", titulo: d.titulo, texto: d.texto, validade: d.validade }).then(function (r) {
          if (r && r.simulado) { er.hidden = false; er.textContent = "Modo apresentação: nada foi enviado."; manda.disabled = false; return; }
          if (op.avisar) op.avisar("Promoção enviada.");
          p.querySelectorAll(".mp-c-acoes button").forEach(function (x) { x.setAttribute("aria-selected", x.dataset.aba === "conversa" ? "true" : "false"); });
          abrirConversa(l, p, "Promoção enviada a " + l.nome + ". Está no livro de envios.");
        }).catch(function (e) { er.hidden = false; er.textContent = e.message; manda.disabled = false; });
      };
    }
    // parceiros de verdade sem endereço: não têm ponto, mas abrem o mesmo cartão (conversa e promoção valem)
    function abrirSemEndereco() {
      fecharCartao();
      caixa.classList.add("com-cartao");
      var p = painel();
      p.setAttribute("aria-label", "Parceiros sem endereço");
      p.innerHTML = '<button type="button" class="mp-c-fechar" aria-label="Fechar">×</button><div class="mp-c-alca" aria-hidden="true"></div><div class="mp-c-corpo"><h3>' +
        (semEnd.length === 1 ? "1 parceiro de verdade ainda sem endereço" : semEnd.length + " parceiros de verdade ainda sem endereço") + "</h3>" +
        '<p class="mp-c-nota">O símbolo aparece no mapa assim que o endereço estiver na página do parceiro. Conversar e mandar promoção já valem.</p>' +
        '<div class="mp-c-lista">' + semEnd.map(function (x, i) { var g = GRUPOS[grupoDe(x.tipo)]; return '<button type="button" data-i="' + i + '" style="--cor:' + g.cor + '"><span>' + icone(g.ic) + "</span><b>" + esc(x.nome) + "</b><small>Abrir o cartão →</small></button>"; }).join("") + "</div></div>";
      p.querySelector(".mp-c-fechar").onclick = fecharCartao;
      p.querySelectorAll(".mp-c-lista button").forEach(function (b) {
        b.onclick = function () { abrirCartao(Object.assign({ semPonto: true, fake: false }, semEnd[Number(b.dataset.i)])); };
      });
    }
    function aoTeclar(e) { if (e.key === "Escape" && el(".mp-cartao")) fecharCartao(); }
    document.addEventListener("keydown", aoTeclar);

    carregarBiblioteca().then(function (gl) {
      var c = op.centro || { lat: -23.2, lng: -46.3 };
      el(".mp-mapa").innerHTML = "";
      mapa = new gl.Map({
        container: el(".mp-mapa"),
        style: ESTILO,
        center: [c.lng, c.lat],
        zoom: 4.2,
        attributionControl: false,
        cooperativeGestures: false,
        // guarda o último desenho: o fundo do mapa sai no print e na impressão (sem isso o navegador pode entregar em branco)
        canvasContextAttributes: { preserveDrawingBuffer: true },
      });
      mapa.on("load", function () {
        pronto = true;
        var aviso = el(".mp-falhou");
        if (aviso) aviso.remove(); // abriu depois do prazo: o aviso sai
        mapa.flyTo({ center: [c.lng, c.lat], zoom: op.zoom || 7, duration: 1400, essential: true });
        atualizar();
        pintarAviso();
      });
      mapa.on("moveend", atualizar);
      mapa.on("resize", atualizar);
      // se o serviço do mapa cair: aviso no lugar do mapa; "Voltar ao planeta" continua valendo
      // um erro isolado (um arquivo que falhou) não derruba o mapa: o aviso só aparece se ele não abrir no prazo
      prazo = setTimeout(function () {
        prazo = null;
        if (pronto || !el(".mp-mapa") || el(".mp-falhou")) return;
        var a = document.createElement("div");
        a.className = "mp-falhou";
        a.innerHTML = "<b>O mapa de ruas não abriu agora</b><span>O serviço do mapa não respondeu. Tente de novo em instantes ou volte ao planeta.</span>";
        el(".mp-mapa").appendChild(a);
      }, 12000);
    }).catch(function () {
      var m = el(".mp-mapa");
      if (m) m.innerHTML = '<div class="mp-carregando">Não deu para abrir o mapa agora. Tente de novo em instantes.</div>';
    });

    caixa.querySelectorAll(".mp-zoom button").forEach(function (b) {
      b.onclick = function () { if (mapa) mapa.easeTo({ zoom: mapa.getZoom() + Number(b.dataset.z) }); };
    });
    el(".mp-voltar").onclick = function () { if (op.aoVoltar) op.aoVoltar(); };
    el(".mp-busca input").addEventListener("change", function (e) {
      var q = sem(e.target.value);
      if (!q) return;
      var acha = function (lista) { return lista.find(function (x) { return sem(x.nome) === q; }) || lista.find(function (x) { return sem(x.nome).indexOf(q) >= 0; }); };
      var l = acha(reais) || (estado.exemplos ? acha(exemplos) : null);
      if (l && mapa) { mapa.flyTo({ center: [l.aproximado ? l.lng : l.pLng, l.aproximado ? l.lat : l.pLat], zoom: l.aproximado ? 14 : 16 }); abrirCartao(l); return; }
      var s = acha(semEnd);
      if (s) { abrirCartao(Object.assign({ semPonto: true, fake: false }, s)); return; }
      var c = dados.cidades.find(function (x) { return sem(x.nome) === q; }) || dados.cidades.find(function (x) { return sem(x.nome).indexOf(q) === 0; });
      if (c && mapa) mapa.flyTo({ center: [c.lng, c.lat], zoom: 12.5 });
    });

    return {
      ir: function (lat, lng, z) { if (mapa) mapa.flyTo({ center: [lng, lat], zoom: z || 12 }); },
      fechar: function () {
        clearTimeout(espera);
        clearTimeout(prazo);
        espera = prazo = null;
        document.removeEventListener("keydown", aoTeclar);
        marcadores.forEach(function (m) { m.remove(); });
        marcadores = [];
        if (mapa) mapa.remove();
        mapa = null;
        caixa.innerHTML = "";
        caixa.classList.remove("com-cartao");
      },
    };
  };
})();
