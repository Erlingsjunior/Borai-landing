/* Mapa de ruas da Central Boraí (o zoom do globo termina aqui).
 * Mapa gratuito e sem chave: OpenFreeMap (dados do OpenStreetMap, © OpenMapTiles), desenhado com a MapLibre GL JS,
 * hospedada no nosso site (js/vendor, licença BSD em js/vendor/maplibre-gl-LICENSE.txt). Só carrega quando abre.
 * Parceiros de verdade no ponto exato do endereço; exemplos com outra cor e rótulo, atrás de uma chave.
 * De longe, os lugares se juntam por cidade com o número e o nome. Pessoas não entram no mapa. */
(function () {
  "use strict";
  var ESTILO = "https://tiles.openfreemap.org/styles/liberty";
  var CREDITO = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">© OpenMapTiles</a> Dados do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  var PERTO = 11; // a partir deste zoom, cada lugar aparece sozinho
  var GRUPOS = {
    bar: { nome: "Bares", cor: "#E0892B", tipos: ["bar", "pub"], ic: "🍺" },
    restaurante: { nome: "Restaurantes", cor: "#D2483A", tipos: ["restaurante"], ic: "🍽" },
    hospedagem: { nome: "Hospedagem", cor: "#2F7FB8", tipos: ["pousada", "hotel", "casa"], ic: "🛏" },
    passeio: { nome: "Passeios", cor: "#2E9E6E", tipos: ["passeio"], ic: "🧭" },
    loja: { nome: "Lojas", cor: "#8A5CC2", tipos: ["loja"], ic: "🛍" },
    outro: { nome: "Outros", cor: "#6B7280", tipos: ["servico", "transporte", "outro", ""], ic: "📍" },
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
   * @param {{ lugares: any[], cidades: any[] }} dados vindos de GET /admin/borai/mapa
   * @param {{ centro?: {lat:number,lng:number}, aoVoltar?: Function }} op
   */
  window.BoraiMapa = function (caixa, dados, op) {
    op = op || {};
    var estado = { exemplos: false, grupos: Object.keys(GRUPOS).reduce(function (o, k) { o[k] = true; return o; }, {}) };
    var marcadores = [];
    var mapa = null;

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

    function pintarFiltros() {
      el(".mp-filtros").innerHTML = Object.keys(GRUPOS).map(function (k) {
        var g = GRUPOS[k], n = reais.filter(function (l) { return grupoDe(l.tipo) === k; }).length;
        return '<button type="button" class="mp-chip' + (estado.grupos[k] ? " ativo" : "") + '" data-g="' + k + '"><i style="background:' + g.cor + '"></i>' + esc(g.nome) + " <b>" + n + "</b></button>";
      }).join("") +
        '<label class="mp-chave"><input type="checkbox"' + (estado.exemplos ? " checked" : "") + '> Mostrar exemplos <b>' + exemplos.length + "</b></label>";
      caixa.querySelectorAll(".mp-chip").forEach(function (b) {
        b.onclick = function () { estado.grupos[b.dataset.g] = !estado.grupos[b.dataset.g]; pintarFiltros(); atualizar(); };
      });
      el(".mp-chave input").onchange = function (e) { estado.exemplos = e.target.checked; atualizar(); pintarLegenda(); };
    }
    function pintarLegenda() {
      el(".mp-legenda").innerHTML = '<span><i class="real"></i>' + reais.length + (reais.length === 1 ? " parceiro de verdade" : " parceiros de verdade") + "</span>" +
        (estado.exemplos ? '<span><i class="exemplo"></i>' + exemplos.length + " de exemplo (não são parceiros)</span>" : "") +
        '<span class="mp-cred">' + CREDITO + "</span>";
    }
    var sugestoes = dados.cidades.map(function (c) { return c.nome; }).concat(reais.map(function (l) { return l.nome; }));
    el("#mp-sugestoes").innerHTML = sugestoes.map(function (n) { return '<option value="' + esc(n) + '">'; }).join("");
    pintarFiltros();
    pintarLegenda();

    function visiveis() {
      return dados.lugares.filter(function (l) { return (l.fake ? estado.exemplos : true) && estado.grupos[grupoDe(l.tipo)]; });
    }
    // de longe: um ponto por cidade (reais e exemplos separados), com o número e o nome
    function porCidade() {
      var m = {};
      visiveis().forEach(function (l) {
        var k = (l.fake ? "e|" : "r|") + l.cidade;
        var c = m[k] || (m[k] = { cidade: l.cidade, fake: l.fake, n: 0, lat: 0, lng: 0 });
        c.n++; c.lat += l.lat; c.lng += l.lng;
      });
      return {
        type: "FeatureCollection",
        features: Object.keys(m).map(function (k) {
          var c = m[k];
          return { type: "Feature", geometry: { type: "Point", coordinates: [c.lng / c.n, c.lat / c.n] }, properties: { rotulo: c.cidade + " · " + c.n, fake: c.fake ? 1 : 0, n: c.n } };
        }),
      };
    }
    function exemplosGeo() {
      return {
        type: "FeatureCollection",
        features: visiveis().filter(function (l) { return l.fake; }).map(function (l) {
          return { type: "Feature", geometry: { type: "Point", coordinates: [l.lng, l.lat] }, properties: { nome: l.nome, cidade: l.cidade } };
        }),
      };
    }

    function popup(l) {
      var g = GRUPOS[grupoDe(l.tipo)];
      return '<div class="mp-pop">' + (l.foto ? '<img src="' + esc(l.foto) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "") +
        "<b>" + esc(l.nome) + "</b><small>" + esc(g.nome.replace(/s$/, "")) + " · " + esc([l.bairro, l.cidade].filter(Boolean).join(", ")) + "</small>" +
        (l.aproximado ? '<small class="mp-aprox">Endereço sem ponto no mapa: aparece no centro da cidade</small>' : "") +
        '<a href="#lugar/' + encodeURIComponent(l.id) + '">Abrir a ficha →</a></div>';
    }

    function atualizar() {
      if (!mapa || !mapa.getSource("cidades")) return;
      mapa.getSource("cidades").setData(porCidade());
      mapa.getSource("exemplos").setData(exemplosGeo());
      var perto = mapa.getZoom() >= PERTO;
      marcadores.forEach(function (m) { m.remove(); });
      marcadores = [];
      if (!perto) return;
      visiveis().filter(function (l) { return !l.fake; }).forEach(function (l) {
        var g = GRUPOS[grupoDe(l.tipo)];
        var d = document.createElement("button");
        d.type = "button";
        d.className = "mp-pino";
        d.style.setProperty("--cor", g.cor);
        d.setAttribute("aria-label", l.nome);
        d.innerHTML = "<span><i>" + g.ic + "</i></span><em>" + esc(l.nome) + "</em>";
        var m = new window.maplibregl.Marker({ element: d, anchor: "bottom" }).setLngLat([l.lng, l.lat])
          .setPopup(new window.maplibregl.Popup({ offset: 30, closeButton: true, maxWidth: "260px" }).setHTML(popup(l)))
          .addTo(mapa);
        marcadores.push(m);
      });
    }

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
      });
      mapa.on("load", function () {
        mapa.addSource("cidades", { type: "geojson", data: porCidade() });
        mapa.addSource("exemplos", { type: "geojson", data: exemplosGeo() });
        mapa.addLayer({ id: "cid-bola", type: "circle", source: "cidades", maxzoom: PERTO, layout: { "circle-sort-key": ["-", 1, ["get", "fake"]] },
          paint: { "circle-radius": ["interpolate", ["linear"], ["get", "n"], 1, 13, 20, 22, 200, 30], "circle-color": ["case", ["==", ["get", "fake"], 1], "#9AA3AD", "#F2A93B"], "circle-opacity": 0.92, "circle-stroke-width": 2, "circle-stroke-color": "#fff" } });
        mapa.addLayer({ id: "cid-txt", type: "symbol", source: "cidades", maxzoom: PERTO,
          layout: { "text-field": ["get", "rotulo"], "text-font": ["Noto Sans Bold"], "text-size": 13, "text-offset": [0, 1.9], "text-anchor": "top", "text-allow-overlap": false, "symbol-sort-key": ["get", "fake"] },
          paint: { "text-color": "#14324A", "text-halo-color": "#fff", "text-halo-width": 1.6 } });
        mapa.addLayer({ id: "ex-ponto", type: "circle", source: "exemplos", minzoom: PERTO,
          paint: { "circle-radius": 6, "circle-color": "#9AA3AD", "circle-stroke-width": 1.5, "circle-stroke-color": "#fff" } });
        mapa.addLayer({ id: "ex-txt", type: "symbol", source: "exemplos", minzoom: PERTO + 2,
          layout: { "text-field": ["concat", ["get", "nome"], " (exemplo)"], "text-font": ["Noto Sans Regular"], "text-size": 11, "text-offset": [0, 1.2], "text-anchor": "top" },
          paint: { "text-color": "#5B6470", "text-halo-color": "#fff", "text-halo-width": 1.2 } });
        mapa.on("click", "cid-bola", function (e) { mapa.flyTo({ center: e.features[0].geometry.coordinates, zoom: PERTO + 1.5 }); });
        ["cid-bola", "ex-ponto"].forEach(function (id) {
          mapa.on("mouseenter", id, function () { mapa.getCanvas().style.cursor = "pointer"; });
          mapa.on("mouseleave", id, function () { mapa.getCanvas().style.cursor = ""; });
        });
        mapa.on("click", "ex-ponto", function (e) {
          var p = e.features[0].properties;
          new gl.Popup({ offset: 10 }).setLngLat(e.features[0].geometry.coordinates).setHTML('<div class="mp-pop"><b>' + esc(p.nome) + '</b><small>Lugar de exemplo · ' + esc(p.cidade) + "</small><small class=\"mp-aprox\">Não é parceiro: só mostra como o app fica.</small></div>").addTo(mapa);
        });
        mapa.flyTo({ center: [c.lng, c.lat], zoom: op.zoom || 7, duration: 1400, essential: true });
        atualizar();
      });
      var ultimo = null;
      mapa.on("zoomend", function () { var p = mapa.getZoom() >= PERTO; if (p !== ultimo) { ultimo = p; atualizar(); } });
    }).catch(function () {
      el(".mp-mapa").innerHTML = '<div class="mp-carregando">Não deu para abrir o mapa agora. Tente de novo em instantes.</div>';
    });

    caixa.querySelectorAll(".mp-zoom button").forEach(function (b) {
      b.onclick = function () { if (mapa) mapa.easeTo({ zoom: mapa.getZoom() + Number(b.dataset.z) }); };
    });
    el(".mp-voltar").onclick = function () { if (op.aoVoltar) op.aoVoltar(); };
    el(".mp-busca input").addEventListener("change", function (e) {
      var q = sem(e.target.value);
      if (!q || !mapa) return;
      var l = reais.find(function (x) { return sem(x.nome) === q; }) || reais.find(function (x) { return sem(x.nome).indexOf(q) >= 0; });
      if (l) { mapa.flyTo({ center: [l.lng, l.lat], zoom: 16 }); return; }
      var c = dados.cidades.find(function (x) { return sem(x.nome) === q; }) || dados.cidades.find(function (x) { return sem(x.nome).indexOf(q) === 0; });
      if (c) mapa.flyTo({ center: [c.lng, c.lat], zoom: 12.5 });
    });

    return {
      ir: function (lat, lng, z) { if (mapa) mapa.flyTo({ center: [lng, lat], zoom: z || 12 }); },
      fechar: function () { marcadores.forEach(function (m) { m.remove(); }); if (mapa) mapa.remove(); caixa.innerHTML = ""; },
    };
  };
})();
