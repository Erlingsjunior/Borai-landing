/* Raspadinha Boraí no painel do time: a promoção é do Boraí e quem comanda é o time (regras e contrato v2 em
 * BotAi/conhecimento/borai/19-raspadinha.md). Chave Ligada/Desligada, temporadas e eventos, prêmios por tipo de
 * lugar e os números. Só o dono mexe; o resto do time vê. Só contagens: nunca quem é a pessoa.
 * Toda raspadinha tem prêmio, igual para todos na mesma etapa, temporada e tipo de lugar.
 * Enquanto o motor não tem a rota (ou no modo apresentação), a tela mostra dados de exemplo e não salva nada. */
(function () {
  "use strict";
  var TIPOS = {
    restaurante: { nome: "Restaurantes, bares e cafés", curto: "Restaurante", ic: "i-talher", cor: "#D2483A" },
    loja: { nome: "Lojas", curto: "Loja", ic: "i-sacola", cor: "#8A5CC2" },
    passeio: { nome: "Passeios", curto: "Passeio", ic: "i-trilha", cor: "#2E9E6E" },
    hospedagem: { nome: "Hospedagem", curto: "Hospedagem", ic: "i-cama", cor: "#2F7FB8" },
  };
  var ORDEM_TIPOS = ["restaurante", "loja", "passeio", "hospedagem"];
  var CIDADES = ["Serra Negra", "Águas de Lindóia", "Lindóia", "Socorro", "Amparo", "Monte Alegre do Sul", "Holambra", "Ubatuba", "Caraguatatuba", "Ilhabela", "São Sebastião", "São Paulo"];
  var SIT = {
    rascunho: { nome: "Rascunho", cls: "pausa", diz: "Pronta para ligar" },
    ligada: { nome: "Ligada", cls: "ok", diz: "Valendo agora" },
    pausada: { nome: "Pausada", cls: "ruim", diz: "Parada por enquanto" },
    encerrada: { nome: "Encerrada", cls: "", diz: "Terminou" },
  };

  // ── dados de exemplo (só para ver como fica; nada é salvo) ──
  function hojeMais(d) { var x = new Date(Date.now() + d * 864e5); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); }
  // custo máximo do prêmio: % = o teto; R$ = o próprio valor; item = o valor fixo do item
  function custoDe(p) { return p.tipo === "percentual" ? Number(p.tetoBRL || 0) : p.tipo === "valor" ? Number(p.valor || 0) : Number(p.custoBRL || 0); }
  function exemplo() {
    var p = function (tipo, valor, item, custo) {
      var x = { tipo: tipo, valor: tipo === "item" ? null : valor, tetoBRL: tipo === "percentual" ? custo : null, item: tipo === "item" ? item : "", custoBRL: custo };
      x.custoBRL = custoDe(x);
      x.texto = textoDoPremio(x);
      return x;
    };
    var base = {
      restaurante: { primeira: p("item", null, "Sobremesa da casa", 16), aCada5: p("percentual", 15, "", 24) },
      loja: { primeira: p("percentual", 10, "", 12), aCada5: p("valor", 30, "", 30) },
      passeio: { primeira: p("valor", 20, "", 20), aCada5: p("percentual", 20, "", 38) },
      hospedagem: { primeira: p("item", null, "Café da manhã especial", 35), aCada5: p("percentual", 10, "", 60) },
    };
    return {
      exemplo: true,
      travaDoMotor: true,
      ligada: false,
      temporadas: [
        { id: "ex-base", nome: "Raspadinha Boraí", situacao: "rascunho", inicio: hojeMais(12), fim: null, onde: { tipos: [], cidades: [], lugares: [] }, premios: base, validadeDias: 30, limiteBRL: 12000, gastoBRL: 4980, reservadoBRL: 1340, criadaEm: new Date().toISOString() },
        { id: "ex-verao", nome: "Verão no Litoral Norte", situacao: "rascunho", inicio: hojeMais(17), fim: hojeMais(66), onde: { tipos: ["restaurante", "passeio"], cidades: ["Ubatuba", "Caraguatatuba", "Ilhabela", "São Sebastião"], lugares: [] },
          premios: { restaurante: { primeira: p("item", null, "Caipirinha da casa", 14), aCada5: p("percentual", 20, "", 32) }, passeio: { primeira: p("valor", 30, "", 30), aCada5: p("item", null, "Foto oficial do passeio", 25) } }, validadeDias: 30, limiteBRL: 5000, gastoBRL: 2440, reservadoBRL: 610, criadaEm: new Date().toISOString() },
        { id: "ex-carnaval", nome: "Carnaval no Circuito das Águas", situacao: "rascunho", inicio: hojeMais(50), fim: hojeMais(56), onde: { tipos: [], cidades: ["Serra Negra", "Águas de Lindóia", "Socorro", "Amparo"], lugares: [] },
          premios: { restaurante: { primeira: p("percentual", 20, "", 28), aCada5: p("percentual", 25, "", 40) }, loja: { primeira: p("percentual", 15, "", 18), aCada5: p("valor", 40, "", 40) }, hospedagem: { primeira: p("item", null, "Late checkout até 15h", 0), aCada5: p("percentual", 15, "", 90) } }, validadeDias: 15, limiteBRL: null, gastoBRL: 0, reservadoBRL: 0, criadaEm: new Date().toISOString() },
      ],
      // números de exemplo, para ver como a tela fica depois do lançamento
      numeros: { carimbos: 1284, liberadas: 412, raspadas: 389, usadas: 301, vencidas: 12, custoBRL: 7420 },
      porTemporada: [
        { id: "ex-base", nome: "Raspadinha Boraí", carimbos: 902, liberadas: 288, raspadas: 271, usadas: 210, custoBRL: 4980 },
        { id: "ex-verao", nome: "Verão no Litoral Norte", carimbos: 382, liberadas: 124, raspadas: 118, usadas: 91, custoBRL: 2440 },
      ],
      porLugar: [
        { id: "x1", nome: "Quiosque Pé na Areia", cidade: "Ubatuba", tipo: "restaurante", carimbos: 214, liberadas: 66, raspadas: 63, usadas: 52, custoBRL: 1210 },
        { id: "x2", nome: "Passeio de Escuna Ilha Anchieta", cidade: "Ubatuba", tipo: "passeio", carimbos: 176, liberadas: 52, raspadas: 50, usadas: 41, custoBRL: 1150 },
        { id: "x3", nome: "Bar do Mirante", cidade: "Serra Negra", tipo: "restaurante", carimbos: 158, liberadas: 49, raspadas: 47, usadas: 36, custoBRL: 760 },
        { id: "x4", nome: "Hotel Mirante Toninhas", cidade: "Ubatuba", tipo: "hospedagem", carimbos: 131, liberadas: 41, raspadas: 38, usadas: 30, custoBRL: 1320 },
        { id: "x5", nome: "Ateliê de Cerâmica Barro Vivo", cidade: "Cunha", tipo: "loja", carimbos: 97, liberadas: 31, raspadas: 29, usadas: 22, custoBRL: 410 },
      ],
    };
  }

  var rs = function (n) { return "R$ " + Number(n || 0).toLocaleString("pt-BR"); };
  function textoDoPremio(p) {
    if (!p) return "";
    if (p.tipo === "percentual") return (p.valor || 0) + "% de desconto na conta" + (p.tetoBRL ? ", até " + rs(p.tetoBRL) : "");
    if (p.tipo === "valor") return "R$ " + Number(p.valor || 0).toLocaleString("pt-BR") + " de desconto";
    return p.item ? p.item + " grátis" : "Item grátis";
  }

  /**
   * @param {{ casca: Function, carregando: Function, falhou: Function, api: Function, esc: Function, ic: Function, avisar: Function,
   *   pedir: Function, faixa: Function, milhar: Function, reais: Function, data: Function, eu: any, demo: boolean }} c
   */
  window.BoraiRaspadinha = function (c) {
    var esc = c.esc, ic = c.ic;
    var dono = c.eu && c.eu.papel === "dono";
    var d = null;

    c.carregando("raspadinha");
    var pegar = c.demo ? Promise.resolve(exemplo()) : c.api("GET", "/admin/borai/raspadinha").catch(function (e) {
      // o motor ainda não tem a raspadinha: mostra o exemplo (outro erro aparece como erro)
      if (/404|not found|não encontr/i.test(e.message || "")) return exemplo();
      throw e;
    });
    pegar.then(function (r) { d = r; pintar(); }).catch(function (e) { c.falhou("raspadinha", e); });

    function travaFechada() { return d.travaDoMotor === true || d.travaDoMotor === "fechada"; }
    function salvar(metodo, caminho, corpo, mudarLocal) {
      if (d.exemplo) { mudarLocal(); c.avisar("Exemplo: mudou só nesta tela, nada foi salvo."); pintar(); return Promise.resolve(); }
      return c.api(metodo, caminho, corpo).then(function () { return c.api("GET", "/admin/borai/raspadinha"); }).then(function (r) { d = r; pintar(); });
    }

    function dataCurta(iso) { return iso ? c.data(iso) : ""; }
    function periodo(t) {
      if (!t.fim) return "Desde " + dataCurta(t.inicio) + " · sem fim (a base)";
      return dataCurta(t.inicio) + " até " + dataCurta(t.fim) + " · evento";
    }
    function tiposDa(t) {
      var com = ORDEM_TIPOS.filter(function (k) { return t.premios && t.premios[k]; });
      if (t.onde && t.onde.tipos && t.onde.tipos.length) com = com.filter(function (k) { return t.onde.tipos.indexOf(k) >= 0; });
      return com;
    }
    function numerosDa(t) { return (d.porTemporada || []).find(function (x) { return x.id === t.id; }) || null; }

    // ── a tela ──
    function pintar() {
      var n = d.numeros || {};
      var ligada = !!d.ligada;
      var trava = travaFechada();
      var estadoTxt = trava ? "Pronta para o lançamento" : ligada ? "Ligada" : "Desligada";
      var estadoDiz = trava
        ? "Tudo pronto para preparar temporadas e prêmios. A raspadinha entra no ar no lançamento do Boraí; a chave guarda a sua escolha para esse dia."
        : ligada ? "Quem chega com o QR ganha carimbo e raspadinha nos lugares das temporadas ligadas." : "Ninguém ganha carimbo novo agora. As raspadinhas já ganhas continuam valendo até vencer.";
      var chave = '<section class="cartao rp-chave ' + (trava ? "pronta" : ligada ? "ligada" : "desligada") + '">' +
        '<div class="rp-chave-ic">' + ic("i-raspa") + "</div>" +
        '<div class="rp-chave-txt"><span class="rp-chave-rot">A promoção do Boraí</span><b>' + esc(estadoTxt) + "</b><p>" + esc(estadoDiz) + "</p>" +
        (dono ? "" : '<p class="rp-so-dono">' + ic("i-coroa") + "Só o dono liga e desliga. Você vê tudo.</p>") + "</div>" +
        '<button type="button" class="rp-interruptor' + (ligada ? " on" : "") + '" role="switch" aria-checked="' + (ligada ? "true" : "false") + '" aria-label="Raspadinha ' + (ligada ? "ligada" : "desligada") + '"' + (dono ? "" : " disabled") + '><span class="rp-bola"></span><em>' + (ligada ? "Ligada" : "Desligada") + "</em></button>" +
        "</section>";
      var aviso = d.exemplo ? '<div class="rp-exemplo">' + ic("i-raio") + "<div><b>Dados de exemplo</b><span>" + (c.demo ? "Modo apresentação: nada aqui é real e nada é salvo." : "A raspadinha ainda está chegando ao motor. Dá para ver e testar tudo; nada é salvo.") + "</span></div></div>" : "";
      var comoFunciona = '<section class="rp-como">' + [
        ["i-carro", "Chegou com o QR", "1 carimbo por pessoa na cartela de quem reservou"],
        ["i-raspa", "1ª visita", "Já libera a primeira raspadinha"],
        ["i-estrela", "A cada 5 carimbos", "Mais uma raspadinha, no mesmo lugar"],
        ["i-check", "Toda raspadinha tem prêmio", "Igual para todos na mesma etapa e temporada"],
      ].map(function (x, i) { return '<div class="rp-passo"><span class="rp-passo-n">' + (i + 1) + "</span>" + ic(x[0]) + "<b>" + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></div>"; }).join("") + "</section>";

      var nums = c.faixa([
        ["i-carro", "Carimbos", c.milhar(n.carimbos), "um por pessoa em cada chegada com QR"],
        ["i-raspa", "Raspadinhas liberadas", c.milhar(n.liberadas), "na 1ª visita e a cada 5 carimbos"],
        ["i-estrela", "Raspadas", c.milhar(n.raspadas), n.liberadas ? Math.round((100 * (n.raspadas || 0)) / n.liberadas) + "% das liberadas" : "o viajante raspa no app"],
        ["i-check", "Prêmios usados", c.milhar(n.usadas), (n.vencidas ? c.milhar(n.vencidas) + " venceram sem uso" : "confirmados no lugar")],
        ["i-joia", "Custo dos prêmios", c.reais(n.custoBRL), "soma dos prêmios usados", "ouro"],
      ]);

      var ts = d.temporadas || [];
      var ordem = { ligada: 0, pausada: 1, rascunho: 2, encerrada: 3 };
      ts = ts.slice().sort(function (a, b) { return ordem[a.situacao] - ordem[b.situacao] || String(a.inicio).localeCompare(String(b.inicio)); });
      var temporadas = '<section class="secao"><div class="rp-sec-topo"><h2>' + ic("i-livro") + "Temporadas e eventos <span class=\"tag mare\">" + ts.length + "</span></h2>" +
        (dono ? '<button type="button" class="bt" id="rp-nova">' + ic("i-mais") + "Nova temporada</button>" : "") + "</div>" +
        '<p class="calmo rp-sec-diz">Uma temporada sem fim é a base. Eventos com data passam por cima dela nos lugares e dias em que valem.</p>' +
        '<div class="rp-temporadas">' + (ts.length ? ts.map(cartaoTemporada).join("") : vazioTemporadas()) + "</div></section>";

      var lugares = (d.porLugar || []).slice().sort(function (a, b) { return (b.carimbos || 0) - (a.carimbos || 0); });
      var porTemp = d.porTemporada || [];
      var tabela = function (titulo, linhas, comCidade) {
        return '<div class="cartao rp-tabela"><h3>' + esc(titulo) + "</h3>" +
          '<div class="rp-linha cab"><span>' + (comCidade ? "Lugar" : "Temporada") + "</span><span>Carimbos</span><span>Liberadas</span><span>Raspadas</span><span>Usadas</span><span>Custo</span></div>" +
          linhas.map(function (x) {
            var t = TIPOS[x.tipo];
            return '<div class="rp-linha"><span class="rp-quem">' + (comCidade && t ? '<i style="--cor:' + t.cor + '">' + ic(t.ic) + "</i>" : "") + "<b>" + esc(x.nome) + "</b>" + (comCidade && x.cidade ? "<small>" + esc(x.cidade) + "</small>" : "") + "</span>" +
              '<span data-r="Carimbos">' + c.milhar(x.carimbos) + '</span><span data-r="Liberadas">' + c.milhar(x.liberadas) + '</span><span data-r="Raspadas">' + c.milhar(x.raspadas) + '</span><span data-r="Usadas">' + c.milhar(x.usadas) + '</span><span data-r="Custo">' + c.reais(x.custoBRL) + "</span></div>";
          }).join("") + "</div>";
      };
      var numerosSec = '<section class="secao"><h2>' + ic("i-raio") + "Números da raspadinha</h2>" +
        (porTemp.length || lugares.length
          ? '<div class="rp-tabelas">' + (porTemp.length ? tabela("Por temporada", porTemp, false) : "") + (lugares.length ? tabela("Por lugar", lugares.slice(0, 20), true) : "") + "</div>"
          : '<div class="cartao rp-numeros-logo">' + ic("i-raspa") + "<div><b>Os números aparecem aqui desde o primeiro carimbo</b><span>Carimbos, raspadinhas, prêmios usados e o custo, por temporada e por lugar. Só contagens: ninguém é identificado.</span></div></div>") +
        "</section>";

      c.casca("raspadinha", '<div class="cabeca"><div><h1>Raspadinha Boraí</h1><p>A promoção do Boraí: carimbo a cada visita com QR e raspadinha com prêmio na 1ª visita e a cada 5 carimbos.</p></div></div>' +
        aviso + chave + nums + comoFunciona + temporadas + numerosSec);
      ligar();
    }

    function vazioTemporadas() {
      return '<div class="cartao rp-vazio">' + ic("i-raspa") + "<b>Comece pela temporada base</b><span>Uma temporada sem data de fim, com o prêmio da 1ª visita e o de cada 5 carimbos para cada tipo de lugar. Depois, eventos por cima.</span>" +
        (dono ? '<button type="button" class="bt" data-nova-vazio>' + ic("i-mais") + "Criar a temporada base</button>" : "") + "</div>";
    }

    function cartaoTemporada(t) {
      var s = SIT[t.situacao] || SIT.rascunho;
      var tipos = tiposDa(t);
      var onde = t.onde || {};
      var chipsOnde = (onde.tipos && onde.tipos.length ? onde.tipos.map(function (k) { return TIPOS[k] ? TIPOS[k].curto : k; }) : ["Todos os tipos"])
        .concat(onde.cidades && onde.cidades.length ? onde.cidades : ["Todas as cidades"])
        .concat(onde.lugares && onde.lugares.length ? [onde.lugares.length + (onde.lugares.length === 1 ? " lugar escolhido" : " lugares escolhidos")] : []);
      var premios = tipos.length ? tipos.map(function (k) {
        var p = t.premios[k], T = TIPOS[k];
        return '<div class="rp-premio"><span class="rp-premio-tipo" style="--cor:' + T.cor + '"><i>' + ic(T.ic) + "</i>" + esc(T.curto) + "</span>" +
          '<span class="rp-premio-etapa"><small>1ª visita</small><b>' + esc(p.primeira ? p.primeira.texto || textoDoPremio(p.primeira) : "—") + "</b>" + custoTxt(p.primeira) + "</span>" +
          '<span class="rp-premio-etapa"><small>A cada 5 carimbos</small><b>' + esc(p.aCada5 ? p.aCada5.texto || textoDoPremio(p.aCada5) : "—") + "</b>" + custoTxt(p.aCada5) + "</span></div>";
      }).join("") : '<p class="calmo">Sem prêmio escolhido ainda: a temporada não vale em nenhum lugar.</p>';
      var nt = numerosDa(t);
      var nums = nt ? '<div class="rp-t-nums"><span><b>' + c.milhar(nt.carimbos) + "</b>carimbos</span><span><b>" + c.milhar(nt.liberadas) + "</b>liberadas</span><span><b>" + c.milhar(nt.usadas) + "</b>usadas</span><span><b>" + c.reais(nt.custoBRL) + "</b>custo</span></div>" : "";
      var bts = "";
      if (dono) {
        var b = function (acao, txt, cls) { return '<button type="button" class="bt mini ' + (cls || "claro") + '" data-acao="' + acao + '" data-t="' + esc(t.id) + '">' + esc(txt) + "</button>"; };
        if (t.situacao !== "encerrada") bts += b("editar", "Editar");
        bts += b("copiar", "Copiar");
        if (t.situacao === "rascunho" || t.situacao === "pausada") bts += b("ligar", t.situacao === "pausada" ? "Retomar" : "Ligar temporada", "");
        if (t.situacao === "ligada") bts += b("pausar", "Pausar");
        if (t.situacao !== "encerrada") bts += b("encerrar", "Encerrar", "perigo");
      }
      return '<article class="cartao rp-temporada s-' + esc(t.situacao) + '">' +
        '<header><div><span class="tag ' + s.cls + '">' + esc(s.nome) + "</span>" + (t.fim ? '<span class="tag selo">Evento</span>' : '<span class="tag mare">Base</span>') + "<h3>" + esc(t.nome) + "</h3><p>" + esc(periodo(t)) + "</p></div>" +
        '<span class="rp-t-ic">' + ic("i-raspa") + "</span></header>" +
        '<div class="rp-t-bloco"><h4>Onde vale</h4><div class="rp-onde">' + chipsOnde.map(function (x) { return '<span class="chip">' + esc(x) + "</span>"; }).join("") + "</div></div>" +
        '<div class="rp-t-bloco"><h4>Prêmios</h4>' + premios + '<p class="rp-validade">' + ic("i-check") + "O prêmio vale " + (t.validadeDias || 30) + " dias depois de raspado, no próprio lugar.</p></div>" +
        limiteHtml(t) +
        nums +
        (bts ? '<footer class="rp-t-bts">' + bts + "</footer>" : "") +
        "</article>";
    }

    function custoTxt(p) {
      if (!p) return "";
      var v = custoDe(p);
      return "<em>" + (v ? "custo máximo " + c.reais(v) : "sem custo") + "</em>";
    }
    function limiteHtml(t) {
      if (t.limiteBRL == null || t.limiteBRL === "") return '<div class="rp-limite falta">' + ic("i-raio") + "<span><b>Falta o limite de gasto</b> · ele é preciso para ligar a temporada</span></div>";
      var gasto = Number(t.gastoBRL || 0), res = Number(t.reservadoBRL || 0), lim = Number(t.limiteBRL) || 1;
      var pg = Math.min(100, (100 * gasto) / lim), pr = Math.min(100 - pg, (100 * res) / lim);
      var sobra = Math.max(0, lim - gasto - res);
      return '<div class="rp-limite"><div class="rp-limite-topo"><b>Limite de gasto ' + c.reais(lim) + "</b><span>sobram " + c.reais(sobra) + "</span></div>" +
        '<div class="rp-barra" role="img" aria-label="' + esc("Usado " + c.reais(gasto) + ", reservado " + c.reais(res) + ", sobra " + c.reais(sobra)) + '"><i class="usado" style="width:' + pg.toFixed(1) + '%"></i><i class="reservado" style="width:' + pr.toFixed(1) + '%"></i></div>' +
        '<div class="rp-limite-leg"><span><i class="usado"></i>Usado ' + c.reais(gasto) + '</span><span><i class="reservado"></i>Reservado para raspadinhas valendo ' + c.reais(res) + "</span></div></div>";
    }

    // ── botões da tela ──
    function ligar() {
      var app = document.getElementById("conteudo");
      var sw = app.querySelector(".rp-interruptor");
      if (sw && dono) sw.onclick = function () {
        var vaiLigar = !d.ligada;
        c.pedir({
          titulo: vaiLigar ? "Ligar a Raspadinha Boraí?" : "Desligar a Raspadinha Boraí?",
          texto: vaiLigar
            ? (travaFechada() ? "A chave fica ligada e a raspadinha passa a valer no lançamento do Boraí." : "A partir de agora, cada chegada com QR nos lugares das temporadas ligadas ganha carimbo.")
            : "Ninguém ganha carimbo novo. O que já foi ganho continua valendo até vencer.",
          campo: "Por que? (fica no histórico)",
          botao: vaiLigar ? "Ligar" : "Desligar",
          ouro: vaiLigar,
          perigo: !vaiLigar,
        }, function (motivo) {
          if (!motivo) throw new Error("Escreva o motivo: ele fica no histórico.");
          return salvar("PUT", "/admin/borai/raspadinha/chave", { ligada: vaiLigar, motivo: motivo }, function () { d.ligada = vaiLigar; }).then(function () { if (!d.exemplo) c.avisar(vaiLigar ? "Raspadinha ligada." : "Raspadinha desligada."); });
        });
      };
      var nova = app.querySelector("#rp-nova") || app.querySelector("[data-nova-vazio]");
      if (nova) nova.onclick = function () { editor(null); };
      app.querySelectorAll("[data-acao]").forEach(function (b) {
        b.onclick = function () {
          var t = (d.temporadas || []).find(function (x) { return x.id === b.dataset.t; });
          if (!t) return;
          var a = b.dataset.acao;
          if (a === "editar") return editor(t);
          if (a === "copiar") return editor(Object.assign(JSON.parse(JSON.stringify(t)), { id: null, nome: t.nome + " (cópia)", situacao: "rascunho" }));
          var nova = a === "ligar" ? "ligada" : a === "pausar" ? "pausada" : "encerrada";
          if (nova === "ligada" && (t.limiteBRL == null || t.limiteBRL === "")) { c.avisar("Antes de ligar, ponha o limite de gasto da temporada (Editar).", true); return; }
          var textos = {
            ligada: ["Ligar “" + t.nome + "”?", (travaFechada() ? "Ela fica marcada como ligada e começa a valer no lançamento, " : "Ela passa a valer ") + "nos lugares e dias escolhidos."],
            pausada: ["Pausar “" + t.nome + "”?", "Para de dar carimbo e raspadinha por ela. O que já foi ganho continua valendo."],
            encerrada: ["Encerrar “" + t.nome + "”?", "Encerrada não volta: para recomeçar, copie. O que já foi ganho continua valendo até vencer."],
          }[nova];
          c.pedir({ titulo: textos[0], texto: textos[1], html: " ", botao: a === "ligar" ? (t.situacao === "pausada" ? "Retomar" : "Ligar") : a === "pausar" ? "Pausar" : "Encerrar", ouro: a === "ligar", perigo: a === "encerrar" }, function () {
            return salvar("POST", "/admin/borai/raspadinha/temporadas/" + encodeURIComponent(t.id) + "/situacao", { situacao: nova }, function () { t.situacao = nova; });
          });
        };
      });
    }

    // ── criar e editar em passos curtos ──
    function premioVazio() { return { tipo: "percentual", valor: 10, tetoBRL: 30, item: "", custoBRL: 30 }; }
    function editor(t0) {
      var novo = !t0 || !t0.id;
      var t = JSON.parse(JSON.stringify(t0 || { nome: "", situacao: "rascunho", inicio: hojeMais(1), fim: null, onde: { tipos: [], cidades: [], lugares: [] }, premios: {}, validadeDias: 30 }));
      t.onde = t.onde || { tipos: [], cidades: [], lugares: [] };
      t.premios = t.premios || {};
      if (novo && !Object.keys(t.premios).length) ORDEM_TIPOS.forEach(function (k) { t.premios[k] = { primeira: premioVazio(k), aCada5: { tipo: "percentual", valor: 15, tetoBRL: 40, item: "", custoBRL: 40 } }; });
      var passo = 0;
      var PASSOS = ["Nome e datas", "Onde vale", "Prêmios", "Prévia"];
      var fundo = document.createElement("div");
      fundo.className = "fundo-janela";
      fundo.innerHTML = '<div class="janela rp-editor" role="dialog" aria-modal="true" aria-label="' + (novo ? "Nova temporada" : "Editar temporada") + '"><button type="button" class="rp-ed-fechar" aria-label="Fechar">×</button>' +
        "<h2>" + (novo ? "Nova temporada" : "Editar “" + esc(t.nome) + "”") + "</h2>" +
        '<ol class="rp-ed-passos"></ol><div class="rp-ed-corpo"></div><div class="erro" hidden></div>' +
        '<div class="botoes"><button type="button" class="bt claro" data-volta>Voltar</button><button type="button" class="bt" data-segue>Próximo</button></div></div>';
      document.body.appendChild(fundo);
      var j = fundo.querySelector(".janela"), corpo = j.querySelector(".rp-ed-corpo"), er = j.querySelector(".erro");
      var fechar = function () { fundo.remove(); document.removeEventListener("keydown", esc_); };
      var esc_ = function (e) { if (e.key === "Escape") fechar(); };
      document.addEventListener("keydown", esc_);
      j.querySelector(".rp-ed-fechar").onclick = fechar;
      fundo.onclick = function (e) { if (e.target === fundo) fechar(); };

      function tiposAtivos() { return ORDEM_TIPOS.filter(function (k) { return (!t.onde.tipos.length || t.onde.tipos.indexOf(k) >= 0); }); }
      function mostrar() {
        er.hidden = true;
        j.querySelector(".rp-ed-passos").innerHTML = PASSOS.map(function (p, i) { return '<li class="' + (i === passo ? "agora" : i < passo ? "feito" : "") + '"><span>' + (i < passo ? "✓" : i + 1) + "</span>" + esc(p) + "</li>"; }).join("");
        j.querySelector("[data-volta]").textContent = passo === 0 ? "Cancelar" : "Voltar";
        j.querySelector("[data-segue]").textContent = passo === PASSOS.length - 1 ? (novo ? "Salvar temporada" : "Salvar mudanças") : "Próximo";
        j.querySelector("[data-segue]").className = "bt" + (passo === PASSOS.length - 1 ? " ouro" : "");
        corpo.innerHTML = [passoNome, passoOnde, passoPremios, passoPrevia][passo]();
        ligarPasso();
        var pri = corpo.querySelector("input,select,textarea");
        if (pri && passo < 3) pri.focus({ preventScroll: true });
        j.scrollTop = 0;
      }
      function passoNome() {
        return '<label class="campo"><span>Nome da temporada</span><input name="nome" maxlength="60" required placeholder="Ex.: Verão no Litoral Norte" value="' + esc(t.nome) + '"></label>' +
          '<div class="rp-ed-duas"><label class="campo"><span>Começa em</span><input type="date" name="inicio" required value="' + esc(t.inicio || "") + '"></label>' +
          '<label class="campo"><span>Termina em</span><input type="date" name="fim" value="' + esc(t.fim || "") + '"' + (t.fim ? "" : " disabled") + "></label></div>" +
          '<label class="rp-ed-marca"><input type="checkbox" name="semFim"' + (t.fim ? "" : " checked") + "> Sem data para terminar (é a base; eventos com data passam por cima)</label>" +
          '<label class="campo"><span>O prêmio vale por</span><select name="validade">' + [7, 15, 30, 60, 90].map(function (n) { return '<option value="' + n + '"' + (Number(t.validadeDias) === n ? " selected" : "") + ">" + n + " dias depois de raspado</option>"; }).join("") + "</select></label>" +
          '<label class="campo"><span>Limite de gasto da temporada (R$)</span><input type="number" name="limite" min="0" step="50" placeholder="Ex.: 5000" value="' + esc(t.limiteBRL == null ? "" : t.limiteBRL) + '"></label>' +
          '<p class="calmo pequeno rp-ed-ajuda">Conta o que já foi usado e o reservado para as raspadinhas que ainda valem. Sem saldo, a temporada pausa sozinha e o time é avisado; o que já foi ganho vale até vencer.</p>' +
          (t.situacao === "ligada" ? '<p class="rp-ed-nota">' + c.ic("i-raio") + "Esta temporada está ligada: mudanças valem só para as raspadinhas novas. As já ganhas ficam como estão.</p>" : "");
      }
      function passoOnde() {
        var tiposHtml = ORDEM_TIPOS.map(function (k) { var T = TIPOS[k]; var on = !t.onde.tipos.length || t.onde.tipos.indexOf(k) >= 0; return '<label class="rp-ed-tipo' + (on ? " on" : "") + '" style="--cor:' + T.cor + '"><input type="checkbox" name="tipo" value="' + k + '"' + (on ? " checked" : "") + "><i>" + c.ic(T.ic) + "</i><b>" + esc(T.nome) + "</b></label>"; }).join("");
        var todasCid = !t.onde.cidades.length;
        var cidades = CIDADES.concat(t.onde.cidades.filter(function (x) { return CIDADES.indexOf(x) < 0; }));
        return '<h3 class="rp-ed-h">Tipos de lugar</h3><div class="rp-ed-tipos">' + tiposHtml + "</div>" +
          '<h3 class="rp-ed-h">Cidades</h3><label class="rp-ed-marca"><input type="checkbox" name="todasCidades"' + (todasCid ? " checked" : "") + "> Todas as cidades do Boraí</label>" +
          '<div class="chips rp-ed-cidades"' + (todasCid ? " hidden" : "") + ">" + cidades.map(function (x) { return '<button type="button" class="chip' + (t.onde.cidades.indexOf(x) >= 0 ? " ativo" : "") + '" data-cid="' + esc(x) + '">' + esc(x) + "</button>"; }).join("") +
          '<label class="rp-ed-outra"><input name="outraCidade" placeholder="Outra cidade" maxlength="40"><button type="button" class="bt mini claro" data-outra>Pôr</button></label></div>' +
          '<h3 class="rp-ed-h">Lugares escolhidos <small>(opcional)</small></h3><p class="calmo pequeno">Em branco = todos os parceiros dos tipos e cidades acima.</p>' +
          '<div class="rp-ed-lugares">' + t.onde.lugares.map(function (x, i) { return '<span class="chip ativo">' + esc(x) + ' <button type="button" aria-label="Tirar" data-tira-lugar="' + i + '">×</button></span>'; }).join("") +
          '<label class="rp-ed-outra"><input name="lugar" placeholder="Nome ou código do parceiro" maxlength="80"><button type="button" class="bt mini claro" data-lugar>Pôr</button></label></div>';
      }
      function editorPremio(k, etapa, p) {
        p = p || { tipo: "percentual", valor: 10, item: "", custoBRL: 0 };
        var nm = k + "-" + etapa;
        return '<div class="rp-ed-premio" data-k="' + k + '" data-etapa="' + etapa + '"><small>' + (etapa === "primeira" ? "1ª visita" : "A cada 5 carimbos") + "</small>" +
          '<div class="rp-ed-seg" role="radiogroup">' + [["percentual", "% na conta"], ["valor", "R$ de desconto"], ["item", "Item grátis"]].map(function (o) { return '<label' + (p.tipo === o[0] ? ' class="on"' : "") + '><input type="radio" name="' + nm + '" value="' + o[0] + '"' + (p.tipo === o[0] ? " checked" : "") + ">" + o[1] + "</label>"; }).join("") + "</div>" +
          '<div class="rp-ed-duas">' +
          (p.tipo === "item" ? '<label class="campo"><span>Qual item</span><input name="item" maxlength="50" placeholder="Ex.: Caipirinha da casa" value="' + esc(p.item || "") + '"></label>' : '<label class="campo"><span>' + (p.tipo === "percentual" ? "Desconto (%)" : "Desconto (R$)") + '</span><input name="valor" type="number" min="1" max="' + (p.tipo === "percentual" ? 100 : 5000) + '" step="1" value="' + esc(p.valor == null ? "" : p.valor) + '"></label>') +
          (p.tipo === "percentual" ? '<label class="campo"><span>Até quanto (R$)</span><input name="teto" type="number" min="1" step="1" placeholder="Ex.: 30" value="' + esc(p.tetoBRL == null ? "" : p.tetoBRL) + '"></label>'
            : p.tipo === "item" ? '<label class="campo"><span>Valor do item (R$)</span><input name="custo" type="number" min="0" step="1" value="' + esc(p.custoBRL == null ? "" : p.custoBRL) + '"></label>'
            : '<div class="campo rp-ed-custo"><span>Custo máximo</span><b>' + rs(p.valor) + "</b></div>") + "</div>" +
          '<p class="rp-ed-diz">O viajante vê: <b>' + esc(textoDoPremio(p)) + "</b></p></div>";
      }
      function passoPremios() {
        var ks = tiposAtivos();
        return '<p class="calmo pequeno">Todos ganham o mesmo prêmio na mesma etapa, temporada e tipo de lugar. Tipo sem prêmio fica fora da temporada.</p>' +
          ks.map(function (k) {
            var T = TIPOS[k], pr = t.premios[k];
            return '<section class="rp-ed-ptipo" style="--cor:' + T.cor + '"><header><i>' + c.ic(T.ic) + "</i><b>" + esc(T.nome) + '</b><label class="rp-ed-marca"><input type="checkbox" data-fora="' + k + '"' + (pr ? "" : " checked") + "> Fica fora</label></header>" +
              (pr ? '<div class="rp-ed-etapas">' + editorPremio(k, "primeira", pr.primeira) + editorPremio(k, "aCada5", pr.aCada5) + "</div>" : '<p class="calmo pequeno">Este tipo não entra nesta temporada.</p>') + "</section>";
          }).join("");
      }
      function passoPrevia() {
        var ks = tiposAtivos().filter(function (k) { return t.premios[k]; });
        var k = ks[0] || "restaurante", pr = t.premios[k] || { primeira: premioVazio(k), aCada5: premioVazio(k) }, T = TIPOS[k];
        var exemploLugar = { restaurante: "Quiosque Pé na Areia", loja: "Ateliê de Cerâmica", passeio: "Passeio de Escuna", hospedagem: "Pousada Praia do Itaguá" }[k];
        var custo = ks.reduce(function (s, x) { var p = t.premios[x]; return s + (p.primeira ? custoDe(p.primeira) : 0) + (p.aCada5 ? custoDe(p.aCada5) : 0); }, 0);
        return '<p class="calmo pequeno">Assim o viajante vê no app' + (ks.length > 1 ? ", num " + esc(T.curto.toLowerCase()) + " (os outros tipos seguem o mesmo jeito)" : "") + ".</p>" +
          '<div class="rp-previa">' +
          '<div class="rp-cel"><div class="rp-cel-topo"><span style="--cor:' + T.cor + '">' + c.ic(T.ic) + "</span><b>" + esc(exemploLugar) + "</b></div>" +
          '<div class="rp-cartela"><small>Raspadinha Boraí · ' + esc(t.nome || "Temporada") + "</small><b>Sua cartela aqui</b>" +
          '<div class="rp-carimbos">' + [1, 2, 3, 4, 5].map(function (i) { return '<span class="' + (i <= 2 ? "ok" : "") + '">' + (i <= 2 ? c.ic("i-check") : i) + "</span>"; }).join("") + "</div>" +
          "<p>Faltam 3 carimbos para a próxima raspadinha</p></div>" +
          '<div class="rp-cel-premios"><div><small>1ª visita</small><b>' + esc(textoDoPremio(pr.primeira)) + '</b></div><div><small>A cada 5 carimbos</small><b>' + esc(textoDoPremio(pr.aCada5)) + "</b></div></div></div>" +
          '<div class="rp-cel"><div class="rp-raspa"><small>Você ganhou uma raspadinha!</small><div class="rp-raspa-area"><div class="rp-raspa-premio"><span>' + c.ic("i-joia") + "</span><b>" + esc(textoDoPremio(pr.primeira)) + "</b><em>no " + esc(exemploLugar) + "</em></div><div class=\"rp-raspa-capa\"><b>Raspe aqui</b></div></div>" +
          "<p>Toda raspadinha tem prêmio. Vale " + (t.validadeDias || 30) + " dias, no próprio lugar: mostre o QR do prêmio.</p></div></div>" +
          "</div>" +
          '<div class="rp-resumo"><div><small>Temporada</small><b>' + esc(t.nome || "—") + "</b><span>" + esc(periodo(t)) + "</span></div><div><small>Tipos com prêmio</small><b>" + ks.length + "</b><span>" + esc(ks.map(function (x) { return TIPOS[x].curto; }).join(", ") || "nenhum") + "</span></div>" +
          "<div><small>Custo máximo por pessoa</small><b>" + c.reais(custo / Math.max(1, ks.length)) + "</b><span>1ª visita + 5 carimbos, média dos tipos</span></div></div>";
      }

      function lerPasso() {
        var f = corpo;
        if (passo === 0) {
          t.nome = f.querySelector("[name=nome]").value.trim();
          t.inicio = f.querySelector("[name=inicio]").value;
          t.fim = f.querySelector("[name=semFim]").checked ? null : f.querySelector("[name=fim]").value || null;
          t.validadeDias = Number(f.querySelector("[name=validade]").value);
          var lim = f.querySelector("[name=limite]").value;
          t.limiteBRL = lim === "" ? null : Number(lim);
          if (t.limiteBRL != null && !(t.limiteBRL > 0)) return "O limite de gasto precisa ser maior que zero (ou fica em branco no rascunho).";
          if (!t.nome) return "Dê um nome à temporada.";
          if (!t.inicio) return "Escolha quando começa.";
          if (!f.querySelector("[name=semFim]").checked && !t.fim) return "Escolha quando termina, ou marque “Sem data para terminar”.";
          if (t.fim && t.fim < t.inicio) return "O fim vem depois do começo.";
        }
        if (passo === 1) {
          var marcados = Array.prototype.map.call(f.querySelectorAll("[name=tipo]:checked"), function (x) { return x.value; });
          if (!marcados.length) return "Escolha pelo menos um tipo de lugar.";
          t.onde.tipos = marcados.length === ORDEM_TIPOS.length ? [] : marcados;
          if (f.querySelector("[name=todasCidades]").checked) t.onde.cidades = [];
          else if (!t.onde.cidades.length) return "Escolha as cidades, ou marque “Todas as cidades”.";
        }
        if (passo === 2) {
          var erro = null;
          f.querySelectorAll(".rp-ed-premio").forEach(function (b) {
            var k = b.dataset.k, etapa = b.dataset.etapa, p = t.premios[k][etapa] = t.premios[k][etapa] || {};
            p.tipo = b.querySelector("input[type=radio]:checked").value;
            var v = b.querySelector("[name=valor]"), it = b.querySelector("[name=item]");
            p.valor = v ? Number(v.value) : null;
            p.item = it ? it.value.trim() : "";
            var te = b.querySelector("[name=teto]"), cu = b.querySelector("[name=custo]");
            p.tetoBRL = p.tipo === "percentual" ? Number(te && te.value) || null : null;
            if (p.tipo === "item") p.custoBRL = Number(cu && cu.value || 0);
            p.custoBRL = custoDe(p);
            p.texto = textoDoPremio(p);
            if (!erro && p.tipo === "percentual" && !(p.tetoBRL > 0)) erro = TIPOS[k].curto + ": desconto em % precisa de um teto em reais (ex.: 10%, até R$ 30).";
            if (!erro && p.tipo !== "item" && !(p.valor > 0)) erro = TIPOS[k].curto + ": escreva o valor do desconto.";
            if (!erro && p.tipo === "percentual" && p.valor > 100) erro = TIPOS[k].curto + ": o desconto vai até 100%.";
            if (!erro && p.tipo === "item" && !p.item) erro = TIPOS[k].curto + ": diga qual é o item grátis.";
            if (!erro && p.custoBRL < 0) erro = "O custo não pode ser negativo.";
          });
          if (erro) return erro;
          if (!tiposAtivos().some(function (k) { return t.premios[k]; })) return "Pelo menos um tipo precisa de prêmio.";
        }
        return null;
      }
      function ligarPasso() {
        var f = corpo;
        if (passo === 0) {
          var sf = f.querySelector("[name=semFim]"), fim = f.querySelector("[name=fim]");
          sf.onchange = function () { fim.disabled = sf.checked; if (!sf.checked && !fim.value) fim.value = hojeMais(30); };
        }
        if (passo === 1) {
          f.querySelectorAll("[name=tipo]").forEach(function (x) { x.onchange = function () { x.closest("label").classList.toggle("on", x.checked); }; });
          var todas = f.querySelector("[name=todasCidades]"), caixa = f.querySelector(".rp-ed-cidades");
          todas.onchange = function () { caixa.hidden = todas.checked; };
          f.querySelectorAll("[data-cid]").forEach(function (b) {
            b.onclick = function () { var x = b.dataset.cid, i = t.onde.cidades.indexOf(x); if (i >= 0) t.onde.cidades.splice(i, 1); else t.onde.cidades.push(x); b.classList.toggle("ativo", i < 0); };
          });
          var guardarTipos = function () { var m = Array.prototype.map.call(f.querySelectorAll("[name=tipo]:checked"), function (x) { return x.value; }); t.onde.tipos = m.length === ORDEM_TIPOS.length ? [] : m; };
          f.querySelector("[data-outra]").onclick = function () { var i = f.querySelector("[name=outraCidade]"), v = i.value.trim(); if (v && t.onde.cidades.indexOf(v) < 0) t.onde.cidades.push(v); guardarTipos(); mostrar(); };
          f.querySelector("[data-lugar]").onclick = function () { var i = f.querySelector("[name=lugar]"), v = i.value.trim(); if (v && t.onde.lugares.indexOf(v) < 0) t.onde.lugares.push(v); guardarTipos(); mostrar(); };
          f.querySelectorAll("[data-tira-lugar]").forEach(function (b) { b.onclick = function () { t.onde.lugares.splice(Number(b.dataset.tiraLugar), 1); guardarTipos(); mostrar(); }; });
        }
        if (passo === 2) {
          // trocar o jeito do prêmio redesenha só aquele bloco; o texto do viajante acompanha o que se digita
          var guarda = function () { f.querySelectorAll(".rp-ed-premio").forEach(function (b) { var k = b.dataset.k, e = b.dataset.etapa, p = t.premios[k][e]; var v = b.querySelector("[name=valor]"), it = b.querySelector("[name=item]"), te = b.querySelector("[name=teto]"), cu = b.querySelector("[name=custo]"); if (v) p.valor = Number(v.value); if (it) p.item = it.value; if (te) p.tetoBRL = Number(te.value) || null; if (cu) p.custoBRL = Number(cu.value || 0); }); };
          f.querySelectorAll(".rp-ed-premio input[type=radio]").forEach(function (r) {
            r.onchange = function () { guarda(); var b = r.closest(".rp-ed-premio"), p = t.premios[b.dataset.k][b.dataset.etapa]; p.tipo = r.value; if (p.tipo !== "item" && !(p.valor > 0)) p.valor = p.tipo === "percentual" ? 10 : 20; if (p.tipo === "percentual" && !p.tetoBRL) p.tetoBRL = 30; b.outerHTML = editorPremio(b.dataset.k, b.dataset.etapa, p); ligarPasso(); };
          });
          f.querySelectorAll(".rp-ed-premio [name=valor], .rp-ed-premio [name=item], .rp-ed-premio [name=teto]").forEach(function (i) {
            i.oninput = function () { var b = i.closest(".rp-ed-premio"), p = t.premios[b.dataset.k][b.dataset.etapa]; if (i.name === "valor") p.valor = Number(i.value); else if (i.name === "teto") p.tetoBRL = Number(i.value) || null; else p.item = i.value.trim(); b.querySelector(".rp-ed-diz b").textContent = textoDoPremio(p); var cm = b.querySelector(".rp-ed-custo b"); if (cm) cm.textContent = rs(p.valor); };
          });
          f.querySelectorAll("[data-fora]").forEach(function (x) {
            x.onchange = function () { guarda(); var k = x.dataset.fora; if (x.checked) delete t.premios[k]; else t.premios[k] = { primeira: premioVazio(k), aCada5: { tipo: "percentual", valor: 15, tetoBRL: 40, item: "", custoBRL: 40 } }; mostrar(); };
          });
        }
      }
      j.querySelector("[data-volta]").onclick = function () { if (passo === 0) return fechar(); passo--; mostrar(); };
      j.querySelector("[data-segue]").onclick = function () {
        var e = lerPasso();
        if (e) { er.hidden = false; er.textContent = e; return; }
        if (passo < PASSOS.length - 1) { passo++; mostrar(); return; }
        // tira prêmio dos tipos que ficaram fora do "onde vale"
        if (t.onde.tipos.length) Object.keys(t.premios).forEach(function (k) { if (t.onde.tipos.indexOf(k) < 0) delete t.premios[k]; });
        var corpoT = { nome: t.nome, inicio: t.inicio, fim: t.fim, onde: t.onde, premios: t.premios, validadeDias: t.validadeDias, limiteBRL: t.limiteBRL };
        var bt = j.querySelector("[data-segue]");
        bt.disabled = true;
        var feito = novo
          ? salvar("POST", "/admin/borai/raspadinha/temporadas", corpoT, function () { d.temporadas.push(Object.assign({ id: "ex-" + Date.now(), situacao: "rascunho", criadaEm: new Date().toISOString() }, corpoT)); })
          : salvar("PUT", "/admin/borai/raspadinha/temporadas/" + encodeURIComponent(t0.id), corpoT, function () { Object.assign(t0, corpoT); });
        feito.then(function () { fechar(); if (!d.exemplo) c.avisar(novo ? "Temporada salva como rascunho." : "Temporada atualizada."); }).catch(function (err) { er.hidden = false; er.textContent = err.message; bt.disabled = false; });
      };
      mostrar();
    }
  };
  window.BoraiRaspadinha.textoDoPremio = textoDoPremio;
})();
