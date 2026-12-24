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
    servico: { nome: "Serviços (spa, aulas, beleza)", curto: "Serviço", ic: "i-joia", cor: "#C27A1F" },
    hospedagem: { nome: "Hospedagem", curto: "Hospedagem", ic: "i-cama", cor: "#2F7FB8" },
  };
  var ORDEM_TIPOS = ["restaurante", "loja", "passeio", "servico", "hospedagem"];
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
      restaurante: { primeira: p("item", null, "Sobremesa da casa", 12), aCada5: p("percentual", 15, "", 24) },
      loja: { primeira: p("percentual", 10, "", 12), aCada5: p("valor", 30, "", 30) },
      passeio: { primeira: p("valor", 20, "", 20), aCada5: p("percentual", 20, "", 38) },
      servico: { primeira: p("percentual", 10, "", 20), aCada5: p("valor", 40, "", 40) },
      hospedagem: { primeira: p("item", null, "Café da manhã especial", 25), aCada5: p("percentual", 10, "", 60) },
    };
    var agora = new Date().toISOString();
    return {
      exemplo: true,
      travaDoMotor: true,
      ligada: false,
      temporadas: [
        { id: "ex-base", nome: "Raspadinha Boraí", situacao: "ligada", inicio: hojeMais(-60), fim: null, onde: { tipos: [], cidades: [], lugares: [] }, premios: base, validadeDias: 30, limiteBRL: 12000, gastoBRL: 4980, reservadoBRL: 1340, criadaEm: agora },
        { id: "ex-verao", nome: "Verão no Litoral Norte", situacao: "ligada", inicio: hojeMais(-20), fim: hojeMais(40), onde: { tipos: ["restaurante", "passeio"], cidades: ["Ubatuba", "Caraguatatuba", "Ilhabela", "São Sebastião"], lugares: [] },
          premios: { restaurante: { primeira: p("item", null, "Caipirinha", 8), aCada5: p("percentual", 20, "", 32) }, passeio: { primeira: p("valor", 30, "", 30), aCada5: p("item", null, "Foto oficial do passeio", 15) } }, validadeDias: 30, limiteBRL: 5000, gastoBRL: 3480, reservadoBRL: 690, criadaEm: agora },
        { id: "ex-camarao", nome: "Festival do Camarão em Ilhabela", situacao: "pausada", pausadaPorLimite: true, motivoPausa: "limite", esperando: { quantidade: 3, custoBRL: 30 }, inicio: hojeMais(-12), fim: hojeMais(8), onde: { tipos: ["restaurante"], cidades: ["Ilhabela"], lugares: [] },
          premios: { restaurante: { primeira: p("item", null, "Chopp", 10), aCada5: p("percentual", 15, "", 35) } }, validadeDias: 15, limiteBRL: 2000, gastoBRL: 1860, reservadoBRL: 140, criadaEm: agora },
        { id: "ex-carnaval", nome: "Carnaval no Circuito das Águas", situacao: "rascunho", inicio: hojeMais(50), fim: hojeMais(56), onde: { tipos: [], cidades: ["Serra Negra", "Águas de Lindóia", "Socorro", "Amparo"], lugares: [] },
          premios: { restaurante: { primeira: p("percentual", 20, "", 28), aCada5: p("percentual", 25, "", 40) }, loja: { primeira: p("percentual", 15, "", 18), aCada5: p("valor", 40, "", 40) }, hospedagem: { primeira: p("item", null, "Late checkout até 15h", 0), aCada5: p("percentual", 15, "", 90) } }, validadeDias: 15, limiteBRL: null, gastoBRL: 0, reservadoBRL: 0, criadaEm: agora },
      ],
      // números de exemplo, para ver como a tela fica depois do lançamento
      numeros: { carimbos: 1462, liberadas: 471, raspadas: 446, usadas: 352, vencidas: 12, custoBRL: 10320 },
      paraConferir: [
        { id: "pc-1", tipo: "pessoas_acima_da_reserva", lugarId: "x1", lugarNome: "Quiosque Pé na Areia", dia: hojeMais(-1), em: new Date(Date.now() - 20 * 36e5).toISOString(), reservadas: 2, confirmadas: 8, chegadas: null, raspadinhas: 2, custoBRL: 24 },
        { id: "pc-2", tipo: "muitas_chegadas_no_dia", lugarId: "x3", lugarNome: "Bar do Mirante", dia: hojeMais(-3), em: new Date(Date.now() - 70 * 36e5).toISOString(), reservadas: null, confirmadas: null, chegadas: 4, raspadinhas: 1, custoBRL: 10 },
      ],
      porTemporada: [
        { id: "ex-base", nome: "Raspadinha Boraí", carimbos: 902, liberadas: 288, raspadas: 271, usadas: 210, custoBRL: 4980 },
        { id: "ex-verao", nome: "Verão no Litoral Norte", carimbos: 382, liberadas: 124, raspadas: 118, usadas: 91, custoBRL: 3480 },
        { id: "ex-camarao", nome: "Festival do Camarão em Ilhabela", carimbos: 178, liberadas: 59, raspadas: 57, usadas: 51, custoBRL: 1860 },
      ],
      porLugar: [
        { id: "x1", nome: "Quiosque Pé na Areia", cidade: "Ubatuba", tipo: "restaurante", carimbos: 214, liberadas: 66, raspadas: 63, usadas: 52, custoBRL: 1210 },
        { id: "x2", nome: "Passeio de Escuna Ilha Anchieta", cidade: "Ubatuba", tipo: "passeio", carimbos: 176, liberadas: 52, raspadas: 50, usadas: 41, custoBRL: 1150 },
        { id: "x3", nome: "Bar do Mirante", cidade: "Serra Negra", tipo: "restaurante", carimbos: 158, liberadas: 49, raspadas: 47, usadas: 36, custoBRL: 760 },
        { id: "x4", nome: "Hotel Mirante Toninhas", cidade: "Ubatuba", tipo: "hospedagem", carimbos: 131, liberadas: 41, raspadas: 38, usadas: 30, custoBRL: 1320 },
        { id: "x6", nome: "Bar Gaivota", cidade: "Ilhabela", tipo: "restaurante", carimbos: 112, liberadas: 37, raspadas: 36, usadas: 33, custoBRL: 640 },
        { id: "x5", nome: "Ateliê de Cerâmica Barro Vivo", cidade: "Cunha", tipo: "loja", carimbos: 97, liberadas: 31, raspadas: 29, usadas: 22, custoBRL: 410 },
      ],
    };
  }
  // tabela de repasse de exemplo: o Boraí paga o custo do item, não o preço de venda (Erling, 24/12)
  function exemploRepasses() {
    return {
      exemplo: true,
      itens: [
        { item: "Caipirinha", valorBRL: 8 }, { item: "Chopp", valorBRL: 10 }, { item: "Sobremesa da casa", valorBRL: 12 },
        { item: "Café da manhã especial", valorBRL: 25 }, { item: "Foto oficial do passeio", valorBRL: 15 }, { item: "Late checkout até 15h", valorBRL: 0 },
      ],
      porLugar: [
        { lugarId: "x1", nome: "Quiosque Pé na Areia", cidade: "Ubatuba", tipo: "restaurante", itens: [{ item: "Caipirinha", valorBRL: 9, origem: "revisão ajustada", em: hojeMais(-6) }] },
        { lugarId: "x3", nome: "Bar do Mirante", cidade: "Serra Negra", tipo: "restaurante", itens: [{ item: "Chopp", valorBRL: 11, origem: "revisão aprovada", em: hojeMais(-12) }] },
      ],
    };
  }
  function exemploRevisoes() {
    var dia = function (n) { return new Date(Date.now() - n * 36e5).toISOString(); };
    return {
      exemplo: true,
      revisoes: [
        { id: "rv-2", lugarId: "x6", lugar: { nome: "Bar Gaivota", cidade: "Ilhabela", tipo: "restaurante" }, item: "Caipirinha", valorAtualBRL: 8, valorSugeridoBRL: 12, motivo: "Nossa caipirinha é de cachaça artesanal da ilha; só a dose sai por mais de R$ 10.", entregues: 34, situacao: "aberta", criadaEm: dia(5) },
        { id: "rv-3", lugarId: "x4", lugar: { nome: "Hotel Mirante Toninhas", cidade: "Ubatuba", tipo: "hospedagem" }, item: "Café da manhã especial", valorAtualBRL: 25, valorSugeridoBRL: 32, motivo: "O café especial leva frutas da estação e pães feitos aqui; o custo por pessoa ficou em R$ 30.", entregues: 18, situacao: "aberta", criadaEm: dia(28) },
        { id: "rv-1", lugarId: "x1", lugar: { nome: "Quiosque Pé na Areia", cidade: "Ubatuba", tipo: "restaurante" }, item: "Caipirinha", valorAtualBRL: 8, valorSugeridoBRL: 10, motivo: "Usamos limão e cachaça de primeira.", entregues: 41, situacao: "ajustada", valorFinalBRL: 9, resposta: "Analisamos e ajustamos para R$ 9 por caipirinha. Obrigado por avisar!", criadaEm: dia(190), decididaEm: dia(150) },
      ],
    };
  }

  // o motor manda alguns nomes diferentes: tudo vira um formato só para a tela
  function ultimaPausa(t) { var p = t.pausas || []; return p.length ? p[p.length - 1] : null; }
  function normRasp(r) {
    r = r || {};
    (r.temporadas || []).forEach(function (t) { if (t.situacao === "pausada" && t.pausadaPorLimite == null) { var u = ultimaPausa(t); t.pausadaPorLimite = !!(u && u.motivo === "limite"); } });
    r.porLugar = (r.porLugar || []).map(function (x) { return Object.assign({}, x, { id: x.id || x.lugarId }); });
    r.paraConferir = r.paraConferir || [];
    return r;
  }
  function normRep(r) {
    r = r || {};
    if (!r.itens && r.tabela) r.itens = r.tabela;
    r.itens = r.itens || [];
    r.porLugar = (r.porLugar || []).map(function (l) {
      return Object.assign({}, l, { itens: (l.itens || []).map(function (x) { return Object.assign({ origem: x.revisaoId ? "pedido de revisão" : "valor do time", em: x.desde }, x); }) });
    });
    return r;
  }
  function normRev(r) {
    r = r || {};
    var lista = r.revisoes && r.revisoes.length ? r.revisoes : r.itens || [];
    r.revisoes = lista.map(function (v) {
      return Object.assign({}, v, {
        lugar: v.lugar || { nome: v.lugarNome },
        valorAtualBRL: v.valorAtualBRL != null ? v.valorAtualBRL : v.valorAntesBRL,
        valorFinalBRL: v.valorFinalBRL != null ? v.valorFinalBRL : v.valorBRL,
      });
    });
    return r;
  }


  var rs = function (n) { return "R$\u00a0" + Number(n || 0).toLocaleString("pt-BR"); };
  function textoDoPremio(p) {
    if (!p) return "";
    if (p.tipo === "percentual") return (p.valor || 0) + "% de desconto na conta" + (p.tetoBRL ? ", até " + rs(p.tetoBRL) : "");
    if (p.tipo === "valor") return rs(p.valor) + " de desconto";
    return p.item ? p.item + " grátis" : "Item grátis";
  }

  /**
   * @param {{ casca: Function, carregando: Function, falhou: Function, api: Function, esc: Function, ic: Function, avisar: Function,
   *   pedir: Function, faixa: Function, milhar: Function, reais: Function, data: Function, eu: any, demo: boolean }} c
   */
  // número que o motor não mandou aparece como "–", nunca como 0
  function comTraco(c) {
    var t = Object.create(c), vazio = function (v) { return v === null || v === undefined || v === "" || (typeof v === "number" && isNaN(v)); };
    t.milhar = function (v) { return vazio(v) ? "–" : c.milhar(v); };
    t.reais = function (v) { return vazio(v) ? "–" : String(c.reais(v)).replace("R$ ", "R$\u00a0"); };
    return t;
  }
  function esperandoDe(t) { var e = t && t.esperando; return e && Number(e.quantidade) > 0 ? { n: Number(e.quantidade), custo: Number(e.custoBRL || 0) } : null; }
  function esperandoTxt(c, e) { return c.milhar(e.n) + (e.n === 1 ? " raspadinha esperando" : " raspadinhas esperando") + " (" + c.reais(e.custo) + ")"; }

  window.BoraiRaspadinha = function (c) {
    c = comTraco(c);
    var esc = c.esc, ic = c.ic;
    var dono = c.eu && c.eu.papel === "dono";
    var d = null;

    var rep = null, rev = null, aba = "temporadas", pintado = false;
    var ehFalta = function (e) { return /404|not found|não encontr/i.test(e.message || ""); };
    // três pedidos: a raspadinha, a tabela de repasse e os pedidos de revisão; o que o motor ainda não tem vira exemplo
    function pegarTudo() {
      var um = function (caminho, ex) { return c.demo ? Promise.resolve(ex()) : c.api("GET", caminho).catch(function (e) { if (ehFalta(e)) return ex(); throw e; }); };
      return Promise.all([um("/admin/borai/raspadinha", exemplo), um("/admin/borai/raspadinha/repasses", exemploRepasses), um("/admin/borai/raspadinha/repasses/revisoes", exemploRevisoes)])
        .then(function (r) { d = normRasp(r[0]); rep = normRep(r[1]); rev = normRev(r[2]); contar(); });
    }
    function abertas() { return ((rev && rev.revisoes) || []).filter(function (x) { return x.situacao === "aberta"; }); }
    // contador do menu: de verdade, ou do exemplo só no modo apresentação (fora dele o exemplo não mexe no menu)
    function contar() { if (c.contar && (!rev.exemplo || c.demo)) c.contar(abertas().length); }
    c.carregando("raspadinha");
    pegarTudo().then(pintar).catch(function (e) { c.falhou("raspadinha", e); });

    function travaFechada() { return d.travaDoMotor === true || d.travaDoMotor === "fechada"; }
    function salvar(metodo, caminho, corpo, mudarLocal, de) {
      if ((de || d).exemplo) { mudarLocal(); contar(); c.avisar("Exemplo: mudou só nesta tela, nada foi salvo."); pintar(); return Promise.resolve(); }
      return c.api(metodo, caminho, corpo).then(pegarTudo).then(pintar);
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
      var y = pintado ? window.scrollY : 0;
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
      var parteExemplo = d.exemplo ? "" : [rep.exemplo ? "a tabela de repasse" : "", rev.exemplo ? "os pedidos de revisão" : ""].filter(Boolean).join(" e ");
      var aviso = d.exemplo || parteExemplo ? '<div class="rp-exemplo">' + ic("i-raio") + "<div><b>Dados de exemplo</b><span>" +
        (c.demo ? "Modo apresentação: nada aqui é real e nada é salvo." : d.exemplo ? "A raspadinha ainda está chegando ao motor. Dá para ver e testar tudo; nada é salvo." : "Ainda chegando ao motor: " + parteExemplo + ". Essa parte é exemplo e nada nela é salvo.") + "</span></div></div>" : "";
      var comoFunciona = '<section class="rp-como">' + [
        ["i-carro", "Chegou com o QR", "1 carimbo por pessoa na cartela de quem reservou"],
        ["i-raspa", "1ª visita", "Já libera a primeira raspadinha"],
        ["i-estrela", "A cada 5 carimbos", "Mais uma raspadinha, no mesmo lugar"],
        ["i-check", "Toda raspadinha tem prêmio", "Pago pelo Boraí, abatido da comissão do lugar"],
      ].map(function (x, i) { return '<div class="rp-passo"><span class="rp-passo-n">' + (i + 1) + "</span>" + ic(x[0]) + "<b>" + esc(x[1]) + "</b><small>" + esc(x[2]) + "</small></div>"; }).join("") + "</section>";

      var nums = c.faixa([
        ["i-carro", "Carimbos", c.milhar(n.carimbos), "um por pessoa em cada chegada com QR"],
        ["i-raspa", "Raspadinhas liberadas", c.milhar(n.liberadas), "na 1ª visita e a cada 5 carimbos"],
        ["i-estrela", "Raspadas", c.milhar(n.raspadas), n.liberadas ? Math.round((100 * (n.raspadas || 0)) / n.liberadas) + "% das liberadas" : "o viajante raspa no app"],
        ["i-check", "Prêmios usados", c.milhar(n.usadas), (n.vencidas ? c.milhar(n.vencidas) + " venceram sem uso" : "confirmados no lugar")],
        ["i-joia", "Abatido da comissão", c.reais(n.custoBRL), "prêmios pagos pelo Boraí", "ouro"],
      ]);

      var ts = d.temporadas || [];
      var ordem = { ligada: 0, pausada: 1, rascunho: 2, encerrada: 3 };
      ts = ts.slice().sort(function (a, b) { return ordem[a.situacao] - ordem[b.situacao] || String(a.inicio).localeCompare(String(b.inicio)); });
      var temporadas = '<section class="secao"><div class="rp-sec-topo"><h2>' + ic("i-livro") + "Temporadas e eventos <span class=\"tag mare\">" + ts.length + "</span></h2>" +
        (dono ? '<button type="button" class="bt" id="rp-nova">' + ic("i-mais") + "Nova temporada</button>" : "") + "</div>" +
        '<p class="calmo rp-sec-diz">Uma temporada sem fim é a base. Eventos com data passam por cima dela nos lugares e dias em que valem.</p>' +
        '<div class="rp-temporadas">' + (ts.length ? ts.map(cartaoTemporada).join("") : vazioTemporadas()) + "</div></section>";

      var nAbertas = abertas().length;
      var ABAS = [["temporadas", "Temporadas", ts.length], ["repasse", "Tabela de repasse", itensRep().length], ["pedidos", "Pedidos de revisão", nAbertas], ["conferir", "Para conferir", (d.paraConferir || []).length], ["numeros", "Números", null]];
      var barra = '<nav class="rp-abas" role="tablist" aria-label="Partes da raspadinha">' + ABAS.map(function (a) {
        return '<button type="button" role="tab" data-aba="' + a[0] + '" aria-selected="' + (aba === a[0]) + '" class="' + (aba === a[0] ? "on" : "") + ((a[0] === "pedidos" || a[0] === "conferir") && a[2] ? " espera" : "") + '">' + esc(a[1]) + (a[2] != null ? "<span>" + a[2] + "</span>" : "") + "</button>";
      }).join("") + "</nav>";
      var painel = function (k, html) { return '<div class="rp-painel" role="tabpanel" data-painel="' + k + '"' + (aba === k ? "" : " hidden") + ">" + html + "</div>"; };

      c.casca("raspadinha", '<div class="cabeca"><div><h1>Raspadinha Boraí</h1><p>A promoção do Boraí: um carimbo por pessoa em cada visita com QR e raspadinha com prêmio na 1ª visita e a cada 5 carimbos. Prêmios pagos pelo Boraí, abatidos da comissão.</p></div></div>' +
        aviso + (aba === "temporadas" ? chave + alertasHtml(ts) + nums : linhaDoTopo(n, trava, ligada, estadoTxt) + alertasHtml(ts)) + barra +
        painel("temporadas", comoFunciona + temporadas) + painel("repasse", repasseHtml()) + painel("pedidos", pedidosHtml()) + painel("conferir", conferirHtml()) + painel("numeros", numerosHtml()));
      ligar();
      if (y) window.scrollTo(0, y);
      pintado = true;
    }

    // nas outras abas o topo vira uma linha só: situação, contagens e a chave
    function linhaDoTopo(n, trava, ligada, estadoTxt) {
      var item = function (v, r) { return "<span><b>" + v + "</b>" + r + "</span>"; };
      return '<section class="cartao rp-topo-linha ' + (trava ? "pronta" : ligada ? "ligada" : "desligada") + '"><span class="rp-topo-ic">' + ic("i-raspa") + "</span>" +
        '<div class="rp-topo-txt"><small>A promoção do Boraí</small><b>' + esc(estadoTxt) + "</b></div>" +
        '<div class="rp-topo-nums">' + item(c.milhar(n.carimbos), "carimbos") + item(c.milhar(n.liberadas), "liberadas") + item(c.milhar(n.usadas), "usadas") + item(c.reais(n.custoBRL), "abatido") + "</div>" +
        '<button type="button" class="rp-interruptor mini' + (ligada ? " on" : "") + '" role="switch" aria-checked="' + (ligada ? "true" : "false") + '" aria-label="Raspadinha ' + (ligada ? "ligada" : "desligada") + '"' + (dono ? "" : " disabled") + '><span class="rp-bola"></span><em>' + (ligada ? "Ligada" : "Desligada") + "</em></button></section>";
    }

    function numerosHtml() {
      var lugares = (d.porLugar || []).slice().sort(function (a, b) { return (b.carimbos || 0) - (a.carimbos || 0); });
      var porTemp = d.porTemporada || [];
      var abatido = function (x) { return x.abatidoBRL != null ? x.abatidoBRL : x.custoBRL; };
      var tabela = function (titulo, linhas, comCidade) {
        return '<div class="cartao rp-tabela"><h3>' + esc(titulo) + "</h3>" +
          '<div class="rp-linha cab"><span>' + (comCidade ? "Lugar" : "Temporada") + "</span><span>Carimbos</span><span>Liberadas</span><span>Raspadas</span><span>Usadas</span><span>Abatido</span></div>" +
          linhas.map(function (x) {
            var t = TIPOS[x.tipo];
            return '<div class="rp-linha"><span class="rp-quem">' + (comCidade && t ? '<i style="--cor:' + t.cor + '">' + ic(t.ic) + "</i>" : "") + "<b>" + esc(x.nome) + "</b>" + (comCidade && x.cidade ? "<small>" + esc(x.cidade) + "</small>" : "") + "</span>" +
              '<span data-r="Carimbos">' + c.milhar(x.carimbos) + '</span><span data-r="Liberadas">' + c.milhar(x.liberadas) + '</span><span data-r="Raspadas">' + c.milhar(x.raspadas) + '</span><span data-r="Usadas">' + c.milhar(x.usadas) + '</span><span data-r="Abatido" class="rp-abatido">' + c.reais(abatido(x)) + "</span></div>";
          }).join("") + "</div>";
      };
      return '<section class="secao"><h2>' + ic("i-raio") + "Números da raspadinha</h2>" +
        '<p class="calmo rp-sec-diz">Só contagens: ninguém é identificado. “Abatido” é o que o Boraí pagou em prêmios, descontado da comissão de cada lugar.</p>' +
        (porTemp.length || lugares.length
          ? '<div class="rp-tabelas">' + (porTemp.length ? tabela("Por temporada", porTemp, false) : "") + (lugares.length ? tabela("Por lugar", lugares.slice(0, 20), true) : "") + "</div>"
          : '<div class="cartao rp-numeros-logo">' + ic("i-raspa") + "<div><b>Os números aparecem aqui desde o primeiro carimbo</b><span>Carimbos, raspadinhas, prêmios usados e o abatido da comissão, por temporada e por lugar.</span></div></div>") +
        "</section>";
    }

    // ── tabela de repasse: quanto o Boraí paga por item grátis (o custo, não o preço de venda) ──
    function itensRep() { return (rep && rep.itens) || []; }
    function valorDaTabela(nome) { var x = itensRep().filter(function (i) { return i.item === nome; })[0]; return x ? Number(x.valorBRL) : null; }
    function usosDoItem(nome) {
      return (d.temporadas || []).filter(function (t) {
        return t.situacao !== "encerrada" && Object.keys(t.premios || {}).some(function (k) { var p = t.premios[k]; return [p.primeira, p.aCada5].some(function (x) { return x && x.tipo === "item" && x.item === nome; }); });
      }).length;
    }
    function icTipo(tipo) { var T = TIPOS[tipo]; return T ? '<i style="--cor:' + T.cor + '">' + ic(T.ic) + "</i>" : ""; }
    function repasseHtml() {
      var its = itensRep().slice().sort(function (a, b) { return a.item.localeCompare(b.item, "pt-BR"); });
      var proprios = (rep && rep.porLugar) || [];
      var tabela = '<div class="cartao rp-rep"><div class="rp-sec-topo"><h3>' + ic("i-moeda") + "Tabela de repasse</h3>" + (dono ? '<button type="button" class="bt mini" data-rep-novo>' + ic("i-mais") + "Novo item</button>" : "") + "</div>" +
        '<p class="calmo pequeno">No prêmio de item grátis, o Boraí paga ao parceiro o custo do item, não o preço de venda, abatendo da comissão. O parceiro vê o valor antes.</p>' +
        (its.length ? '<ul class="rp-rep-lista">' + its.map(function (x) {
          var u = usosDoItem(x.item);
          return '<li><span class="rp-rep-item"><b>' + esc(x.item) + "</b><small>" + (u ? "em " + u + (u === 1 ? " temporada" : " temporadas") : "em nenhuma temporada ainda") + '</small></span><b class="rp-rep-valor">' + c.reais(x.valorBRL) + "</b>" +
            (dono ? '<button type="button" class="bt mini claro" data-rep-editar="' + esc(x.item) + '">Editar</button>' : "") + "</li>";
        }).join("") + "</ul>"
          : '<div class="rp-numeros-logo">' + ic("i-moeda") + "<div><b>Comece pelos itens mais pedidos</b><span>Ex.: caipirinha R$ 8, chopp R$ 10. Cada item grátis dos prêmios vem desta lista.</span></div></div>") +
        (dono ? "" : '<p class="rp-so-dono">' + ic("i-coroa") + "Só o dono muda a tabela. Você vê tudo.</p>") + "</div>";
      var linhasProprias = [];
      proprios.forEach(function (l) {
        (l.itens || []).forEach(function (x) {
          var g = valorDaTabela(x.item);
          linhasProprias.push('<li><a class="rp-quem" href="#lugar/' + encodeURIComponent(l.lugarId) + '">' + icTipo(l.tipo) + "<b>" + esc(l.nome) + "</b><small>" + esc([l.cidade, x.item].filter(Boolean).join(" · ")) + "</small></a>" +
            '<span class="rp-rep-de">' + (g != null ? "<s>tabela " + c.reais(g) + "</s>" : "fora da tabela") + (x.origem ? "<small>" + esc(x.origem) + (x.em ? " em " + esc(c.data(x.em)) : "") + "</small>" : "") + '</span><b class="rp-rep-valor proprio">' + c.reais(x.valorBRL) + "</b></li>");
        });
      });
      var prop = '<div class="cartao rp-rep"><h3>' + ic("i-lugar") + "Valores próprios por lugar</h3>" +
        '<p class="calmo pequeno">Quando o dono aprova ou ajusta um pedido de revisão, aquele lugar passa a ter o valor dele, nas entregas feitas depois. Também aparece na ficha do lugar.</p>' +
        (linhasProprias.length ? '<ul class="rp-rep-lista">' + linhasProprias.join("") + "</ul>"
          : '<div class="rp-numeros-logo">' + ic("i-check") + "<div><b>Todos os lugares usam a tabela geral</b><span>Os valores próprios aparecem aqui e na ficha de cada lugar.</span></div></div>") + "</div>";
      return '<div class="rp-rep-grade">' + tabela + prop + "</div>";
    }

    // ── para conferir: o motor só avisa (a visita vale); nunca quem é a pessoa ──
    function conferirHtml() {
      var lista = d.paraConferir || [];
      var linha = function (x) {
        var acima = x.tipo === "pessoas_acima_da_reserva" || x.tipo === "pessoas_acima_do_teto";
        var diz = x.tipo === "pessoas_acima_do_teto"
          ? "Grupo de " + c.milhar(x.confirmadas || x.reservadas) + " pessoas: " + c.milhar(x.carimbos || 50) + " carimbos, o máximo por visita"
          : acima ? "Confirmou " + c.milhar(x.confirmadas) + " pessoas numa reserva de " + c.milhar(x.reservadas)
          : c.milhar(x.chegadas) + " chegadas da mesma pessoa no mesmo dia";
        return '<li class="rp-conf ' + (acima ? "acima" : "muitas") + '"><span class="rp-conf-ic">' + ic(acima ? "i-gente" : "i-carro") + "</span>" +
          '<div class="rp-conf-txt"><b>' + esc(diz) + "</b><span>" + (x.lugarId ? '<a href="#lugar/' + encodeURIComponent(x.lugarId) + '">' + esc(x.lugarNome || "Parceiro") + "</a>" : esc(x.lugarNome || "Parceiro")) + " · " + esc(c.data(x.dia || x.em)) + "</span></div>" +
          '<div class="rp-conf-num"><b>' + c.milhar(x.raspadinhas || 0) + "</b><small>" + ((x.raspadinhas || 0) === 1 ? "raspadinha" : "raspadinhas") + "</small></div>" +
          '<div class="rp-conf-num"><b>' + c.reais(x.custoBRL || 0) + "</b><small>custo máximo</small></div></li>";
      };
      return '<section class="secao"><div class="rp-sec-topo"><h2>' + ic("i-lupa") + "Para conferir " + (lista.length ? '<span class="tag ouro">' + lista.length + "</span>" : "") + "</h2></div>" +
        '<p class="calmo rp-sec-diz">O motor marca o que foge do comum: 3 pessoas ou mais acima da reserva, grupo de mais de 50, ou 3 chegadas ou mais da mesma pessoa no mesmo lugar e dia. Só avisa: a visita vale. Ninguém é identificado.</p>' +
        (lista.length ? '<ul class="cartao rp-confs">' + lista.map(linha).join("") + "</ul>"
          : '<div class="cartao rp-numeros-logo">' + ic("i-check") + "<div><b>Nada fora do comum</b><span>Visitas com muito mais gente que a reserva, grupos de mais de 50 pessoas ou muitas chegadas no mesmo dia aparecem aqui.</span></div></div>") + "</section>";
    }

    // ── pedidos de revisão do repasse, feitos pelo parceiro no app ──
    var DECISAO = { aprovada: ["Aprovado", "certo"], ajustada: ["Ajustado", "mare"], mantida: ["Mantido", "calmo"] };
    function pedidosHtml() {
      var todas = (rev && rev.revisoes) || [];
      var ab = abertas().slice().sort(function (a, b) { return String(a.criadaEm).localeCompare(String(b.criadaEm)); });
      var feitas = todas.filter(function (x) { return x.situacao !== "aberta"; }).sort(function (a, b) { return String(b.decididaEm || "").localeCompare(String(a.decididaEm || "")); }).slice(0, 12);
      var cartao = function (x) {
        var l = x.lugar || {};
        var dif = Number(x.valorSugeridoBRL || 0) - Number(x.valorAtualBRL || 0);
        var b = function (dec, txt, cls) { return '<button type="button" class="bt mini ' + cls + '" data-rev="' + dec + '" data-id="' + esc(x.id) + '">' + txt + "</button>"; };
        return '<article class="cartao rp-pedido"><header><a class="rp-quem" href="#lugar/' + encodeURIComponent(x.lugarId) + '">' + icTipo(l.tipo) + "<b>" + esc(l.nome || "Parceiro") + "</b><small>" + esc(l.cidade || "") + "</small></a>" +
          '<span class="tag selo">' + esc(x.item) + "</span></header>" +
          '<div class="rp-pedido-nums' + (x.entregues != null ? "" : " tres") + '"><span><small>Pagamos hoje</small><b>' + c.reais(x.valorAtualBRL) + '</b></span><span class="rp-seta" aria-hidden="true">→</span>' +
          "<span><small>Ele sugere</small><b>" + c.reais(x.valorSugeridoBRL) + "</b><em>" + (dif > 0 ? "+ " : dif < 0 ? "− " : "") + c.reais(Math.abs(dif)) + "</em></span>" +
          (x.entregues != null ? "<span><small>Prêmios entregues</small><b>" + c.milhar(x.entregues) + "</b><em>deste item</em></span>" : "") + "</div>" +
          '<blockquote class="rp-pedido-motivo">“' + esc(x.motivo || "") + "”</blockquote>" +
          '<p class="calmo pequeno">Pedido em ' + esc(c.data(x.criadaEm)) + ". A decisão vale para as entregas feitas depois dela.</p>" +
          (dono ? '<footer class="rp-t-bts">' + b("aprovar", "Aprovar " + esc(c.reais(x.valorSugeridoBRL)), "ouro") + b("ajustar", "Ajustar valor", "claro") + b("manter", "Manter " + esc(c.reais(x.valorAtualBRL)), "claro") + "</footer>"
            : '<p class="rp-so-dono">' + ic("i-coroa") + "Só o dono decide. Você vê tudo.</p>") + "</article>";
      };
      var feita = function (x) {
        var s = DECISAO[x.situacao] || ["Respondido", "calmo"], l = x.lugar || {};
        return '<li><a class="rp-quem" href="#lugar/' + encodeURIComponent(x.lugarId) + '">' + icTipo(l.tipo) + "<b>" + esc(l.nome || "Parceiro") + "</b><small>" + esc(x.item + (x.decididaEm ? " · " + c.data(x.decididaEm) : "")) + "</small></a>" +
          '<span class="tag ' + s[1] + '">' + s[0] + " " + esc(c.reais(x.valorFinalBRL != null ? x.valorFinalBRL : x.valorAtualBRL)) + "</span>" +
          (x.resposta ? '<p class="rp-resposta">“' + esc(x.resposta) + "”</p>" : "") + "</li>";
      };
      return '<section class="secao"><div class="rp-sec-topo"><h2>' + ic("i-balao") + "Pedidos de revisão " + (ab.length ? '<span class="tag ouro">' + ab.length + " esperando</span>" : "") + "</h2></div>" +
        '<p class="calmo rp-sec-diz">O parceiro que achar o repasse baixo pede pelo app: item, valor sugerido e motivo. A resposta chega a ele no app.</p>' +
        (ab.length ? '<div class="rp-pedidos">' + ab.map(cartao).join("") + "</div>"
          : '<div class="cartao rp-numeros-logo">' + ic("i-check") + "<div><b>Nenhum pedido esperando</b><span>Quando um parceiro pedir para rever o valor de um item, o pedido aparece aqui e no menu.</span></div></div>") +
        (feitas.length ? '<div class="cartao rp-respondidos"><h3>Respondidos</h3><ul>' + feitas.map(feita).join("") + "</ul></div>" : "") + "</section>";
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
      var nums = nt ? '<div class="rp-t-nums"><span><b>' + c.milhar(nt.carimbos) + "</b>carimbos</span><span><b>" + c.milhar(nt.liberadas) + "</b>liberadas</span><span><b>" + c.milhar(nt.usadas) + "</b>usadas</span><span><b>" + c.reais(nt.custoBRL) + "</b>abatido</span></div>" : "";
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
      return "<em>" + (v ? (p.tipo === "percentual" ? "abate até " : "abate ") + c.reais(v) : "sem custo") + "</em>";
    }
    // limite da temporada: usado + reservado para raspadinhas ainda valendo; sem saldo, a temporada pausa
    function usoDe(t) { var lim = Number(t.limiteBRL) || 0; return lim ? (Number(t.gastoBRL || 0) + Number(t.reservadoBRL || 0)) / lim : 0; }
    function disponivelDe(t) { return Math.max(0, Number(t.limiteBRL || 0) - Number(t.gastoBRL || 0) - Number(t.reservadoBRL || 0)); }
    function pausouNoLimite(t) { return t.situacao === "pausada" && (t.pausadaPorLimite === true || t.motivoPausa === "limite"); }
    function quaseNoLimite(t) { return t.situacao === "ligada" && t.limiteBRL != null && usoDe(t) >= 0.8; }
    function botaoLimite(t, mini) { return '<button type="button" class="bt ' + (mini ? "mini " : "") + 'ouro" data-acao="limite" data-t="' + esc(t.id) + '">' + ic("i-mais") + "Aumentar limite</button>"; }
    function pausouSemRepasse(t) { return t.situacao === "pausada" && t.motivoPausa === "repasse_faltando"; }
    function alertasHtml(ts) {
      var lista = ts.filter(function (t) { return pausouNoLimite(t) || quaseNoLimite(t) || pausouSemRepasse(t); });
      if (!lista.length) return "";
      return '<section class="rp-alertas">' + lista.map(function (t) {
        if (pausouSemRepasse(t)) return '<div class="rp-alerta parou">' + ic("i-alerta") + "<div><b>" + esc(t.nome) + ": pausou por item grátis sem valor na tabela</b><span>Ponha o item na Tabela de repasse e retome a temporada.</span></div>" +
          '<button type="button" class="bt ouro" data-aba-ir="repasse">Abrir a tabela</button></div>';
        var p = pausouNoLimite(t);
        return '<div class="rp-alerta ' + (p ? "parou" : "quase") + '">' + ic(p ? "i-alerta" : "i-raio") + "<div><b>" + esc(t.nome) + (p ? ": pausou ao chegar no limite" : ": passou de 80% do limite") + "</b><span>" +
          (p ? (esperandoDe(t) ? esperandoTxt(c, esperandoDe(t)) + ": quem completou os carimbos recebe quando houver limite. " : "Ninguém ganha raspadinha nova por ela. ") + "As já ganhas valem até vencer." : Math.round(usoDe(t) * 100) + "% de " + c.reais(t.limiteBRL) + " usado ou reservado · disponível " + c.reais(disponivelDe(t))) + "</span></div>" +
          (dono ? botaoLimite(t) : '<em class="rp-so-dono-mini">Só o dono aumenta</em>') + "</div>";
      }).join("") + "</section>";
    }
    function limiteHtml(t) {
      if (t.limiteBRL == null || t.limiteBRL === "") return '<div class="rp-limite falta">' + ic("i-raio") + "<span><b>Falta o limite de gasto</b> · ele é preciso para ligar a temporada</span></div>";
      var gasto = Number(t.gastoBRL || 0), res = Number(t.reservadoBRL || 0), lim = Number(t.limiteBRL) || 1;
      var pg = Math.min(100, (100 * gasto) / lim), pr = Math.min(100 - pg, (100 * res) / lim);
      var disp = disponivelDe(t), parou = pausouNoLimite(t), quase = quaseNoLimite(t);
      return '<div class="rp-limite' + (parou ? " parou" : quase ? " quase" : "") + '"><div class="rp-limite-topo"><b>Limite de gasto ' + c.reais(lim) + "</b><span>" + Math.round(usoDe(t) * 100) + "% em uso</span></div>" +
        '<div class="rp-barra" role="img" aria-label="' + esc("Usado " + c.reais(gasto) + ", reservado " + c.reais(res) + ", disponível " + c.reais(disp)) + '"><i class="usado" style="width:' + pg.toFixed(1) + '%"></i><i class="reservado" style="width:' + pr.toFixed(1) + '%"></i></div>' +
        '<div class="rp-limite-leg"><span><i class="usado"></i>Usado ' + c.reais(gasto) + '</span><span><i class="reservado"></i>Reservado para raspadinhas ainda valendo ' + c.reais(res) + '</span><span><i class="livre"></i>Disponível ' + c.reais(disp) + "</span></div>" +
        (parou || quase ? '<div class="rp-limite-aviso"><span>' + ic(parou ? "i-alerta" : "i-raio") + (parou ? "Pausou ao chegar no limite." + (esperandoDe(t) ? " " + esperandoTxt(c, esperandoDe(t)) + "." : "") : "Passou de 80% do limite.") + "</span>" + (dono ? botaoLimite(t, true) : "") + "</div>" : "") + "</div>";
    }

    function aumentarLimite(t) {
      var atual = Number(t.limiteBRL) || 0, ocupado = Number(t.gastoBRL || 0) + Number(t.reservadoBRL || 0);
      var esp = esperandoDe(t), paraTodas = ocupado + (esp ? esp.custo : 0);
      var sug = Math.max(Math.ceil((Math.max(atual, ocupado) * 1.5) / 500) * 500, Math.ceil(paraTodas));
      var parou = pausouNoLimite(t);
      var falta = esp ? Math.max(0, paraTodas - atual) : 0;
      c.pedir({
        titulo: "Aumentar o limite de “" + t.nome + "”",
        texto: "Hoje: " + c.reais(atual) + ". Usado e reservado para raspadinhas ainda valendo: " + c.reais(ocupado) + ".",
        html: (esp ? '<div class="rp-esperando">' + ic("i-raspa") + "<span><b>" + esc(esperandoTxt(c, esp)) + "</b>Para liberar todas, o limite precisa chegar a " + c.reais(paraTodas) + ": faltam " + c.reais(falta) + ".</span></div>" : "") + '<label class="campo"><span>Novo limite (R$)</span><input name="limite" type="number" min="0" step="any" required value="' + sug + '"></label>' +
          (parou ? '<label class="rp-ed-marca"><input type="checkbox" name="retomar" checked> Retomar a temporada agora</label>' : "") +
          '<label class="campo"><span>Por que? (fica no histórico)</span><textarea name="motivo" rows="2" maxlength="300" required></textarea></label>',
        botao: "Aumentar limite", ouro: true,
      }, function (f) {
        var novo = Number(f.querySelector("[name=limite]").value), motivo = f.querySelector("[name=motivo]").value.trim(), r = f.querySelector("[name=retomar]");
        if (!(novo > atual)) throw new Error("O novo limite precisa passar de " + c.reais(atual) + ".");
        if (!motivo) throw new Error("Escreva o motivo: ele fica no histórico.");
        var retomar = !!(r && r.checked);
        var caminho = "/admin/borai/raspadinha/temporadas/" + encodeURIComponent(t.id);
        if (d.exemplo) return salvar("PUT", caminho, {}, function () { t.limiteBRL = novo; if (retomar) { t.situacao = "ligada"; t.pausadaPorLimite = false; } });
        return c.api("PUT", caminho, { limiteBRL: novo, motivo: motivo })
          .then(function () { if (retomar) return c.api("POST", caminho + "/situacao", { situacao: "ligada" }); })
          .then(pegarTudo).then(pintar).then(function () { c.avisar("Limite aumentado para " + c.reais(novo) + (retomar ? ". Temporada retomada." : ".")); });
      });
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
          if (a === "limite") return aumentarLimite(t);
          if (a === "ligar" && pausouNoLimite(t) && disponivelDe(t) <= 0) { c.avisar("Ela parou no limite: aumente o limite antes de retomar.", true); return; }
          if (a === "editar") return editor(t);
          if (a === "copiar") return editor(Object.assign(JSON.parse(JSON.stringify(t)), { id: null, nome: t.nome + " (cópia)", situacao: "rascunho" }));
          var nova = a === "ligar" ? "ligada" : a === "pausar" ? "pausada" : "encerrada";
          if (nova === "ligada" && (t.limiteBRL == null || t.limiteBRL === "")) { c.avisar("Antes de ligar, ponha o limite de gasto da temporada (Editar).", true); return; }
          var textos = {
            ligada: ["Ligar “" + t.nome + "”?", (travaFechada() ? "Ela fica marcada como ligada e começa a valer no lançamento, " : "Ela passa a valer ") + "nos lugares e dias escolhidos."],
            pausada: ["Pausar “" + t.nome + "”?", "Para de dar carimbo e raspadinha por ela. O que já foi ganho continua valendo."],
            encerrada: ["Encerrar “" + t.nome + "”?", (esperandoDe(t) ? esperandoTxt(c, esperandoDe(t)).replace(/^./, function (x) { return x.toUpperCase(); }) + " por falta de limite. Ao encerrar, elas não são mais entregues. Para liberar antes, aumente o limite. " : "") + "Encerrada não volta: para recomeçar, copie. O que já foi ganho continua valendo até vencer."],
          }[nova];
          c.pedir({ titulo: textos[0], texto: textos[1], html: " ", botao: a === "ligar" ? (t.situacao === "pausada" ? "Retomar" : "Ligar") : a === "pausar" ? "Pausar" : "Encerrar", ouro: a === "ligar", perigo: a === "encerrar", extra: nova === "encerrada" && esperandoDe(t) && dono ? { botao: "Aumentar limite", fazer: function () { aumentarLimite(t); } } : null }, function () {
            return salvar("POST", "/admin/borai/raspadinha/temporadas/" + encodeURIComponent(t.id) + "/situacao", { situacao: nova }, function () { t.situacao = nova; });
          });
        };
      });
      app.querySelectorAll("[data-aba-ir]").forEach(function (b) { b.onclick = function () { var t = app.querySelector('[data-aba="' + b.dataset.abaIr + '"]'); if (t) t.click(); }; });
      // abas
      app.querySelectorAll("[data-aba]").forEach(function (b) {
        b.onclick = function () {
          if (aba === b.dataset.aba) return;
          aba = b.dataset.aba;
          pintar();
          // depois de recolher o topo, a barra de abas fica à vista
          var nova = document.querySelector('[data-aba="' + aba + '"]');
          if (nova) { var y = nova.closest(".rp-abas").getBoundingClientRect().top + window.scrollY - 16; if (window.scrollY > y || aba !== "temporadas") window.scrollTo(0, Math.max(0, Math.min(window.scrollY, y))); nova.focus({ preventScroll: true }); }
        };
      });
      if (!dono) return;
      // tabela de repasse
      var editarItem = function (atual) {
        c.pedir({
          titulo: atual ? "Editar “" + atual.item + "”" : "Novo item na tabela de repasse",
          texto: "Quanto o Boraí paga ao parceiro por este item grátis: o custo, não o preço de venda.",
          html: '<label class="campo"><span>Item</span><input name="item" maxlength="50" required placeholder="Ex.: Caipirinha" value="' + esc(atual ? atual.item : "") + '"></label>' +
            '<label class="campo"><span>Quanto pagamos (R$)</span><input name="valor" type="number" min="0" step="0.5" required placeholder="Ex.: 8" value="' + (atual ? esc(atual.valorBRL) : "") + '"></label>' +
            '<p class="calmo pequeno">Vale para as entregas feitas depois. Lugares com valor próprio continuam com o deles.</p>',
          botao: "Salvar", ouro: true,
        }, function (f) {
          var nome = f.querySelector("[name=item]").value.trim(), v = Number(f.querySelector("[name=valor]").value);
          if (!nome) throw new Error("Escreva o nome do item.");
          if (!(v >= 0)) throw new Error("Escreva quanto pagamos.");
          var lista = itensRep().map(function (x) { return { item: x.item, valorBRL: Number(x.valorBRL) }; });
          var igual = lista.filter(function (x) { return x.item.toLowerCase() === nome.toLowerCase() && (!atual || x.item !== atual.item); })[0];
          if (igual) throw new Error("“" + igual.item + "” já está na tabela.");
          var mudou = [{ item: nome, valorBRL: v }];
          if (atual && atual.item !== nome) mudou.push({ item: atual.item, valorBRL: null });
          if (atual) lista.forEach(function (x) { if (x.item === atual.item) { x.item = nome; x.valorBRL = v; } });
          else lista.push({ item: nome, valorBRL: v });
          return salvar("PUT", "/admin/borai/raspadinha/repasses", { itens: mudou }, function () { rep.itens = lista; }, rep)
            .then(function () { if (!rep.exemplo) c.avisar(atual ? "Item atualizado na tabela." : "Item posto na tabela."); });
        });
      };
      var rn = app.querySelector("[data-rep-novo]");
      if (rn) rn.onclick = function () { editarItem(null); };
      app.querySelectorAll("[data-rep-editar]").forEach(function (b) { b.onclick = function () { editarItem(itensRep().filter(function (x) { return x.item === b.dataset.repEditar; })[0]); }; });
      // pedidos de revisão: aprovar, ajustar ou manter, sempre com resposta ao parceiro
      app.querySelectorAll("[data-rev]").forEach(function (b) {
        b.onclick = function () {
          var x = abertas().filter(function (y) { return y.id === b.dataset.id; })[0];
          if (!x) return;
          var dec = b.dataset.rev, lugar = (x.lugar && x.lugar.nome) || "o parceiro";
          var atual = Number(x.valorAtualBRL || 0), sug = Number(x.valorSugeridoBRL || 0);
          var resp = {
            aprovar: "Oi! Analisamos o seu pedido e aprovamos: a partir de agora pagamos " + c.reais(sug) + " por " + x.item + ". Obrigado por avisar!",
            ajustar: "Oi! Analisamos o seu pedido e ajustamos o repasse de " + x.item + ". Obrigado por avisar!",
            manter: "Oi! Analisamos o seu pedido e, por enquanto, mantemos " + c.reais(atual) + " por " + x.item + ". Obrigado por avisar!",
          }[dec];
          c.pedir({
            titulo: { aprovar: "Aprovar " + c.reais(sug) + "?", ajustar: "Ajustar o valor de " + x.item, manter: "Manter " + c.reais(atual) + "?" }[dec],
            texto: lugar + " · " + x.item + ". Vale para este lugar, nas entregas feitas depois. Fica no histórico.",
            html: (dec === "ajustar" ? '<label class="campo"><span>Novo valor (R$)</span><input name="valor" type="number" min="0" step="0.5" required value="' + Math.round((atual + sug) / 2) + '"></label>' : "") +
              '<label class="campo"><span>Resposta ao parceiro (chega no app dele)</span><textarea name="resposta" rows="3" maxlength="500" required>' + esc(resp) + "</textarea></label>",
            botao: { aprovar: "Aprovar", ajustar: "Ajustar", manter: "Manter" }[dec], ouro: dec !== "manter",
          }, function (f) {
            var valor = dec === "aprovar" ? sug : dec === "manter" ? atual : Number(f.querySelector("[name=valor]").value);
            var resposta = f.querySelector("[name=resposta]").value.trim();
            if (!(valor >= 0)) throw new Error("Escreva o novo valor.");
            if (!resposta) throw new Error("Escreva a resposta ao parceiro.");
            return salvar("POST", "/admin/borai/raspadinha/repasses/revisoes/" + encodeURIComponent(x.id), { decisao: dec, valorBRL: valor, resposta: resposta }, function () {
              x.situacao = { aprovar: "aprovada", ajustar: "ajustada", manter: "mantida" }[dec];
              x.valorFinalBRL = valor; x.resposta = resposta; x.decididaEm = new Date().toISOString();
              if (dec !== "manter") {
                rep.porLugar = rep.porLugar || [];
                var l = rep.porLugar.filter(function (y) { return y.lugarId === x.lugarId; })[0];
                if (!l) { l = { lugarId: x.lugarId, nome: lugar, cidade: x.lugar && x.lugar.cidade, tipo: x.lugar && x.lugar.tipo, itens: [] }; rep.porLugar.push(l); }
                l.itens = l.itens.filter(function (y) { return y.item !== x.item; }).concat([{ item: x.item, valorBRL: valor, origem: dec === "aprovar" ? "revisão aprovada" : "revisão ajustada", em: x.decididaEm }]);
              }
            }, rev).then(function () { if (!rev.exemplo) c.avisar("Resposta enviada ao parceiro."); });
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
      function seletorDeItem(p) {
        var lista = itensRep().slice();
        if (p.item && !lista.some(function (x) { return x.item === p.item; })) lista.push({ item: p.item, valorBRL: p.custoBRL, fora: true });
        return '<label class="campo"><span>Item da tabela de repasse</span><select name="item">' + (p.item ? "" : '<option value="">Escolha o item</option>') +
          lista.map(function (o) { return '<option value="' + esc(o.item) + '" data-v="' + esc(o.valorBRL) + '"' + (o.item === p.item ? " selected" : "") + ">" + esc(o.item) + (o.fora ? " (fora da tabela)" : "") + "</option>"; }).join("") + "</select></label>";
      }
      function editorPremio(k, etapa, p) {
        p = p || { tipo: "percentual", valor: 10, item: "", custoBRL: 0 };
        var nm = k + "-" + etapa;
        return '<div class="rp-ed-premio" data-k="' + k + '" data-etapa="' + etapa + '"><small>' + (etapa === "primeira" ? "1ª visita" : "A cada 5 carimbos") + "</small>" +
          '<div class="rp-ed-seg" role="radiogroup">' + [["percentual", "% na conta"], ["valor", "R$ de desconto"], ["item", "Item grátis"]].map(function (o) { return '<label' + (p.tipo === o[0] ? ' class="on"' : "") + '><input type="radio" name="' + nm + '" value="' + o[0] + '"' + (p.tipo === o[0] ? " checked" : "") + ">" + o[1] + "</label>"; }).join("") + "</div>" +
          '<div class="rp-ed-duas">' +
          (p.tipo === "item" ? seletorDeItem(p) : '<label class="campo"><span>' + (p.tipo === "percentual" ? "Desconto (%)" : "Desconto (R$)") + '</span><input name="valor" type="number" min="1" max="' + (p.tipo === "percentual" ? 100 : 5000) + '" step="1" value="' + esc(p.valor == null ? "" : p.valor) + '"></label>') +
          (p.tipo === "percentual" ? '<label class="campo"><span>Até quanto (R$)</span><input name="teto" type="number" min="1" step="1" placeholder="Ex.: 30" value="' + esc(p.tetoBRL == null ? "" : p.tetoBRL) + '"></label>'
            : p.tipo === "item" ? '<label class="campo"><span>Quanto pagamos (custo, R$)</span><input name="custo" type="number" min="0" step="1" value="' + esc(p.custoBRL == null ? "" : p.custoBRL) + '"></label>'
            : '<div class="campo rp-ed-custo"><span>Custo máximo</span><b>' + rs(p.valor) + "</b></div>") + "</div>" +
          '<p class="rp-ed-diz">O viajante vê: <b>' + esc(textoDoPremio(p)) + "</b></p>" + (p.tipo === "item" ? '<p class="rp-ed-diz rp-ed-rep">Valor da tabela de repasse; lugar com valor próprio usa o dele. Item novo: ponha antes na tabela.</p>' : "") + "</div>";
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
        var exemploLugar = { restaurante: "Quiosque Pé na Areia", loja: "Ateliê de Cerâmica", passeio: "Passeio de Escuna", servico: "Spa Águas Claras", hospedagem: "Pousada Praia do Itaguá" }[k];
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
            if (!erro && p.tipo === "item" && !p.item) erro = TIPOS[k].curto + ": escolha o item grátis da tabela de repasse.";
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
            r.onchange = function () { guarda(); var b = r.closest(".rp-ed-premio"), p = t.premios[b.dataset.k][b.dataset.etapa]; p.tipo = r.value; if (p.tipo !== "item" && !(p.valor > 0)) p.valor = p.tipo === "percentual" ? 10 : 20; if (p.tipo === "percentual" && !p.tetoBRL) p.tetoBRL = 30; if (p.tipo === "item" && !p.item && itensRep()[0]) { p.item = itensRep()[0].item; p.custoBRL = Number(itensRep()[0].valorBRL); } b.outerHTML = editorPremio(b.dataset.k, b.dataset.etapa, p); ligarPasso(); };
          });
          f.querySelectorAll(".rp-ed-premio [name=valor], .rp-ed-premio [name=item], .rp-ed-premio [name=teto]").forEach(function (i) {
            i.oninput = function () { var b = i.closest(".rp-ed-premio"), p = t.premios[b.dataset.k][b.dataset.etapa]; if (i.name === "valor") p.valor = Number(i.value); else if (i.name === "teto") p.tetoBRL = Number(i.value) || null; else p.item = i.value.trim(); b.querySelector(".rp-ed-diz b").textContent = textoDoPremio(p); var cm = b.querySelector(".rp-ed-custo b"); if (cm) cm.textContent = rs(p.valor); };
          });
          f.querySelectorAll(".rp-ed-premio select[name=item]").forEach(function (sel) {
            sel.onchange = function () {
              var b = sel.closest(".rp-ed-premio"), p = t.premios[b.dataset.k][b.dataset.etapa], o = sel.selectedOptions[0];
              p.item = sel.value;
              var v = o && o.dataset.v != null && o.dataset.v !== "" ? Number(o.dataset.v) : NaN;
              if (!isNaN(v)) { p.custoBRL = v; var cu = b.querySelector("[name=custo]"); if (cu) cu.value = v; }
              b.querySelector(".rp-ed-diz b").textContent = textoDoPremio(p);
            };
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
  // ficha do lugar: quanto o Boraí paga a este lugar por item grátis (valor próprio ou o da tabela) e pedido aberto
  window.BoraiRaspadinha.repasseDoLugar = function (c, lugar, caixa) {
    c = comTraco(c);
    if (!caixa) return;
    var esc = c.esc, ic = c.ic;
    var falta = function (e) { return /404|not found|não encontr/i.test(e.message || ""); };
    var um = function (caminho, ex) { return c.demo ? Promise.resolve(ex()) : c.api("GET", caminho).catch(function (e) { if (falta(e)) return ex(); throw e; }); };
    Promise.all([um("/admin/borai/raspadinha/repasses", exemploRepasses), um("/admin/borai/raspadinha/repasses/revisoes", exemploRevisoes)]).then(function (r) {
      var rep = normRep(r[0]), rev = normRev(r[1]);
      var meu = ((rep.porLugar || []).filter(function (x) { return x.lugarId === lugar.id; })[0] || {}).itens || [];
      // no exemplo, a ficha mostra um valor próprio de exemplo, para ver como fica
      if (rep.exemplo && !meu.length) meu = [{ item: "Caipirinha", valorBRL: 9, origem: "revisão ajustada (exemplo)" }];
      var pedidos = (rev.revisoes || []).filter(function (x) { return x.lugarId === lugar.id && x.situacao === "aberta"; });
      var nomes = (rep.itens || []).map(function (x) { return x.item; });
      var linhas = (rep.itens || []).map(function (x) {
        var p = meu.filter(function (y) { return y.item === x.item; })[0];
        return '<li><span class="rp-rep-item"><b>' + esc(x.item) + "</b><small>" + (p ? "tabela " + esc(c.reais(x.valorBRL)) + (p.origem ? " · " + esc(p.origem) : "") : "tabela geral") + "</small></span>" +
          (p ? '<span class="tag mare">valor próprio</span>' : "") + '<b class="rp-rep-valor' + (p ? " proprio" : "") + '">' + esc(c.reais(p ? p.valorBRL : x.valorBRL)) + "</b></li>";
      }).concat(meu.filter(function (y) { return nomes.indexOf(y.item) < 0; }).map(function (p) {
        return '<li><span class="rp-rep-item"><b>' + esc(p.item) + "</b><small>só deste lugar" + (p.origem ? " · " + esc(p.origem) : "") + '</small></span><span class="tag mare">valor próprio</span><b class="rp-rep-valor proprio">' + esc(c.reais(p.valorBRL)) + "</b></li>";
      }));
      caixa.innerHTML = '<div class="cartao rp-ficha"><div class="rp-sec-topo"><h2>' + ic("i-raspa") + 'Raspadinha: repasse deste lugar</h2><a class="bt mini claro" href="#raspadinha">Abrir a Raspadinha</a></div>' +
        '<p class="calmo pequeno">Prêmios pagos pelo Boraí, abatidos da comissão. No item grátis, pagamos o custo, não o preço de venda.' + (rep.exemplo ? " <b>Valores de exemplo: a tabela ainda está chegando ao motor.</b>" : "") + "</p>" +
        (linhas.length ? '<ul class="rp-rep-lista">' + linhas.join("") + "</ul>" : '<p class="pequeno">A tabela de repasse ainda não tem itens.</p>') +
        (meu.length ? "" : '<p class="pequeno calmo">Sem valor próprio: usa a tabela geral em todos os itens.</p>') +
        pedidos.map(function (x) { return '<div class="rp-ficha-pedido">' + ic("i-balao") + "<span><b>Pedido de revisão esperando</b>" + esc(x.item) + ": pagamos " + esc(c.reais(x.valorAtualBRL)) + ", sugere " + esc(c.reais(x.valorSugeridoBRL)) + '.</span><a class="bt mini" href="#raspadinha">Ver pedido</a></div>'; }).join("") + "</div>";
    }).catch(function () { caixa.innerHTML = ""; });
  };
})();
