/* Painel do time Boraí (appborai.com/time).
 * Lê e escreve só no motor BotAí, em /admin/borai/*. O endereço do motor vem de /motor.json (o mesmo do app);
 * no PC dá para apontar para uma cópia de teste com ?motor=http://localhost:PORTA (só vale em localhost).
 * O passe fica só nesta aba (sessionStorage) e vale 12 horas. */
(function () {
  "use strict";

  var app = document.getElementById("app");
  var CHAVE = "borai-time-passe";
  var estado = { motor: null, passe: sessionStorage.getItem(CHAVE), eu: null, resumo: null, filtro: { tipo: "", cidade: "", situacao: "", q: "", ordem: "atencao" }, pagina: 1 };

  var TIPOS = [
    ["", "Todos"], ["bar", "Bares"], ["pub", "Pubs"], ["restaurante", "Restaurantes"], ["hotel", "Hotéis"], ["pousada", "Pousadas"],
    ["casa", "Casas"], ["servico", "Serviços"], ["passeio", "Passeios"], ["transporte", "Transporte"], ["loja", "Lojas"],
  ];
  var NOME_TIPO = { bar: "Bar", pub: "Pub", restaurante: "Restaurante", hotel: "Hotel", pousada: "Pousada", casa: "Casa", servico: "Serviço", passeio: "Passeio", transporte: "Transporte", loja: "Loja", outro: "Outro" };
  var FALTA = {
    nome: "Nome", fotos: "3 fotos", descricao: "Descrição", atendimento: "Como atende", areaAtende: "Área atendida", endereco: "Endereço",
    pontoNoMapa: "Ponto no mapa", preco: "Preço", checkinCheckout: "Check-in e check-out", quartos: "Quartos", duracao: "Duração", horario: "Horário",
  };
  var SELO = {
    respondeRapido: { nome: "Responde rápido", ic: "i-raio", desc: "Automático: responde os pedidos em até 15 minutos (mediana dos últimos 30 dias, com 5 respondidos e 80% de resposta)." },
    achadinho: { nome: "Achadinho do Boraí", ic: "i-joia", desc: "Coisa legal e divertida que só se acha no Boraí. Dado à mão pelo time." },
    indicacao: { nome: "Indicação do time Boraí", ic: "i-selo", desc: "A escolha do time, depois da visita da curadoria. Vale 12 meses." },
  };
  var PAPEL = { dono: "Fundador e CEO", time: "Time Boraí", curador: "Curadoria" };
  // fotos de exemplo (só nos lugares FAKE): as mesmas do app, 4 por tipo, em /assets/painel/lugares
  var FOTO_GRUPO = {
    caicara: "caicara", bistro: "bistro", caipira: "caipira", pizzaria: "pizzaria", cafe: "cafe", barDrinques: "barDrinques", cervejaria: "cervejaria",
    barPraia: "barPraia", vinhos: "vinhos", surf: "surf", ioga: "ioga", escalada: "escalada", sup: "sup", culinaria: "culinaria", barco: "barco",
    cachoeira: "cachoeira", trilha: "trilha", rafting: "rafting", spa: "spa", massagem: "massagem", termas: "termas", barbearia: "barbearia",
    ceramica: "ceramica", museu: "museu", centroHistorico: "centroHistorico", pousada: "pousada", hotel: "hotel", casa: "casa",
    balada: "barDrinques", barDj: "barDrinques", barJazz: "barDrinques", rooftop: "barDrinques", pub: "cervejaria", hamburgueria: "cervejaria",
    restauranteNegocios: "bistro", japones: "bistro", italiano: "pizzaria", churrascaria: "caipira", padaria: "cafe",
    passeio: "barco", feira: "centroHistorico", parque: "trilha", hotelFazenda: "hotel",
  };
  var FOTO_TIPO = { bar: "barDrinques", pub: "cervejaria", restaurante: "bistro", hotel: "hotel", pousada: "pousada", casa: "casa", servico: "spa", passeio: "barco", loja: "ceramica" };
  function fotoDe(l) {
    if (l.foto) return l.foto;
    if (!l.fake) return null;
    var g = FOTO_GRUPO[l.subtipo] || FOTO_TIPO[l.tipo];
    if (!g) return null;
    var h = 2166136261;
    for (var i = 0; i < l.id.length; i++) { h ^= l.id.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return "/assets/painel/lugares/" + g + "-" + (((h >>> 8) % 4) + 1) + ".webp";
  }
  var ICONE_TIPO = { transporte: "i-carro", servico: "i-gente", outro: "i-lugar" };
  function semFoto(l) { return '<span class="sem-foto">' + ic(ICONE_TIPO[l.tipo] || "i-lugar") + "<small>" + (l.fake ? "Sem foto de exemplo" : "Ainda sem foto") + "</small></span>"; }
  function reais(n) { return "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var ACAO = {
    chegadas_recado_qr: "mandou recado sobre o QR para", chegadas_lembrete_viajantes: "mandou lembrete aos viajantes de", chegadas_cliente_oculto: "anotou cliente oculto em", chegadas_fechar: "fechou o caso de chegadas de",
    selo_dado: "deu o selo", selo_tirado: "tirou o selo", convite_aberto: "abriu o convite da Indicação para", convite_agendado: "agendou a visita em",
    convite_visitado: "registrou a visita em", convite_recusado: "recusou a Indicação de", convite_cancelado: "cancelou o convite de",
    selecoes_entrou: "colocou nas Seleções", selecoes_saiu: "tirou das Seleções", time_entrou: "colocou no time", time_saiu: "tirou do time", time_papel: "mudou o papel de",
    time_dados: "atualizou os dados de", recado: "mandou um recado para", aviso_geral: "mandou um recado geral para",
    conversa_aberta: "abriu a conversa de", conversas_busca: "buscou nas conversas", conversas_excluidas: "excluiu, a pedido da pessoa, as conversas de",
  };

  // ── utilidades ─────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function ic(id, cls) { return '<svg class="ic ' + (cls || "") + '"><use href="#' + id + '"/></svg>'; }
  function num(n) { return n == null ? "—" : String(n).replace(".", ","); }
  function data(iso) {
    if (!iso) return "—";
    var d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).replace(".", "");
  }
  /** "4 de dez" (com o ano só se não for o ano corrente) */
  function dataCurta(iso) {
    if (!iso) return "";
    var d = new Date(iso.length === 10 ? iso + "T12:00:00" : iso);
    var o = { day: "numeric", month: "short" };
    if (d.getFullYear() !== new Date().getFullYear()) o.year = "numeric";
    return d.toLocaleDateString("pt-BR", o).replace(".", "");
  }
  function dataHora(iso) {
    var d = new Date(iso);
    return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "") + ", " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  }
  function inicial(nome) { return esc((String(nome || "?").trim()[0] || "?").toUpperCase()); }
  function primeiro(nome, email) { var n = String(nome || "").trim().split(/\s+/)[0] || String(email || "").split("@")[0].split(/[._-]/)[0]; return n ? n[0].toUpperCase() + n.slice(1) : ""; }

  var avisoT;
  function avisar(texto, ruim) {
    var el = document.getElementById("aviso");
    el.textContent = texto;
    el.className = "vis" + (ruim ? " ruim" : "");
    clearTimeout(avisoT);
    avisoT = setTimeout(function () { el.className = ""; }, 3200);
  }

  // ── motor ──────────────────────────────────────────────────────────
  function acharMotor() {
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    var pedido = new URLSearchParams(location.search).get("motor");
    if (local && pedido && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(pedido)) return Promise.resolve(pedido);
    return fetch("/motor.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) { return String(j.motor || "").replace(/\/$/, ""); });
  }

  /**
   * O túnel do motor muda de endereço quando o PC reinicia: se o pedido não chegar, lê o /motor.json de novo.
   * Endereço novo: refaz o pedido lá (o velho nunca chegou ao motor). Mesmo endereço: tenta de novo uma vez, só leitura.
   */
  function api(metodo, caminho, corpo, deNovo) {
    // modo apresentação: nenhuma escrita sai para o motor e nenhum dado de verdade é pedido
    if (estado.demo) {
      if (metodo !== "GET") return Promise.resolve({ ok: true, simulado: true });
      var ex = respostaDeExemplo(caminho);
      return ex ? Promise.resolve(ex) : Promise.reject(new Error("No modo apresentação esta tela ainda não tem dados de exemplo."));
    }
    var op = { method: metodo, headers: {} };
    if (estado.passe) op.headers.authorization = "Bearer " + estado.passe;
    if (corpo !== undefined) { op.headers["content-type"] = "application/json"; op.body = JSON.stringify(corpo); }
    return fetch(estado.motor + caminho, op).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401 && caminho !== "/admin/borai/entrar") { sair(true); throw new Error(j.erro || "Entre de novo no painel."); }
        if (!r.ok) throw new Error(j.erro || j.error || "Algo deu errado (" + r.status + ").");
        return j;
      });
    }, function () {
      if (deNovo) throw new Error("O motor não respondeu. Ele está ligado no PC?");
      var antes = estado.motor;
      return acharMotor().catch(function () { return antes; }).then(function (m) {
        if (m && m !== antes) { estado.motor = m; return api(metodo, caminho, corpo, true); }
        if (metodo !== "GET") throw new Error("O motor não respondeu. Ele está ligado no PC?");
        return new Promise(function (ok) { setTimeout(ok, 1500); }).then(function () { return api(metodo, caminho, corpo, true); });
      });
    });
  }

  function sair(silencio) {
    estado.passe = null; estado.eu = null;
    sessionStorage.removeItem(CHAVE);
    if (!silencio) location.hash = "";
    telaEntrar(silencio ? "Sua sessão no painel acabou. Entre de novo." : "");
  }

  // ── entrar ─────────────────────────────────────────────────────────
  function telaEntrar(msg) {
    document.title = "Painel do time · Boraí";
    app.innerHTML =
      '<main class="entrar"><form class="entrar-caixa" id="f-entrar" autocomplete="on">' +
      '<img class="logo" src="/assets/marca/borai-logo.svg?v=2" alt="Boraí">' +
      '<span class="selo-time">' + ic("i-coroa") + " Painel do time</span>" +
      "<h1>Que bom te ver por aqui</h1>" +
      "<p>Entre com a mesma conta do app Boraí. Só quem faz parte do time entra.</p>" +
      (msg ? '<div class="erro" role="alert">' + esc(msg) + "</div>" : "") +
      '<label class="campo"><span>E-mail da conta</span><input type="email" name="email" required autocomplete="username" placeholder="voce@exemplo.com"></label>' +
      '<label class="campo"><span>Senha</span><input type="password" name="senha" required autocomplete="current-password" placeholder="A senha do app"></label>' +
      '<button class="bt largo" type="submit">Entrar</button>' +
      '<div class="entrar-pe">A senha vai direto para a conferência da conta e não fica guardada.</div>' +
      "</form></main>";
    var f = document.getElementById("f-entrar");
    f.email.focus();
    f.onsubmit = function (e) {
      e.preventDefault();
      var bt = f.querySelector("button");
      bt.disabled = true; bt.textContent = "Conferindo…";
      api("POST", "/admin/borai/entrar", { email: f.email.value, senha: f.senha.value }).then(function (r) {
        estado.passe = r.passe; estado.eu = r.eu;
        sessionStorage.setItem(CHAVE, r.passe);
        abrir();
      }).catch(function (err) { telaEntrar(err.message); });
    };
  }

  // ── casca ──────────────────────────────────────────────────────────
  // A tela Conversas só vai ao ar junto com o texto novo de privacidade (decisão do Erling, 24/12).
  // "Quem está usando" não depende dela: com false, ela some do menu, dos botões e do endereço.
  var CONVERSAS_NO_AR = false;
  var NAV = [
    ["inicio", "Início", "i-casa"], ["central", "Central Boraí", "i-lupa-casa"], ["uso", "Quem está usando", "i-raio"]].concat(CONVERSAS_NO_AR ? [["conversas", "Conversas", "i-balao", null, "dono"]] : []).concat([["parceiros", "Parceiros", "i-lugar"], ["selos", "Selos", "i-joia"], ["indicacao", "Indicação do time", "i-selo", "convitesAbertos"],
    ["selecoes", "Boraí Seleções", "i-guia", "candidatosSelecoes"], ["especiais", "Especiais", "i-coroa"], ["raspadinha", "Raspadinha", "i-raspa", "revisoesRepasse"], ["time", "Time", "i-gente"], ["chegadas", "Enviados x chegadas", "i-carro"], ["avisos", "Recado para todos", "i-enviar"], ["historico", "Histórico", "i-livro"],
  ]);
  function casca(rota, html) {
    var r = estado.resumo || {};
    var eu = estado.eu;
    var nav = NAV.filter(function (n) { return !n[4] || n[4] === eu.papel; }).map(function (n) {
      var c = n[3] && r[n[3]] ? '<span class="conta">' + r[n[3]] + "</span>" : "";
      return '<a href="#' + n[0] + '" class="' + ((rota === "usuarios" ? "central" : rota.split("/")[0]) === n[0] ? "ativo" : "") + '">' + ic(n[2]) + esc(n[1]) + c + "</a>";
    }).join("");
    app.innerHTML =
      '<div class="topo-cel"><button type="button" id="b-menu" aria-label="Menu">' + ic("i-menu") + '</button><img src="/assets/marca/borai-logo.svg?v=2" alt="Boraí"></div>' +
      '<div class="casca"><aside class="lado" id="lado">' +
      '<img class="logo" src="/assets/marca/borai-logo.svg?v=2" alt="Boraí"><div class="sub">Painel do time</div>' +
      '<nav class="nav">' + nav + "</nav>" +
      '<div class="eu"><span class="av ' + (eu.papel === "dono" ? "dono" : "") + '">' + inicial(primeiro(eu.nome, eu.email)) + '</span><span class="quem"><b>' + esc(primeiro(eu.nome, eu.email)) + "</b><small>" + esc(eu.area || PAPEL[eu.papel] || eu.papel) + "</small></span>" +
      '<button type="button" id="b-sair" title="Sair">' + ic("i-sair") + "</button></div>" +
      (eu.papel === "dono" && !estado.demo ? '<button type="button" class="bt claro largo b-demo" id="b-demo">' + ic("i-raio") + "Modo apresentação</button>" : "") +
      '</aside><main class="conteudo' + (rota === "central" ? " largo" : "") + '" id="conteudo">' + html + "</main></div>";
    document.getElementById("b-sair").onclick = function () { if (estado.demo) sairDaDemo(); sair(false); };
    var bd = document.getElementById("b-demo");
    if (bd) bd.onclick = entrarNaDemo;
    document.getElementById("b-menu").onclick = function () { document.getElementById("lado").classList.toggle("aberto"); };
    window.scrollTo(0, 0);
  }
  function carregando(rota) { casca(rota, '<div class="carregando"><div><div class="onda"></div>Carregando…</div></div>'); }
  function falhou(rota, err) { casca(rota, '<div class="vazio"><b>Não deu para carregar</b>' + esc(err.message) + '<div style="margin-top:16px"><button class="bt" onclick="location.reload()">Tentar de novo</button></div></div>'); }

  function atualizarResumo() {
    return api("GET", "/admin/borai/resumo").then(function (r) { estado.resumo = r; return r; });
  }
  function comResumo() { return estado.resumo ? Promise.resolve(estado.resumo) : atualizarResumo().catch(function () { return {}; }); }
  // a mesma faixa de números do Início, em todas as abas: [ícone, rótulo, valor, linha de baixo, "ouro"?, link?]
  function faixa(itens) {
    return '<section class="historia faixa-num">' + itens.map(function (x) {
      var tag = x[5] ? 'a href="' + esc(x[5]) + '"' : "div";
      return "<" + tag + ' class="hist-passo' + (x[4] ? " " + x[4] : "") + '"><span class="hp-ic">' + ic(x[0]) + '</span><span class="hp-rot">' + esc(x[1]) + '</span><b class="hp-val">' + x[2] + "</b><small>" + esc(x[3] || "") + "</small></" + (x[5] ? "a" : "div") + ">";
    }).join("") + "</section>";
  }
  // nome e área de quem é do time, no lugar do e-mail
  function comTime() { return estado.time ? Promise.resolve(estado.time) : api("GET", "/admin/borai/time").then(function (r) { estado.time = r.itens || []; return estado.time; }).catch(function () { return []; }); }
  function quemDoTime(email) {
    if (!email || email === "sistema") return { nome: "Sistema", area: "automático" };
    var m = (estado.time || []).filter(function (x) { return x.email === email || x.emailBorai === email; })[0];
    return m ? { nome: m.nome || primeiro("", m.email), area: m.areaNome || PAPEL[m.papel] || "" } : { nome: primeiro("", email), area: "" };
  }

  // ── cartão de lugar ────────────────────────────────────────────────
  function estrelas(l) {
    if (l.nota == null) return '<span class="estrelas"><small>Novo</small></span>';
    return '<span class="estrelas ' + (l.notaBaixa ? "baixa" : "") + '">' + ic("i-estrela") + num(l.nota) + (l.nAvaliacoes ? " <small>(" + l.nAvaliacoes + ")</small>" : "") + "</span>";
  }
  function selosMini(l) {
    var s = (l.selos || []).filter(function (x) { return !x.vencido; }).map(function (x) { return '<span class="s-' + x.selo + '" title="' + esc(x.nome) + '">' + ic(SELO[x.selo].ic) + "</span>"; });
    if (l.selecao) s.push('<span class="s-selecao" title="Boraí Seleções">' + ic("i-guia") + "</span>");
    return s.length ? '<div class="selos-mini">' + s.join("") + "</div>" : "";
  }
  function situacao(l) {
    var t = [];
    if (l.fake) return '<span class="tag mare">Exemplo do app</span>';
    t.push(l.visivel ? '<span class="tag ok">' + ic("i-check") + " Visível</span>" : '<span class="tag pausa">Standby' + (l.pausadoAte ? " até " + esc(data(l.pausadoAte)) : "") + "</span>");
    t.push(l.completo ? '<span class="tag ok">Completo</span>' : '<span class="tag ruim">' + ic("i-alerta") + " Faltam " + l.faltando.length + "</span>");
    if (l.notaBaixa) t.push('<span class="tag ruim">Nota abaixo de 4</span>');
    if (l.especial) t.push('<span class="tag selo">' + ic("i-coroa") + " Especial</span>");
    return t.join("");
  }
  function cartaoLugar(l) {
    var url = fotoDe(l);
    var foto = url ? ' style="background-image:url(&quot;' + esc(url) + '&quot;)"' : "";
    var n = l.numeros;
    return '<a class="lugar" href="#lugar/' + encodeURIComponent(l.id) + '">' +
      '<div class="foto ' + (url ? "" : "sem") + '"' + foto + ">" + (url ? "" : semFoto(l)) + (l.recadosNaoLidos ? '<span class="tag recado">' + ic("i-balao") + " " + l.recadosNaoLidos + "</span>" : "") +
      (l.fake ? '<span class="tag fake">FAKE</span>' : "") + '<div class="canto">' + selosMini(l) + "</div></div>" +
      '<div class="corpo"><h3>' + esc(l.nome) + '</h3><div class="linha"><span>' + esc(NOME_TIPO[l.tipo] || l.tipo) + (l.cidade ? " · " + esc(l.cidade) : "") + "</span>" + estrelas(l) + "</div>" +
      '<div class="tags">' + situacao(l) + "</div>" +
      (l.fake ? '<div class="linha"><span>' + l.reservas.idas + " visitas de exemplo</span></div>"
        : '<div class="numeros-mini"><span><b>' + (n ? n.atendimentos : l.reservas.pedidos) + "</b>atendimentos</span><span><b>" + (n ? n.clientes : 0) + "</b>clientes</span><span><b>" + reais(n ? n.comissaoBRL : 0) + "</b>comissão</span></div>") +
      "</div></a>";
  }

  // ── Início ─────────────────────────────────────────────────────────
  // ── Início: a história do negócio (só parceiros de verdade; exemplo só no modo apresentação) ──
  var ini = { dias: 30 };
  var PARA_FAZER = {
    recados: ["i-balao", "recados de parceiros esperando resposta", "Responder", "recado de parceiro esperando resposta"],
    semResposta: ["i-alerta", "pedidos sem resposta do parceiro há mais de 2 h", "Ver parceiros", "pedido sem resposta do parceiro há mais de 2 h"],
    incompletosComPedido: ["i-alerta", "parceiros recebendo pedidos com a página pela metade", "Completar", "parceiro recebendo pedidos com a página pela metade"],
    quaseProntos: ["i-check", "parceiros a 1 ou 2 itens de aparecer no app", "Ajudar", "parceiro a 1 ou 2 itens de aparecer no app"],
    convites: ["i-selo", "convites da Indicação do time em andamento", "Acompanhar", "convite da Indicação do time em andamento"],
    notaBaixa: ["i-estrela", "parceiros com nota abaixo de 4", "Ver quais", "parceiro com nota abaixo de 4"],
  };
  function variacao(a, b) {
    if (!b && !a) return '<span class="var igual">ainda sem movimento</span>';
    if (!b) return '<span class="var sobe">novo neste período</span>';
    if (b < 5) return '<span class="var igual">nos ' + ini.dias + " dias antes: " + (b % 1 ? reais(b) : milhar(b)) + "</span>";
    var p = Math.round(((a - b) / b) * 100);
    return '<span class="var ' + (p > 0 ? "sobe" : p < 0 ? "desce" : "igual") + '">' + (p > 0 ? "▲ " : p < 0 ? "▼ " : "") + Math.abs(p) + "% vs. " + ini.dias + " dias antes</span>";
  }
  function graficoSerie(serie) {
    var grupo = serie.length > 45 ? 7 : 1, b = [];
    for (var i = 0; i < serie.length; i += grupo) {
      var pedaco = serie.slice(i, i + grupo);
      b.push({ dia: pedaco[0].dia, ate: pedaco[pedaco.length - 1].dia, enviados: pedaco.reduce(function (s, x) { return s + x.enviados; }, 0), chegadas: pedaco.reduce(function (s, x) { return s + x.chegadas; }, 0) });
    }
    var max = Math.max(1, Math.max.apply(null, b.map(function (x) { return x.enviados; })));
    var W = 900, H = 240, pe = 28, n = b.length, larg = (W - 20) / n, barra = Math.max(3, Math.min(22, larg * 0.36));
    var linhas = [0.5, 1].map(function (f) { var y = H - pe - (H - pe - 14) * f; return '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" class="g-guia"/><text x="0" y="' + (y - 4) + '" class="g-eixo">' + Math.round(max * f) + "</text>"; }).join("");
    var barras = b.map(function (x, i) {
      var cx = 20 + i * larg + larg / 2, he = (H - pe - 14) * (x.enviados / max), hc = (H - pe - 14) * (x.chegadas / max);
      var rot = (i % Math.ceil(n / 6) === 0) ? '<text x="' + cx + '" y="' + (H - 8) + '" class="g-eixo" text-anchor="middle">' + x.dia.slice(8, 10) + "/" + x.dia.slice(5, 7) + "</text>" : "";
      return '<g><title>' + (grupo > 1 ? "Semana de " : "") + x.dia.split("-").reverse().join("/") + ": " + x.enviados + " enviados, " + x.chegadas + " chegadas</title>" +
        '<rect x="' + (cx - barra - 1) + '" y="' + (H - pe - he) + '" width="' + barra + '" height="' + he + '" rx="3" class="g-env"/>' +
        '<rect x="' + (cx + 1) + '" y="' + (H - pe - hc) + '" width="' + barra + '" height="' + hc + '" rx="3" class="g-che"/></g>' + rot;
    }).join("");
    return '<svg class="grafico" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Enviados e chegadas por ' + (grupo > 1 ? "semana" : "dia") + '">' + linhas + barras + "</svg>";
  }
  function reaisCurto(v) { return v >= 10000 ? "R$ " + Math.round(v).toLocaleString("pt-BR") : reais(v); }
  function telaInicio() {
    carregando("inicio");
    if (!estado.demo) atualizarResumo().catch(function () {});
    api("GET", "/admin/borai/inicio?dias=" + ini.dias).then(function (d) {
      var a = d.agora, b = d.antes, pa = d.parceiros;
      var historia = [
        ["i-gente", "Viajantes ativos", milhar(a.viajantesAtivos), "conversaram, pediram ou chegaram", variacao(a.viajantesAtivos, b.viajantesAtivos)],
        ["i-enviar", "Visitas enviadas", milhar(a.enviados), milhar(a.reservas) + " reservas · " + milhar(a.borai) + " Boraí!", variacao(a.enviados, b.enviados)],
        ["i-check", "Chegadas com QR", milhar(a.chegadas), milhar(a.pessoas) + (a.pessoas === 1 ? " pessoa" : " pessoas") + (a.enviados ? " · " + Math.round((a.chegadas / a.enviados) * 100) + "% dos enviados" : ""), variacao(a.chegadas, b.chegadas)],
        ["i-moeda", "Movimento gerado", reaisCurto(a.movimentoBRL), "o que os clientes pagaram nos parceiros", variacao(a.movimentoBRL, b.movimentoBRL)],
        ["i-coroa", "Comissão do Boraí", reaisCurto(a.comissaoBRL), "sobre as chegadas com QR", variacao(a.comissaoBRL, b.comissaoBRL)],
      ].map(function (x, i) { return '<div class="hist-passo' + (i === 4 ? " ouro" : "") + '"><span class="hp-ic">' + ic(x[0]) + '</span><span class="hp-rot">' + x[1] + '</span><b class="hp-val">' + x[2] + '</b><small>' + x[3] + "</small>" + x[4] + "</div>"; }).join('<span class="hist-seta" aria-hidden="true">›</span>');
      var f = d.funil, fmax = Math.max(1, f.conversaram, f.pediram, f.chegaram);
      var funil = [["Conversaram com o concierge", f.conversaram], ["Fizeram um pedido", f.pediram], ["Chegaram com o QR lido", f.chegaram]].map(function (x) {
        return '<div class="fu-linha"><span>' + x[0] + '</span><div class="fu-barra"><i style="width:' + Math.max(x[1] ? 4 : 0, (x[1] / fmax) * 100) + '%"></i></div><b>' + milhar(x[1]) + "</b></div>";
      }).join("");
      var meta = Math.min(100, (pa.reais / pa.meta) * 100);
      var desligados = pa.desligados != null ? pa.desligados : Math.max(0, (pa.completos || 0) - (pa.noApp || 0));
      var deslTxt = desligados ? desligados + (desligados === 1 ? " com a página completa, mas com a chave Visível desligada" : " com a página completa, mas com a chave Visível desligada") : "";
      var faltaTxt = [deslTxt].concat(Object.keys(pa.faltas).sort(function (x, y) { return pa.faltas[y] - pa.faltas[x]; }).map(function (k) { return pa.faltas[k] + " sem " + (k === "fotos" ? "as 3 fotos" : (FALTA[k] || k).toLowerCase()); })).filter(Boolean).join(", ");
      var proximo = !pa.reais ? "Nenhum parceiro cadastrado ainda. O primeiro cadastro aparece aqui na hora."
        : pa.noApp < pa.reais ? (pa.reais - pa.noApp) + (pa.reais - pa.noApp === 1 ? " parceiro ainda não aparece" : " parceiros ainda não aparecem") + " no app" + (faltaTxt ? ": " + faltaTxt + "." : ".")
        : "Todos os parceiros cadastrados já aparecem no app.";
      var regioes = d.regioes.map(function (r) {
        var cidades = r.cidades.filter(function (c) { return c.parceiros; });
        return '<div class="regiao"><div class="rg-topo"><b>' + esc(r.nome) + '</b><span>' + milhar(r.parceiros) + (r.parceiros === 1 ? " parceiro" : " parceiros") + " · " + milhar(r.noApp) + " no app</span></div>" +
          (cidades.length ? '<div class="rg-cidades">' + cidades.map(function (c) { return '<span class="rg-cid"><b>' + esc(c.cidade) + "</b> " + c.parceiros + "</span>"; }).join("") + "</div>" : '<p class="rg-vazio">Ainda sem parceiro aqui: ' + esc(r.cidades.slice(0, 4).map(function (c) { return c.cidade; }).join(", ")) + (r.cidades.length > 4 ? "…" : "") + "</p>") + "</div>";
      }).join("") + (d.foraDasRegioes ? '<p class="calmo pequeno rg-fora">+ ' + d.foraDasRegioes + (d.foraDasRegioes === 1 ? " parceiro em outra cidade" : " parceiros em outras cidades") + "</p>" : "");
      var fazer = d.paraFazer.length ? d.paraFazer.map(function (x) {
        var t = PARA_FAZER[x.tipo] || ["i-alerta", x.tipo, "Abrir"];
        return '<li class="pf"><span class="pf-ic">' + ic(t[0]) + '</span><span class="pf-txt"><b>' + milhar(x.n) + "</b> " + esc(x.n === 1 && t[3] ? t[3] : t[1]) + '</span><a class="bt mini" href="' + esc(x.ir) + '">' + esc(t[2]) + "</a></li>";
      }).join("") : '<li class="pf vazio">' + ic("i-check") + "<span>Nada pedindo ação agora.</span></li>";
      var vivo = d.aoVivo.length ? d.aoVivo.slice(0, 4).map(function (e) { var t = EVENTO[e.tipo] || EVENTO.reserva; return '<li class="ev"><span class="ev-ic ' + t.cor + '">' + ic(t.ic) + '</span><div class="ev-txt"><div>' + fraseDoEvento(e) + "</div><small>" + haQuanto(e.em) + "</small></div></li>"; }).join("") : '<li class="feed-vazio">' + ic("i-balao") + "<div><b>Tudo calmo por aqui</b> A primeira reserva aparece aqui na hora.</div></li>";
      var periodo = [7, 30, 90].map(function (n) { return '<button type="button" class="pilula' + (ini.dias === n ? " ativo" : "") + '" data-dias="' + n + '">' + n + " dias</button>"; }).join("");
      var vazio = !a.viajantesAtivos && !a.enviados && !a.chegadas && !b.enviados && !b.chegadas && !b.viajantesAtivos;
      var passos = [
        [pa.reais > 0, "Cadastrar os primeiros parceiros", pa.reais ? milhar(pa.reais) + " de " + pa.meta + " na meta da partida" : "a meta da partida é chegar a " + pa.meta],
        [pa.reais > 0 && pa.noApp >= pa.reais ? true : pa.reais > 0 ? "andamento" : false, "Deixar as páginas completas para aparecerem no app", pa.reais ? milhar(pa.noApp) + " de " + milhar(pa.reais) + " já aparecem" + (faltaTxt && pa.noApp < pa.reais ? " · falta: " + faltaTxt : "") : "fotos, descrição, preço e ponto no mapa"],
        [false, "A primeira visita enviada pelo concierge", "o gráfico de enviados x chegadas começa aqui"],
        [false, "A primeira chegada com o QR lido", "daí nascem o movimento e a comissão"],
      ];
      var comeco = '<section class="cartao comeco"><div class="cm-txt"><span class="cm-selo">' + ic("i-raio") + 'Começando</span><h2>O Boraí está nascendo</h2><p>Ainda não há visitas nos últimos ' + d.dias + ' dias. Os números do negócio aparecem aqui assim que a primeira pessoa conversar com o concierge. Até lá, este é o caminho:</p></div><ol class="cm-passos">' +
        passos.map(function (p, i) { return '<li class="' + (p[0] === true ? "feito" : p[0] ? "andamento" : "") + '"><span class="cm-n">' + (p[0] === true ? ic("i-check") : i + 1) + "</span><div><b>" + esc(p[1]) + (p[0] === "andamento" ? ' <span class="tag sol">em andamento</span>' : "") + "</b><small>" + esc(p[2]) + "</small></div></li>"; }).join("") + "</ol></section>";
      casca("inicio",
        '<div class="ini-topo"><div><h1>Olá, ' + esc(primeiro(estado.eu.nome, estado.eu.email)) + '</h1><p>Os últimos ' + d.dias + ' dias, do primeiro “oi” à comissão.</p></div><div class="pilulas" role="group" aria-label="Período">' + periodo + "</div></div>" +
        (vazio ? comeco : '<section class="historia">' + historia + "</section>" +
        '<div class="ini-grade"><section class="cartao ini-grafico"><div class="ig-topo"><h2>Enviados x chegadas</h2><span class="legenda"><i class="l-env"></i>Visitas enviadas <i class="l-che"></i>Chegadas com QR</span></div>' + graficoSerie(d.serie) + "</section>" +
        '<section class="cartao ini-funil"><h2>O caminho das pessoas</h2><p class="calmo pequeno">Pessoas diferentes no período.</p>' + funil + '</section></div>') +
        '<div class="ini-grade"><section class="cartao ini-parceiros"><h2>Parceiros</h2><div class="meta"><b>' + milhar(pa.reais) + '</b><span>de ' + pa.meta + " na meta da partida</span></div>" + '<div class="meta-barra"><i style="width:' + meta + '%"></i></div><div class="meta-nums"><span><b>' + milhar(pa.noApp) + "</b> aparecem no app</span><span><b>" + milhar(pa.completos) + '</b> com a página completa' + (desligados ? " (" + milhar(desligados) + " com a chave Visível desligada)" : "") + '</span></div><p class="proximo">' + ic("i-raio") + esc(proximo) + "</p>" +
        '<h3 class="rg-titulo">Regiões de lançamento</h3>' + regioes + "</section>" +
        '<div class="ini-lado"><section class="cartao"><h2>Para fazer hoje</h2><ul class="para-fazer">' + fazer + '</ul></section><section class="cartao"><div class="ig-topo"><h2>Agora no Boraí</h2>' + (d.aoVivo.length > 4 && !estado.demo ? '<a class="ver-tudo" href="#momentos">Ver tudo</a>' : "") + '</div><ul class="feed-lista">' + vivo + "</ul></section></div></div>");
      app.querySelectorAll("[data-dias]").forEach(function (bt) { bt.onclick = function () { ini.dias = Number(bt.dataset.dias); telaInicio(); }; });
      if (!estado.demo) boasVindas();
    }).catch(function (e) { falhou("inicio", e); });
  }

  // ── Modo apresentação: dados de exemplo fixos, só na tela, nada sai de verdade ──
  var TELAS_DA_DEMO = ["", "inicio", "raspadinha"];
  function exemploDoInicio(dias) {
    var semente = 7, sorte = function () { semente = (semente * 9301 + 49297) % 233280; return semente / 233280; };
    var hoje = new Date(), serie = [], serieAntes = [];
    var gerar = function (lista, n, desloc, escala) {
      for (var i = n - 1; i >= 0; i--) {
        var dt = new Date(hoje.getTime() - (i + desloc) * 864e5), dow = dt.getDay(), fds = dow === 5 || dow === 6 || dow === 0;
        var env = Math.round((4 + (n - i) * 0.08 * escala + sorte() * 5) * (fds ? 1.8 : 1) * escala);
        var che = Math.min(env, Math.round(env * (0.62 + sorte() * 0.2)));
        lista.push({ dia: dt.toISOString().slice(0, 10), enviados: env, chegadas: che });
      }
    };
    gerar(serieAntes, dias, dias, 0.78); gerar(serie, dias, 0, 1);
    var soma = function (l, k) { return l.reduce(function (s, x) { return s + x[k]; }, 0); };
    var nums = function (l, fator) {
      var env = soma(l, "enviados"), che = soma(l, "chegadas"), mov = Math.round(che * 2.6 * 61 * 100) / 100;
      return { viajantesAtivos: Math.round(env * 1.9 * fator), enviados: env, reservas: Math.round(env * 0.64), borai: env - Math.round(env * 0.64), chegadas: che, pessoas: Math.round(che * 2.6), movimentoBRL: mov, comissaoBRL: Math.round(mov * 0.085 * 100) / 100 };
    };
    var agora = nums(serie, 1), antes = nums(serieAntes, 0.95);
    var nomes = ["Bistrô da Pracinha (exemplo)", "Pousada Vento Leve (exemplo)", "Bar do Mirante (exemplo)", "Trilha das Cachoeiras (exemplo)", "Café da Estação (exemplo)", "Pousada Canto do Rio (exemplo)"];
    var cid = ["Serra Negra", "Ubatuba", "Ilhabela", "Socorro", "Águas de Lindóia", "Caraguatatuba"];
    var tipos = ["chegada", "reserva", "borai", "chegada", "comentario", "reserva"];
    return {
      dias: dias, agora: agora, antes: antes, serie: serie,
      funil: { conversaram: Math.round(agora.viajantesAtivos * 0.92), pediram: Math.round(agora.enviados * 0.86), chegaram: Math.round(agora.chegadas * 0.9) },
      parceiros: { reais: 64, noApp: 52, completos: 55, faltas: { fotos: 7, pontoNoMapa: 3, descricao: 2 }, meta: 100 },
      regioes: [
        { nome: "Circuito das Águas", parceiros: 31, noApp: 26, cidades: [{ cidade: "Serra Negra", parceiros: 11 }, { cidade: "Águas de Lindóia", parceiros: 9 }, { cidade: "Socorro", parceiros: 6 }, { cidade: "Lindóia", parceiros: 3 }, { cidade: "Amparo", parceiros: 2 }] },
        { nome: "Litoral Norte", parceiros: 27, noApp: 22, cidades: [{ cidade: "Ubatuba", parceiros: 10 }, { cidade: "Ilhabela", parceiros: 8 }, { cidade: "Caraguatatuba", parceiros: 5 }, { cidade: "São Sebastião", parceiros: 4 }] },
        { nome: "Capital", parceiros: 6, noApp: 4, cidades: [{ cidade: "São Paulo", parceiros: 6 }] },
      ],
      foraDasRegioes: 0,
      paraFazer: [{ tipo: "recados", n: 3, ir: "#inicio" }, { tipo: "quaseProntos", n: 5, ir: "#inicio" }, { tipo: "semResposta", n: 2, ir: "#inicio" }],
      aoVivo: nomes.map(function (n, i) { return { tipo: tipos[i], em: new Date(hoje.getTime() - (i * 11 + 2) * 60000).toISOString(), lugar: n, cidade: cid[i], pessoas: 2 + (i % 3), nota: 5, texto: i === 4 ? "Atendimento lindo, voltamos no próximo feriado." : "" }; }),
    };
  }
  function respostaDeExemplo(caminho) {
    var m = /^\/admin\/borai\/inicio\?dias=(\d+)/.exec(caminho);
    if (m) return exemploDoInicio(Number(m[1]));
    if (caminho === "/admin/borai/resumo") return { convitesAbertos: 0, candidatosSelecoes: 0, revisoesRepasse: 2 };
    return null;
  }
  function faixaDaDemo() {
    var f = document.getElementById("faixa-demo");
    if (!estado.demo) { if (f) f.remove(); document.body.classList.remove("modo-demo"); return; }
    document.body.classList.add("modo-demo");
    if (f) return;
    f = document.createElement("div");
    f.id = "faixa-demo";
    f.setAttribute("role", "status");
    f.innerHTML = '<span class="fd-sinal"></span><b>Demonstração: dados de exemplo</b><span class="fd-txt">Nada aqui é real e nenhuma ação sai de verdade.</span><button type="button" id="fd-tela">Tela cheia</button><button type="button" id="fd-sair">Sair da apresentação</button>';
    document.body.appendChild(f);
    document.getElementById("fd-sair").onclick = function () { sairDaDemo(); };
    document.getElementById("fd-tela").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); };
  }
  function entrarNaDemo() {
    if (estado.eu.papel !== "dono") return;
    estado.demo = true;
    estado.resumoReal = estado.resumo; estado.resumo = null;
    faixaDaDemo();
    location.hash = "#inicio";
    rotear();
  }
  function sairDaDemo() {
    estado.demo = false;
    estado.resumo = estado.resumoReal || null;
    if (document.fullscreenElement) document.exitFullscreen();
    faixaDaDemo();
    rotear();
  }
  function telaForaDaDemo() {
    casca("", '<div class="vazio demo-vazio"><b>Esta tela ainda não tem dados de exemplo</b>No modo apresentação só aparece o que já foi preparado com exemplos, para nenhum dado de verdade ir para a tela.<div style="margin-top:16px"><a class="bt" href="#inicio">Voltar ao Início</a></div></div>');
  }

  function livro(itens, vazio) {
    if (!itens || !itens.length) return '<ul class="livro"><li><span class="ponto"></span><div class="o-que calmo">' + esc(vazio) + "</div></li></ul>";
    return '<ul class="livro">' + itens.map(function (x) {
      var alvo = x.lugarNome ? (x.lugarId ? '<a href="#lugar/' + encodeURIComponent(x.lugarId) + '">' + esc(x.lugarNome) + "</a>" : esc(x.lugarNome)) : esc(x.alvo || "");
      var selo = x.selo ? " <b>" + esc((SELO[x.selo] || {}).nome || x.selo) + "</b> " + (x.acao === "selo_dado" ? "a" : "de") + " " : " ";
      var cls = /dado|entrou/.test(x.acao) ? "dado" : /tirado|saiu|recusado/.test(x.acao) ? "tirado" : "";
      return '<li><span class="ponto ' + cls + '"></span><div><div class="o-que"><b>' + esc(x.por === "sistema" ? "Sistema" : x.por) + "</b> " + esc(ACAO[x.acao] || x.acao) + selo + alvo + (x.area ? " (" + esc(x.area) + ")" : x.papel ? " (" + esc(PAPEL[x.papel] || x.papel) + ")" : "") + "</div>" +
        '<div class="quando">' + esc(dataHora(x.em)) + (x.motivo ? " · “" + esc(x.motivo) + "”" : "") + "</div></div></li>";
    }).join("") + "</ul>";
  }

  // ── Parceiros ──────────────────────────────────────────────────────
  function consulta() {
    var f = estado.filtro, p = new URLSearchParams();
    if (f.tipo) p.set("tipo", f.tipo);
    if (f.cidade) p.set("cidade", f.cidade);
    if (f.q) p.set("q", f.q);
    p.set("ordem", f.ordem || "atencao");
    var s = f.situacao;
    if (s === "completo") p.set("completo", "true");
    if (s === "incompleto") p.set("completo", "false");
    if (s === "visivel") p.set("visivel", "true");
    if (s === "standby") p.set("visivel", "false");
    if (s === "notaBaixa") p.set("notaBaixa", "true");
    if (s === "fake") p.set("fake", "true");
    if (s === "real") p.set("fake", "false");
    if (s === "selo") p.set("selo", "qualquer");
    if (s === "especial") p.set("especial", "true");
    p.set("pagina", estado.pagina);
    p.set("tamanho", 48);
    return p.toString();
  }

  function telaParceiros(manter) {
    if (!manter) carregando("parceiros");
    Promise.all([api("GET", "/admin/borai/lugares?" + consulta()), comResumo()]).then(function (rr) {
      var r = rr[0], rs = rr[1] || {};
      var f = estado.filtro;
      var chips = TIPOS.map(function (t) { return '<button type="button" class="chip ' + (f.tipo === t[0] ? "ativo" : "") + '" data-t="' + t[0] + '">' + t[1] + "</button>"; }).join("");
      var opt = function (v, t, atual) { return '<option value="' + v + '"' + (v === atual ? " selected" : "") + ">" + t + "</option>"; };
      var cidades = opt("", "Todas as cidades", f.cidade) + r.cidades.map(function (c) { return opt(c, esc(c), f.cidade); }).join("");
      var sit = [["", "Toda situação"], ["completo", "Página completa"], ["incompleto", "Com itens faltando"], ["visivel", "Visíveis"], ["standby", "Em standby"], ["notaBaixa", "Nota abaixo de 4"], ["selo", "Com selo"], ["especial", "Especiais"], ["real", "Só parceiros reais"], ["fake", "Só fakes"]].map(function (s) { return opt(s[0], s[1], f.situacao); }).join("");
      var ord = [["atencao", "Quem precisa de atenção"], ["nome", "Nome"], ["nota", "Nota"], ["resposta", "Mais rápidos"], ["recentes", "Mais novos"]].map(function (s) { return opt(s[0], s[1], f.ordem); }).join("");
      var fim = estado.pagina * 48 < r.total;
      casca("parceiros",
        '<div class="cabeca"><div><h1>Parceiros</h1><p>' + r.total + " lugar" + (r.total === 1 ? "" : "es") + " com esses filtros · bares, restaurantes, hotéis, pousadas, pubs e serviços</p></div></div>" +
        (rs.reais != null ? faixa([
          ["i-lugar", "Parceiros", milhar(rs.reais), "fora os " + milhar(rs.fakes) + " de exemplo"],
          ["i-check", "Aparecem no app", milhar(rs.apareceNoBorai), milhar(rs.completos) + " com a página completa"],
          ["i-alerta", "Com itens faltando", milhar(rs.incompletos), "precisam completar a página"],
          ["i-raio", "Em standby", milhar(rs.standby), "chave Visível desligada"],
          ["i-estrela", "Nota abaixo de 4", milhar(rs.notaBaixa), "recebem aviso e aparecem menos", rs.notaBaixa ? "ouro" : ""],
        ]) : "") +
        '<div class="chips">' + chips + "</div>" +
        '<div class="filtros"><label class="busca">' + ic("i-lupa") + '<input id="q" type="search" placeholder="Buscar pelo nome ou cidade" value="' + esc(f.q) + '"></label>' +
        '<select id="cidade" aria-label="Cidade">' + cidades + '</select><select id="sit" aria-label="Situação">' + sit + '</select><select id="ord" aria-label="Ordem">' + ord + "</select></div>" +
        (r.itens.length ? '<div class="lugares">' + r.itens.map(cartaoLugar).join("") + "</div>" : '<div class="vazio cartao"><b>Nenhum lugar com esses filtros</b>Tente outro tipo ou limpe a busca.</div>') +
        (fim ? '<div class="mais"><button class="bt claro" id="mais">Ver mais ' + Math.min(48, r.total - estado.pagina * 48) + "</button></div>" : ""));
      var muda = function () { estado.pagina = 1; telaParceiros(true); };
      app.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { f.tipo = b.dataset.t; muda(); }; });
      document.getElementById("cidade").onchange = function (e) { f.cidade = e.target.value; muda(); };
      document.getElementById("sit").onchange = function (e) { f.situacao = e.target.value; muda(); };
      document.getElementById("ord").onchange = function (e) { f.ordem = e.target.value; muda(); };
      var q = document.getElementById("q"), qt;
      q.oninput = function () { clearTimeout(qt); qt = setTimeout(function () { f.q = q.value; muda(); }, 300); };
      if (manter && f.q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); }
      var m = document.getElementById("mais");
      if (m) m.onclick = function () { estado.pagina++; telaParceiros(true); };
    }).catch(function (e) { falhou("parceiros", e); });
  }

  // ── Ficha ──────────────────────────────────────────────────────────
  function telaLugar(id) {
    carregando("parceiros");
    api("GET", "/admin/borai/lugares/" + encodeURIComponent(id)).then(function (l) {
      var podeSelos = estado.eu.pode.selos;
      var url = fotoDe(l);
      var foto = url ? ' style="background-image:url(&quot;' + esc(url) + '&quot;)"' : "";
      var totalNotas = l.distribuicao.reduce(function (s, d) { return s + d.total; }, 0) || 1;
      var dist = l.distribuicao.map(function (d) { return '<div class="medidor"><span>' + d.estrelas + "★</span><span class=\"trilho\"><i style=\"width:" + (d.total / totalNotas) * 100 + '%"></i></span><span>' + d.total + "</span></div>"; }).join("");
      var meses = l.porMes.length ? '<table class="tab"><tr><th>Mês</th><th>Pedidos</th><th>Chegou</th><th>Faltou</th><th>Idas (QR)</th></tr>' + l.porMes.map(function (m) { return "<tr><td>" + esc(m.mes.split("-").reverse().join("/")) + "</td><td>" + m.pedidos + "</td><td>" + m.chegou + "</td><td>" + m.faltou + "</td><td>" + m.idas + "</td></tr>"; }).join("") + "</table>" : '<p class="calmo pequeno">Ainda sem pedidos.</p>';

      var tem = {};
      l.selos.forEach(function (s) { tem[s.selo] = s; });
      var rr = l.respondeRapidoConta;
      var cartaoSelo = function (k) {
        var s = tem[k], d = SELO[k], acao = "", corpo;
        if (k === "respondeRapido") {
          corpo = s ? "Ganhou sozinho: responde em " + rr.medianaMin + " min (mediana)." : rr ? "Ainda não: " + (rr.respondidos < 5 ? rr.respondidos + " de 5 pedidos respondidos" : "mediana de " + num(rr.medianaMin) + " min, " + Math.round(rr.taxa * 100) + "% respondidos") + ". Automático, não se dá à mão." : "Lugar de exemplo: sem pedidos.";
        } else if (s) {
          corpo = "Dado por <b>" + esc(s.por) + "</b> em " + esc(data(s.em)) + (s.validoAte ? " · vale até " + esc(data(s.validoAte)) : "") + "<br>“" + esc(s.motivo) + "”";
          if (podeSelos) acao = '<button class="bt perigo mini" data-tirar="' + k + '">Tirar</button>';
        } else {
          var req = l.requisitos[k];
          corpo = esc(d.desc) + (req && req.falta.length && k === "achadinho" ? '<ul class="falta-lista"><li>' + req.falta.map(esc).join("</li><li>") + "</li></ul>" : "");
          if (k === "indicacao") {
            var aberto = l.convites.filter(function (c) { return ["convidado", "agendado", "visitado"].indexOf(c.estado) >= 0; })[0];
            if (aberto && aberto.estado === "visitado") { corpo += "<br>Visita feita: média " + num(aberto.visita.media) + "."; if (podeSelos) acao = '<button class="bt ouro mini" data-dar="indicacao">Dar o selo</button>'; }
            else if (aberto) { corpo += "<br>Convite " + esc(aberto.estado) + (aberto.agendadoPara ? " para " + esc(data(aberto.agendadoPara)) : "") + "."; acao = '<a class="bt claro mini" href="#indicacao">Ver convite</a>'; }
            else if (podeSelos) acao = '<button class="bt claro mini" id="b-convite">Abrir convite</button>';
            if (req && req.falta.length && !aberto) corpo += '<ul class="falta-lista"><li>' + req.falta.map(esc).join("</li><li>") + "</li></ul>";
          } else if (podeSelos && req.ok) acao = '<button class="bt ouro mini" data-dar="achadinho">Dar o selo</button>';
        }
        return '<div class="selo-cartao ' + (s ? "tem" : "") + '"><span class="bola s-' + k + '">' + ic(d.ic) + '</span><div class="txt"><b>' + d.nome + (s ? " ✓" : "") + "</b><p>" + corpo + "</p></div>" + (acao ? '<div class="acao">' + acao + "</div>" : "") + "</div>";
      };
      var sel = l.selecao
        ? '<div class="selo-cartao tem"><span class="bola s-selecao">' + ic("i-guia") + '</span><div class="txt"><b>' + esc(l.selecao.edicao) + " ✓</b><p>“" + esc(l.selecao.frase) + "” · " + esc(l.selecao.por) + ", " + esc(data(l.selecao.em)) + '</p></div><div class="acao">' + (podeSelos ? '<button class="bt perigo mini" id="b-sel-sai">Tirar</button>' : "") + "</div></div>"
        : '<div class="selo-cartao"><span class="bola s-selecao">' + ic("i-guia") + '</span><div class="txt"><b>Boraí Seleções</b><p>' + (l.requisitos.selecoes.ok ? "Já pode entrar no guia." : "Ainda não entra:") + (l.requisitos.selecoes.falta.length ? '<ul class="falta-lista"><li>' + l.requisitos.selecoes.falta.map(esc).join("</li><li>") + "</li></ul>" : "") + '</p></div><div class="acao">' + (podeSelos && l.requisitos.selecoes.ok ? '<button class="bt ouro mini" id="b-sel-entra">Colocar no guia</button>' : "") + "</div></div>";

      casca("parceiros",
        '<a class="voltar" href="#parceiros">' + ic("i-voltar") + " Parceiros</a>" +
        '<div class="ficha-topo"><div class="foto"' + foto + ">" + (url ? "" : semFoto(l)) + '</div><div class="info">' +
        '<div class="tags">' + (l.teste ? '<span class="tag teste">Conta de teste</span>' : "") + (l.semPagina ? '<span class="tag alerta">Sem página</span>' : "") + botaoTeste(l) + (l.fake ? '<span class="tag fake">FAKE</span>' : "") + '<span class="tag mare">' + esc(NOME_TIPO[l.tipo] || l.tipo) + (l.subtipo ? " · " + esc(l.subtipo) : "") + "</span>" + (l.verificado ? '<span class="tag ok">' + ic("i-check") + " Verificado</span>" : "") + "</div>" +
        "<h1>" + esc(l.nome) + "</h1><div class=\"calmo\">" + esc([l.cidade, l.regiao].filter(Boolean).join(" · ")) + "</div>" +
        '<div class="tags">' + situacao(l) + "</div>" + estrelas(l) + "</div></div>" +
        '<div class="grade g2"><div class="cartao"><h2>Página no app</h2>' +
        (l.fake ? '<p class="calmo">Lugar de exemplo do catálogo de teste. Aparece no app marcado como exemplo e sai no lançamento.</p>'
          : (l.completo ? '<p style="margin:8px 0 0">Completa: tem tudo o que o viajante precisa.</p>' : '<p style="margin:8px 0 0">Não aparece ao viajante até completar:</p><div class="lista-falta">' + l.faltando.map(function (f) { return '<span class="tag ruim">' + esc(FALTA[f] || f) + "</span>"; }).join("") + "</div>") +
            '<p class="pequeno calmo" style="margin-top:12px">' + (l.visivel ? "Chave ligada: visível." : "Em standby" + (l.pausadoAte ? " até " + esc(data(l.pausadoAte)) : " até o dono ligar de novo") + ".") + (l.apareceNoBorai ? " Aparece no Boraí agora." : " Não aparece no Boraí agora.") + "</p>" +
            (l.recomendados.length ? '<p class="pequeno calmo">Recomendado: ' + l.recomendados.map(function (r) { return esc({ slots: "horários prontos", publico: "público", bairro: "bairro", maisFotos: "6 fotos ou mais" }[r] || r); }).join(", ") + ".</p>" : "")) +
        '</div><div class="cartao"><h2>Nota</h2><div style="margin:8px 0">' + estrelas(l) + (l.notaBaixa ? ' <span class="tag ruim">Abaixo de 4: aparece menos</span>' : "") + "</div>" + (l.fake ? '<p class="calmo pequeno">Nota de exemplo do catálogo.</p>' : dist) + "</div></div>" +
        blocoNumeros(l) +
        (l.fake ? "" : '<div class="secao" id="rp-repasse-lugar"></div>') +
        '<div class="grade g2 secao">' + blocoRecados(l) +
        (l.fake ? "" : '<div class="cartao"><h2>Reservas e idas por mês</h2><div class="kv"><div><b>' + l.reservas.pedidos + "</b><span>pedidos</span></div><div><b>" + l.reservas.aceitos + "</b><span>aceitos</span></div><div><b>" + l.reservas.idas + "</b><span>idas com QR</span></div><div><b>" + l.reservas.chegou + "</b><span>chegou</span></div><div><b>" + l.reservas.faltou + "</b><span>faltou</span></div><div><b>" + (l.respostaMedianaMin == null ? "—" : l.respostaMedianaMin + " min") + "</b><span>tempo de resposta</span></div></div>" + meses + "</div>") + "</div>" +
        '<div class="grade g2 secao"><div class="cartao"><h2 style="margin-bottom:12px">Selos</h2>' + cartaoSelo("respondeRapido") + cartaoSelo("achadinho") + cartaoSelo("indicacao") + sel + "</div>" +
        '<div class="cartao"><h2 style="margin-bottom:6px">Histórico deste lugar</h2>' + livro(l.historico, "Nenhuma ação do time neste lugar ainda.") + "</div></div>");

      ligarRecados(l);
      if (!l.fake && window.BoraiRaspadinha && window.BoraiRaspadinha.repasseDoLugar) window.BoraiRaspadinha.repasseDoLugar({ api: api, esc: esc, ic: ic, reais: reais, data: data, demo: !!estado.demo }, l, document.getElementById("rp-repasse-lugar"));
      app.querySelectorAll("[data-dar]").forEach(function (b) {
        b.onclick = function () {
          var k = b.dataset.dar;
          pedir({ titulo: "Dar o selo " + SELO[k].nome, texto: k === "achadinho" ? "Escreva uma frase curta: ela aparece no cartão do lugar." : "Escreva uma frase curta com o porquê da Indicação.", campo: "Motivo", botao: "Dar o selo", ouro: true }, function (motivo) {
            return api("POST", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/selos", { selo: k, motivo: motivo }).then(function () { avisar("Selo dado: " + SELO[k].nome); telaLugar(l.id); });
          });
        };
      });
      app.querySelectorAll("[data-tirar]").forEach(function (b) {
        b.onclick = function () {
          var k = b.dataset.tirar;
          pedir({ titulo: "Tirar o selo " + SELO[k].nome, texto: "Fica anotado no histórico, com o seu nome e a hora.", campo: "Motivo", botao: "Tirar o selo", perigo: true }, function (motivo) {
            return api("DELETE", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/selos/" + k, { motivo: motivo }).then(function () { avisar("Selo tirado."); telaLugar(l.id); });
          });
        };
      });
      var bc = document.getElementById("b-convite");
      if (bc) bc.onclick = function () {
        pedir({ titulo: "Abrir convite da Indicação", texto: "A curadoria agenda e faz a visita. O selo só sai depois dela.", campo: "Observação (opcional)", opcional: true, botao: "Abrir convite" }, function (obs) {
          return api("POST", "/admin/borai/convites", { lugarId: l.id, observacao: obs }).then(function () { avisar("Convite aberto."); location.hash = "#indicacao"; });
        });
      };
      var se = document.getElementById("b-sel-entra");
      if (se) se.onclick = function () {
        pedir({ titulo: "Colocar no Boraí Seleções", texto: "Uma frase do porquê. Ela aparece no guia.", campo: "Frase", botao: "Colocar no guia", ouro: true }, function (frase) {
          return api("POST", "/admin/borai/selecoes", { lugarId: l.id, frase: frase }).then(function () { avisar("Agora está no Boraí Seleções."); telaLugar(l.id); });
        });
      };
      var ss = document.getElementById("b-sel-sai");
      if (ss) ss.onclick = function () {
        pedir({ titulo: "Tirar do Boraí Seleções", texto: "Fica anotado no histórico.", campo: "Motivo", botao: "Tirar", perigo: true }, function (m) {
          return api("DELETE", "/admin/borai/selecoes/" + encodeURIComponent(l.id), { motivo: m }).then(function () { avisar("Saiu das Seleções."); telaLugar(l.id); });
        });
      };
    }).catch(function (e) { falhou("parceiros", e); });
  }

  function blocoNumeros(l) {
    var n = l.numeros;
    if (l.fake || !n) {
      return '<div class="cartao secao exemplo-numeros">' + ic("i-alerta") + "<div><b>Lugar de exemplo: sem números de verdade</b><p>Os fakes não têm dono nem atendimento real. No app eles mostram " + l.reservas.idas + " visitas de exemplo. Quando o parceiro de verdade entrar, aqui aparecem os atendimentos, os clientes que o Boraí trouxe, o movimento e a comissão.</p></div></div>";
    }
    var c = function (ico, rot, val, det, cls) { return '<div class="cartao numero ' + (cls || "") + '">' + ic(ico) + '<span class="rotulo">' + rot + '</span><span class="valor ' + (String(val).length > 7 ? "menor" : "") + '">' + val + '</span><span class="det">' + det + "</span></div>"; };
    return '<div class="secao"><h2 style="margin-bottom:12px">O que este parceiro rende</h2><div class="grade g6">' +
      c("i-balao", "Atendimentos", n.atendimentos, n.mes.atendimentos + " neste mês · " + n.conversas + " com conversa (" + n.mensagens + " mensagens)") +
      c("i-gente", "Clientes pelo Boraí", n.clientes, n.voltaram + " voltaram mais de uma vez") +
      c("i-check", "Idas com QR", n.idas, n.mes.idas + " neste mês") +
      c("i-joia", "Descontos usados", n.descontosUsados, n.mes.descontosUsados + " neste mês") +
      c("i-moeda", "Movimento", reais(n.movimentoBRL), reais(n.mes.movimentoBRL) + " neste mês") +
      c("i-moeda", "Comissão do Boraí", reais(n.comissaoBRL), reais(n.mes.comissaoBRL) + " neste mês", "ouro") +
      "</div></div>";
  }

  function blocoRecados(l) {
    if (l.fake) return '<div class="cartao recados"><h2>Recados</h2><div class="recados-vazio">' + ic("i-balao") + "<p>Lugar de exemplo não recebe recado: não tem dono de verdade.</p></div></div>";
    var itens = l.recados || [];
    var lista = itens.length ? itens.map(balao).join("") : '<div class="recados-vazio">' + ic("i-balao") + "<p>Nenhum recado ainda. Escreva para o parceiro: ele lê no app parceiro e responde aqui.</p></div>";
    return '<div class="cartao recados"><h2>Recados com o parceiro</h2><div class="recados-lista" id="recados-lista">' + lista + "</div>" +
      '<form class="recados-escrever" id="f-recado"><textarea name="texto" maxlength="2000" rows="2" placeholder="Escreva um recado para ' + esc(l.nome) + '…" required></textarea><button class="bt" type="submit">' + ic("i-enviar") + " Enviar</button></form>" +
      '<div class="pequeno calmo">Vai para o app parceiro, com o seu nome. Fica anotado no histórico.</div></div>';
  }
  function balao(r) {
    return '<div class="balao ' + (r.de === "time" ? "meu" : "dele") + '"><div class="de">' + esc(r.de === "time" ? r.autor || "Time Boraí" : "Parceiro") + " · " + esc(dataHora(r.em)) + (r.de === "time" ? (r.lida ? " · lido" : " · enviado") : "") + "</div>" + esc(r.texto) + "</div>";
  }
  function ligarRecados(l) {
    var f = document.getElementById("f-recado");
    if (!f) return;
    var lista = document.getElementById("recados-lista");
    lista.scrollTop = lista.scrollHeight;
    api("GET", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/recados").catch(function () {});
    f.texto.onkeydown = function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) f.requestSubmit(); };
    f.onsubmit = function (e) {
      e.preventDefault();
      var t = f.texto.value.trim();
      if (!t) return;
      var bt = f.querySelector("button");
      bt.disabled = true;
      api("POST", "/admin/borai/lugares/" + encodeURIComponent(l.id) + "/recados", { texto: t }).then(function (r) {
        if (!lista.querySelector(".balao")) lista.innerHTML = "";
        lista.insertAdjacentHTML("beforeend", balao(r));
        lista.scrollTop = lista.scrollHeight;
        f.texto.value = "";
        avisar("Recado enviado.");
      }).catch(function (err) { avisar(err.message, true); }).then(function () { bt.disabled = false; f.texto.focus(); });
    };
  }

  // ── janela de pergunta ─────────────────────────────────────────────
  function pedir(o, fazer) {
    var fundo = document.createElement("div");
    fundo.className = "fundo-janela";
    fundo.innerHTML = '<form class="janela"><h2>' + esc(o.titulo) + "</h2><p>" + esc(o.texto || "") + "</p>" +
      (o.html || '<label class="campo"><span>' + esc(o.campo) + '</span><textarea name="v" maxlength="300" ' + (o.opcional ? "" : "required") + "></textarea></label>") +
      '<div class="erro" hidden></div><div class="botoes">' + (o.extra ? '<button type="button" class="bt ouro" data-extra>' + esc(o.extra.botao) + "</button>" : "") + '<button type="button" class="bt claro" data-x>Voltar</button><button class="bt ' + (o.ouro ? "ouro" : o.perigo ? "perigo" : "") + '">' + esc(o.botao) + "</button></div></form>";
    document.body.appendChild(fundo);
    var f = fundo.querySelector("form"), er = fundo.querySelector(".erro");
    var fecha = function () { fundo.remove(); };
    fundo.querySelector("[data-x]").onclick = fecha;
    // botão a mais (opcional): fecha esta janela e faz outra coisa
    if (o.extra) fundo.querySelector("[data-extra]").onclick = function () { fecha(); o.extra.fazer(); };
    fundo.onclick = function (e) { if (e.target === fundo) fecha(); };
    var primeiro = f.querySelector("textarea,input,select");
    if (primeiro) primeiro.focus();
    f.onsubmit = function (e) {
      e.preventDefault();
      var bt = f.querySelector("button:not([data-x]):not([data-extra])");
      bt.disabled = true;
      var valor = o.html ? f : (f.v.value || "").trim();
      // erro jogado na hora também aparece na janela (antes travava o botão)
      new Promise(function (ok) { ok(fazer(valor)); }).then(fecha).catch(function (err) { er.hidden = false; er.textContent = err.message; bt.disabled = false; });
    };
  }

  // ── Selos ──────────────────────────────────────────────────────────
  var COMO = {
    achadinho: { quem: "Dado à mão por qualquer pessoa do time", regras: ["Página completa e visível no app", "Nota 4 ou mais (ou parceiro novo)", "Uma frase curta do porquê: aparece no cartão do lugar"], passos: ["Abra a ficha do parceiro", "Toque em “Dar o selo”", "Escreva o porquê"] },
    indicacao: { quem: "A escolha do time, depois da visita da curadoria", regras: ["Nota 4,7 ou mais", "20 avaliações com QR nos últimos 12 meses", "Visita da curadoria com nota boa", "Vale 12 meses"], passos: ["Abra o convite pela ficha", "A curadoria agenda e visita", "O time aprova e o selo sai"] },
    respondeRapido: { quem: "Automático: o motor dá e tira sozinho", regras: ["Responde em até 15 minutos (mediana)", "Pelo menos 5 pedidos respondidos em 30 dias", "80% dos pedidos respondidos", "Pedido de madrugada conta a partir das 8h"], passos: [] },
  };
  function miniLugar(l) {
    var url = fotoDe(l);
    return '<a class="mini-lugar" href="#lugar/' + encodeURIComponent(l.id) + '"><span class="mf"' + (url ? ' style="background-image:url(&quot;' + esc(url) + '&quot;)"' : "") + ">" + (url ? "" : ic(ICONE_TIPO[l.tipo] || "i-lugar")) + '</span><span class="mt"><b>' + esc(l.nome) + "</b><small>" + esc(NOME_TIPO[l.tipo] || l.tipo || "") + (l.cidade ? " · " + esc(l.cidade) : "") + "</small></span>" + (l.fake ? '<span class="tag fake">Exemplo</span>' : l.nota != null ? '<span class="nota-ev">' + ic("i-estrela") + num(l.nota) + "</span>" : "") + "</a>";
  }
  function telaSelos() {
    carregando("selos");
    var ks = ["achadinho", "indicacao", "respondeRapido"];
    Promise.all(ks.map(function (s) { return api("GET", "/admin/borai/lugares?tamanho=200&ordem=nome&selo=" + s); }).concat([api("GET", "/admin/borai/lugares?tamanho=200&ordem=nota&fake=false")])).then(function (rs) {
      var reaisL = rs[3].itens;
      var cartaoSelo = function (k, r) {
        var c = COMO[k];
        var candidatos = k === "achadinho" ? reaisL.filter(function (l) { return l.apareceNoBorai && !l.notaBaixa && !(l.selos || []).some(function (s) { return s.selo === "achadinho"; }); }) : [];
        var regras = '<ul class="regras">' + c.regras.map(function (x) { return "<li>" + ic("i-check") + esc(x) + "</li>"; }).join("") + "</ul>";
        var passos = c.passos.length ? '<ol class="passos">' + c.passos.map(function (x, i) { return "<li><span>" + (i + 1) + "</span>" + esc(x) + "</li>"; }).join("") + "</ol>" : '<p class="sozinho">' + ic("i-raio") + "Ninguém dá nem tira à mão: o motor refaz a conta todo dia.</p>";
        var vazio = k === "respondeRapido" ? "Assim que um parceiro de verdade responder rápido por 30 dias, ele entra aqui sozinho." : k === "indicacao" ? "A primeira Indicação sai quando a curadoria visitar um parceiro com notas muito boas." : "Seja quem dá o primeiro: escolha um lugar que só se acha no Boraí.";
        var tem = r.itens.length ? '<div class="mini-lista">' + r.itens.map(miniLugar).join("") + "</div>" : '<p class="ninguem">' + esc(vazio) + "</p>";
        var sug = candidatos.length ? '<div class="sel-col"><h3>Já podem ganhar <span class="tag mare">' + candidatos.length + '</span></h3><div class="mini-lista">' + candidatos.slice(0, 6).map(miniLugar).join("") + "</div>" + (candidatos.length > 6 ? '<a class="mais-link" href="#usuarios/parceiros">Ver todos os ' + candidatos.length + "</a>" : "") + "</div>" : "";
        return '<section class="cartao selo-card" id="selo-' + k + '">' +
          '<header class="sel-topo m-' + k + '"><span class="disco grande">' + ic(SELO[k].ic) + '</span><div class="sel-nome"><h2>' + SELO[k].nome + "</h2><p>" + esc(SELO[k].desc) + '</p></div><div class="sel-quantos"><b>' + r.total + "</b><span>" + (r.total === 1 ? "lugar tem" : "lugares têm") + "</span></div></header>" +
          '<div class="sel-corpo"><div class="sel-col"><h3>Regra</h3>' + regras + "<h3>Como dar</h3>" + passos + '</div><div class="sel-col"><h3>Quem tem</h3>' + tem + "</div>" + sug + "</div></section>";
      };
      var podemGanhar = reaisL.filter(function (l) { return l.apareceNoBorai && !l.notaBaixa && !(l.selos || []).some(function (s) { return s.selo === "achadinho"; }); }).length;
      casca("selos", '<div class="cabeca"><div><h1>Selos</h1><p>Os selos que o viajante vê no app e a regra de cada um.</p></div></div>' +
        faixa(ks.map(function (k, i) { return [SELO[k].ic, SELO[k].nome, milhar(rs[i].total), rs[i].total === 1 ? "lugar tem" : "lugares têm", "", "#selo-" + k]; }).concat([["i-raio", "Podem ganhar o Achadinho", milhar(podemGanhar), "já aparecem no app e têm nota boa", podemGanhar ? "ouro" : "", "#selo-achadinho"]])) +
        '<nav class="chips sel-atalhos">' + ks.map(function (k, i) { return '<a class="chip" href="#selo-' + k + '">' + ic(SELO[k].ic) + SELO[k].nome + " <b>" + rs[i].total + "</b></a>"; }).join("") + "</nav>" +
        '<div class="selos-lista">' + ks.map(function (k, i) { return cartaoSelo(k, rs[i]); }).join("") + "</div>");
      app.querySelectorAll(".sel-atalhos a").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); document.querySelector(a.getAttribute("href")).scrollIntoView({ behavior: "smooth" }); }; });
    }).catch(function (e) { falhou("selos", e); });
  }

  // ── Indicação do time (convites) ───────────────────────────────────
  var ORDEM_CONVITE = ["convidado", "agendado", "visitado", "aprovado"];
  function telaIndicacao() {
    carregando("indicacao");
    Promise.all([api("GET", "/admin/borai/convites"), api("GET", "/admin/borai/time")]).then(function (rs) {
      var convites = rs[0].itens, time = rs[1].itens;
      estado.time = time;
      var contaEstado = function (e) { return convites.filter(function (c) { return c.estado === e; }).length; };
      var curadores = time.filter(function (m) { return m.ativo && (m.papel === "curador" || m.papel === "dono"); });
      var abertos = convites.filter(function (c) { return ["convidado", "agendado", "visitado"].indexOf(c.estado) >= 0; });
      var fechados = convites.filter(function (c) { return abertos.indexOf(c) < 0; });
      var cartao = function (c) {
        var i = ORDEM_CONVITE.indexOf(c.estado);
        var trilha = '<div class="trilha">' + ORDEM_CONVITE.map(function (_, j) { return '<span class="' + (j <= i ? "feito" : "") + '"></span>'; }).join("") + "</div>";
        var acoes = [];
        if (c.estado === "convidado" || c.estado === "agendado") acoes.push('<button class="bt claro mini" data-agendar="' + c.id + '">' + (c.estado === "agendado" ? "Remarcar visita" : "Agendar visita") + "</button>");
        if ((c.estado === "convidado" || c.estado === "agendado") && estado.eu.pode.visita) acoes.push('<button class="bt mini" data-visita="' + c.id + '">Registrar visita</button>');
        if (c.estado === "visitado") acoes.push('<button class="bt ouro mini" data-aprovar="' + c.id + '">Aprovar e dar o selo</button>', '<button class="bt perigo mini" data-recusar="' + c.id + '">Recusar</button>');
        if (c.estado !== "visitado" && abertos.indexOf(c) >= 0) acoes.push('<button class="bt perigo mini" data-cancelar="' + c.id + '">Cancelar</button>');
        var v = c.visita;
        return '<div class="cartao convite"><div class="tags">' + (c.fake ? '<span class="tag fake">FAKE</span>' : "") + '<span class="tag ' + (c.estado === "aprovado" ? "ok" : c.estado === "recusado" || c.estado === "cancelado" ? "ruim" : "mare") + '">' + esc(c.estado) + "</span></div>" +
          '<h3><a href="#lugar/' + encodeURIComponent(c.lugarId) + '">' + esc(c.lugarNome) + '</a></h3><div class="calmo pequeno">' + esc(c.cidade) + " · aberto por " + esc(quemDoTime(c.por).nome) + " em " + esc(data(c.criadoEm)) + "</div>" + (abertos.indexOf(c) >= 0 ? trilha : "") +
          (c.agendadoPara ? '<div class="pequeno">Visita: <b>' + esc(data(c.agendadoPara)) + "</b> com " + esc(quemDoTime(c.curador).nome) + "</div>" : "") +
          (v ? '<div class="pequeno">Notas da visita: estrutura ' + num(v.notas.estrutura) + " · atendimento " + num(v.notas.atendimento) + " · limpeza " + num(v.notas.limpeza) + " · experiência " + num(v.notas.experiencia) + " → <b>média " + num(v.media) + "</b>" + (v.observacao ? "<br>“" + esc(v.observacao) + "”" : "") + "</div>" : "") +
          (c.decisao ? '<div class="pequeno calmo">Decisão de ' + esc(quemDoTime(c.decisao.por).nome) + ": “" + esc(c.decisao.motivo) + "”</div>" : "") +
          (c.requisitosNaHora && !c.requisitosNaHora.ok && abertos.indexOf(c) >= 0 ? '<div class="pequeno calmo">Na abertura faltava: ' + c.requisitosNaHora.falta.map(esc).join("; ") + "</div>" : "") +
          (acoes.length ? '<div class="acoes">' + acoes.join("") + "</div>" : "") + "</div>";
      };
      casca("indicacao",
        '<div class="cabeca"><div><h1>Indicação do time Boraí</h1><p>Convidado → agendado → visitado → aprovado. O selo só sai depois da visita da curadoria.</p></div><a class="bt claro" href="#parceiros">Abrir convite pela ficha</a></div>' +
        faixa([
          ["i-balao", "Convidados", milhar(contaEstado("convidado")), "esperando agendar a visita"],
          ["i-guia", "Visita agendada", milhar(contaEstado("agendado")), "a curadoria vai até lá"],
          ["i-lupa", "Visitados", milhar(contaEstado("visitado")), "esperando a decisão do time", contaEstado("visitado") ? "ouro" : ""],
          ["i-selo", "Aprovados", milhar(contaEstado("aprovado")), "ganharam a Indicação"],
          ["i-alerta", "Recusados ou cancelados", milhar(contaEstado("recusado") + contaEstado("cancelado")), "ficam no histórico"],
        ]) +
        '<div class="secao"><h2>Abertos <span class="tag">' + abertos.length + "</span></h2>" + (abertos.length ? '<div class="grade g3">' + abertos.map(cartao).join("") + "</div>" : '<div class="cartao vazio"><b>Nenhum convite aberto</b>Abra pela ficha de um parceiro com notas muito boas.</div>') + "</div>" +
        (fechados.length ? '<div class="secao"><h2>Já decididos</h2><div class="grade g3">' + fechados.map(cartao).join("") + "</div></div>" : ""));
      var acha = function (id) { return convites.filter(function (c) { return c.id === id; })[0]; };
      app.querySelectorAll("[data-agendar]").forEach(function (b) {
        b.onclick = function () {
          var ops = curadores.map(function (m) { return '<option value="' + esc(m.email) + '">' + esc((m.nome || m.email) + " · " + (m.areaNome || PAPEL[m.papel] || m.papel)) + "</option>"; }).join("");
          pedir({ titulo: "Agendar a visita", texto: "Quem visita é da curadoria (ou o dono).", botao: "Agendar", html: '<label class="campo"><span>Dia</span><input type="date" name="data" required></label><label class="campo"><span>Quem visita</span><select name="curador">' + ops + "</select></label>" }, function (f) {
            return api("POST", "/admin/borai/convites/" + b.dataset.agendar + "/agendar", { data: f.data.value, curador: f.curador.value }).then(function () { avisar("Visita agendada."); telaIndicacao(); });
          });
        };
      });
      app.querySelectorAll("[data-visita]").forEach(function (b) {
        b.onclick = function () {
          var n = function (k, t) { return '<label class="campo"><span>' + t + '</span><input type="number" name="' + k + '" min="0" max="5" step="0.5" required></label>'; };
          pedir({ titulo: "Registrar a visita", texto: "Notas de 0 a 5. A observação para o parceiro vai para ele; a interna fica só com o time.", botao: "Registrar", html: '<div class="notas4">' + n("estrutura", "Estrutura") + n("atendimento", "Atendimento") + n("limpeza", "Limpeza") + n("experiencia", "Experiência") + '</div><label class="campo"><span>Observação interna</span><textarea name="obs" maxlength="1000"></textarea></label><label class="campo"><span>Para o parceiro</span><textarea name="obsP" maxlength="1000"></textarea></label>' }, function (f) {
            return api("POST", "/admin/borai/convites/" + b.dataset.visita + "/visita", { notas: { estrutura: +f.estrutura.value, atendimento: +f.atendimento.value, limpeza: +f.limpeza.value, experiencia: +f.experiencia.value }, observacao: f.obs.value, observacaoParceiro: f.obsP.value }).then(function () { avisar("Visita registrada."); telaIndicacao(); });
          });
        };
      });
      var decidir = function (sel, aprovado, titulo, botao, extra) {
        app.querySelectorAll(sel).forEach(function (b) {
          var id = b.getAttribute(sel.slice(1, -1));
          b.onclick = function () {
            pedir(Object.assign({ titulo: titulo + " · " + acha(id).lugarNome, texto: "Fica anotado no histórico, com o seu nome e a hora.", campo: "Motivo", botao: botao }, extra), function (m) {
              return api("POST", "/admin/borai/convites/" + id + "/decisao", aprovado === null ? { motivo: m } : { aprovado: aprovado, motivo: m }).then(function () { avisar(aprovado ? "Indicação aprovada: selo dado." : "Feito."); telaIndicacao(); });
            });
          };
        });
      };
      decidir("[data-aprovar]", true, "Aprovar a Indicação", "Aprovar e dar o selo", { ouro: true });
      decidir("[data-recusar]", false, "Recusar a Indicação", "Recusar", { perigo: true });
      decidir("[data-cancelar]", null, "Cancelar o convite", "Cancelar convite", { perigo: true });
    }).catch(function (e) { falhou("indicacao", e); });
  }

  // ── Seleções ───────────────────────────────────────────────────────
  function telaSelecoes() {
    carregando("selecoes");
    Promise.all([api("GET", "/admin/borai/selecoes"), api("GET", "/admin/borai/selecoes/candidatos")]).then(function (rs) {
      var aprovados = rs[0].itens, c = rs[1];
      var R = c.regras;
      var cand = c.candidatos.map(function (l) {
        return '<div class="cartao"><h3><a href="#lugar/' + encodeURIComponent(l.id) + '">' + esc(l.nome) + '</a></h3><div class="calmo pequeno">' + esc(NOME_TIPO[l.tipo]) + " · " + esc(l.cidade) + "</div><div style=\"margin:8px 0\">" + estrelas(l) + ' <span class="tag ok">' + l.requisitos.total + " avaliações no período</span></div>" +
          (estado.eu.pode.selos ? '<button class="bt ouro mini" data-entra="' + esc(l.id) + '">Colocar no guia</button>' : "") + "</div>";
      }).join("");
      var quase = c.quaseLa.map(function (l) {
        return '<li><span class="ponto"></span><div><div class="o-que"><a href="#lugar/' + encodeURIComponent(l.id) + '"><b>' + esc(l.nome) + "</b></a> · " + esc(l.cidade) + " · nota " + num(l.requisitos.media) + " com " + l.requisitos.total + '</div><div class="quando">Falta: ' + l.requisitos.falta.map(esc).join("; ") + "</div></div></li>";
      }).join("");
      casca("selecoes",
        '<div class="cabeca"><div><h1>Boraí Seleções</h1><p>O guia dos melhores, aprovado pelo time.</p></div></div>' +
        faixa([
          ["i-guia", "No guia", milhar(aprovados.length), "aprovados pelo time"],
          ["i-check", "Candidatos", milhar(c.candidatos.length), "já cumprem a regra", c.candidatos.length ? "ouro" : ""],
          ["i-raio", "Quase lá", milhar(c.quaseLa.length), "falta pouco para a regra"],
          ["i-estrela", "Nota mínima", num(R.notaMin), "com " + R.minAvaliacoes + " avaliações com QR"],
        ]) +
        '<div class="cartao numero ouro">' + ic("i-guia") + '<span class="rotulo">A regra</span><span class="det" style="font-size:15px;color:var(--texto)">Nota <b>' + num(R.notaMin) + " ou mais</b>, com pelo menos <b>" + R.minAvaliacoes + " avaliações com QR</b> nos últimos " + R.janelaMeses + " meses, " + Math.round(R.minBoas * 100) + "% delas com 4 ou 5 estrelas e nenhuma de 1 ou 2. Lugar de exemplo (fake) não entra.</span></div>" +
        '<div class="secao"><h2>No guia <span class="tag">' + aprovados.length + "</span></h2>" + (aprovados.length ? '<div class="lugares">' + aprovados.map(cartaoLugar).join("") + "</div>" : '<div class="cartao vazio"><b>O guia ainda está em branco</b>Os primeiros entram aqui assim que o time aprovar um candidato.</div>') + "</div>" +
        '<div class="secao"><h2>Candidatos <span class="tag">' + c.candidatos.length + "</span></h2>" + (cand ? '<div class="grade g3">' + cand + "</div>" : '<div class="cartao vazio"><b>Nenhum candidato agora</b>Ninguém chegou ainda às ' + R.minAvaliacoes + " avaliações com nota " + num(R.notaMin) + ".</div>") + "</div>" +
        (quase ? '<div class="secao cartao"><h2>Quase lá</h2><ul class="livro">' + quase + "</ul></div>" : ""));
      app.querySelectorAll("[data-entra]").forEach(function (b) {
        b.onclick = function () {
          pedir({ titulo: "Colocar no Boraí Seleções", texto: "Uma frase do porquê. Ela aparece no guia.", campo: "Frase", botao: "Colocar no guia", ouro: true }, function (frase) {
            return api("POST", "/admin/borai/selecoes", { lugarId: b.dataset.entra, frase: frase }).then(function () { avisar("Agora está no Boraí Seleções."); telaSelecoes(); });
          });
        };
      });
    }).catch(function (e) { falhou("selecoes", e); });
  }

  // ── Especiais ──────────────────────────────────────────────────────
  function telaEspeciais() {
    carregando("especiais");
    api("GET", "/admin/borai/especiais").then(function (r) {
      casca("especiais",
        '<div class="cabeca"><div><h1>Parceiros especiais</h1><p>Quem tem a Indicação do time ou está no Boraí Seleções.</p></div></div>' +
        faixa([
          ["i-coroa", "Especiais", milhar(r.itens.length), "aparecem em destaque no app", "ouro"],
          ["i-selo", "Com a Indicação do time", milhar(r.itens.filter(function (l) { return (l.selos || []).some(function (s) { return s.selo === "indicacao"; }); }).length), "visitados e aprovados", "", "#indicacao"],
          ["i-guia", "No Boraí Seleções", milhar((estado.resumo || {}).selecoes || 0), "no guia dos melhores", "", "#selecoes"],
        ]) +
        (r.itens.length ? '<div class="lugares">' + r.itens.map(cartaoLugar).join("") + "</div>" : '<div class="cartao vazio"><b>Nenhum especial ainda</b>O primeiro aparece quando um parceiro ganhar a Indicação do time ou entrar no Boraí Seleções.</div>'));
    }).catch(function (e) { falhou("especiais", e); });
  }

  // ── Time ───────────────────────────────────────────────────────────
  function telaTime() {
    carregando("time");
    api("GET", "/admin/borai/time").then(function (r) {
      var dono = estado.eu.pode.equipe;
      var areas = r.areas || {};
      var opAreas = function (atual) { return '<option value="">Escolha a área</option>' + Object.keys(areas).map(function (k) { return '<option value="' + k + '"' + (k === atual ? " selected" : "") + ">" + esc(areas[k]) + "</option>"; }).join(""); };
      var campos = function (m) {
        m = m || {};
        var eDono = m.papel === "dono";
        return '<label class="campo"><span>Nome</span><input name="nome" required minlength="2" maxlength="80" value="' + esc(m.nome || "") + '" placeholder="Nome e sobrenome"></label>' +
          '<div class="dois"><label class="campo"><span>E-mail pessoal (o da conta do app)</span><input type="email" name="email" required value="' + esc(m.email || "") + '"' + (m.email ? " readonly" : "") + ' placeholder="pessoa@gmail.com"></label>' +
          '<label class="campo"><span>E-mail no Boraí</span><input type="email" name="emailBorai" value="' + esc(m.emailBorai || "") + '" placeholder="pessoa@appborai.com"></label></div>' +
          (eDono ? "" : '<label class="campo"><span>Área no time</span><select name="area" required>' + opAreas(m.area) + "</select></label>") +
          '<p class="pequeno calmo" style="margin:-4px 0 14px">Ela entra no painel com a conta do app de qualquer um dos dois e-mails.' + (eDono ? "" : " Curadoria também registra as visitas da Indicação.") + "</p>";
      };
      var porArea = {};
      r.itens.forEach(function (m) { var k = m.ativo ? m.areaNome || "Time" : "Saíram do time"; (porArea[k] = porArea[k] || []).push(m); });
      var ordemAreas = Object.keys(porArea).sort(function (a, b) { return (a === "Fundador e CEO" ? -1 : b === "Fundador e CEO" ? 1 : a === "Saíram do time" ? 1 : b === "Saíram do time" ? -1 : a.localeCompare(b, "pt-BR")); });
      var pessoa = function (m) {
        var acoes = dono && m.ativo ? '<button class="bt claro mini" data-editar="' + esc(m.email) + '">Editar</button>' + (m.papel !== "dono" ? ' <button class="bt perigo mini" data-tira="' + esc(m.email) + '">Tirar</button>' : "") : "";
        return '<div class="pessoa ' + (m.papel === "dono" ? "dono" : "") + (m.ativo ? "" : " saiu") + '"><span class="av ' + (m.papel === "dono" ? "dono" : "") + '">' + inicial(primeiro(m.nome, m.email)) + '</span><div class="txt"><b>' + esc(m.nome || primeiro("", m.email)) + ' <span class="tag ' + (m.papel === "dono" ? "selo" : "mare") + '">' + esc(m.areaNome || PAPEL[m.papel]) + "</span></b>" +
          '<p class="emails">' + ic("i-gente") + esc(m.email) + (m.emailBorai ? " &nbsp; " + ic("i-coroa") + esc(m.emailBorai) : "") + "</p>" +
          "<p>" + (m.desde ? "No time desde " + esc(data(m.desde)) + (m.por && m.por !== "sistema" ? ", por " + esc(m.por) : "") : "Dono do Boraí") + (m.jaEntrou ? " · já entrou no painel" : " · ainda não entrou") + (m.ativo && m.papel !== "dono" ? (m.boasVindasVista ? " · viu os parabéns" : " · parabéns esperando") : "") + "</p></div>" + (acoes ? '<div class="acao">' + acoes + "</div>" : "") + "</div>";
      };
      var grupos = ordemAreas.map(function (a) { return '<div class="grupo-area"><h3>' + esc(a) + ' <span class="tag">' + porArea[a].length + "</span></h3>" + porArea[a].map(pessoa).join("") + "</div>"; }).join("");
      casca("time",
        '<div class="cabeca"><div><h1>Time</h1><p>Quem entra no painel, por área.</p></div></div>' +
        faixa([
          ["i-gente", "No time", milhar(r.itens.filter(function (m) { return m.ativo; }).length), "pessoas com acesso ao painel"],
          ["i-guia", "Áreas", milhar(ordemAreas.filter(function (a) { return a !== "Saíram do time"; }).length), "com gente hoje"],
          ["i-check", "Já entraram", milhar(r.itens.filter(function (m) { return m.ativo && m.jaEntrou; }).length), "usaram o painel pelo menos uma vez"],
          ["i-alerta", "Ainda não entraram", milhar(r.itens.filter(function (m) { return m.ativo && !m.jaEntrou; }).length), "chamadas, mas sem entrar"],
        ]) +
        '<div class="grade g-time"><div class="cartao"><h2 style="margin-bottom:12px">Quem está no time</h2>' + grupos + "</div>" +
        (dono ? '<form class="cartao" id="f-promover"><h2>Chamar uma pessoa para o time</h2><p class="calmo">Ela recebe uma mensagem de parabéns no app e no painel.</p>' + campos() +
          '<div class="erro" hidden></div><button class="bt ouro largo">Chamar para o time</button></form>' : '<div class="cartao"><h2>Chamar para o time</h2><p class="calmo">Só o dono coloca e tira gente do time.</p></div>') + "</div>");
      var corpo = function (f) { return { nome: f.nome.value, email: f.email.value, emailBorai: f.emailBorai.value, area: f.area ? f.area.value : undefined }; };
      var f = document.getElementById("f-promover");
      if (f) f.onsubmit = function (e) {
        e.preventDefault();
        var er = f.querySelector(".erro");
        api("POST", "/admin/borai/time", corpo(f)).then(function () { avisar("Pronto! Os parabéns já estão esperando no app."); telaTime(); }).catch(function (err) { er.hidden = false; er.textContent = err.message; });
      };
      app.querySelectorAll("[data-editar]").forEach(function (b) {
        b.onclick = function () {
          var m = r.itens.filter(function (x) { return x.email === b.dataset.editar; })[0];
          pedir({ titulo: "Editar " + (m.nome || m.email), texto: m.papel === "dono" ? "Seu nome e o seu e-mail no Boraí." : "Mudar a área para Curadoria (ou sair dela) pede uma nova entrada no painel.", botao: "Salvar", html: campos(m) }, function (fj) {
            return api("POST", "/admin/borai/time", corpo(fj)).then(function () { avisar("Dados salvos."); telaTime(); });
          });
        };
      });
      app.querySelectorAll("[data-tira]").forEach(function (b) {
        b.onclick = function () {
          pedir({ titulo: "Tirar " + b.dataset.tira + " do time", texto: "O acesso ao painel cai na hora. A conta do app continua a mesma.", campo: "Motivo", botao: "Tirar do time", perigo: true }, function (m) {
            return api("DELETE", "/admin/borai/time/" + encodeURIComponent(b.dataset.tira), { motivo: m }).then(function () { avisar("Saiu do time."); telaTime(); });
          });
        };
      });
    }).catch(function (e) { falhou("time", e); });
  }

  // ── Histórico ──────────────────────────────────────────────────────
  var GRUPO_DA_ACAO = [
    [/^selo_/, "selos", "Selos", "i-joia"], [/^convite_/, "indicacao", "Indicação", "i-selo"], [/^selecoes_/, "selecoes", "Seleções", "i-guia"],
    [/^time_/, "time", "Time", "i-gente"], [/^(recado|aviso_geral)/, "recados", "Recados", "i-enviar"], [/^conversa/, "conversas", "Conversas", "i-balao"],
    [/^chegadas_/, "chegadas", "Chegadas", "i-carro"], [/./, "parceiros", "Parceiros", "i-lugar"],
  ];
  function grupoDaAcao(acao) { for (var i = 0; i < GRUPO_DA_ACAO.length; i++) if (GRUPO_DA_ACAO[i][0].test(acao || "")) return GRUPO_DA_ACAO[i]; return GRUPO_DA_ACAO[GRUPO_DA_ACAO.length - 1]; }
  function fichaDoLivro(x) {
    var g = grupoDaAcao(x.acao), q = quemDoTime(x.por);
    var alvo = x.lugarNome ? (x.lugarId ? '<a href="#lugar/' + encodeURIComponent(x.lugarId) + '">' + esc(x.lugarNome) + "</a>" : esc(x.lugarNome)) : esc(x.alvo || "");
    var selo = x.selo ? " <b>" + esc((SELO[x.selo] || {}).nome || x.selo) + "</b> " + (x.acao === "selo_dado" ? "a" : "de") + " " : " ";
    var cls = /dado|entrou|aprovado/.test(x.acao) ? "ok" : /tirado|saiu|recusado|cancelado|excluidas/.test(x.acao) ? "ruim" : "";
    return '<li class="hl ' + cls + '"><span class="hl-ic">' + ic(g[3]) + '</span><div class="hl-txt"><div><b>' + esc(q.nome) + "</b> " + esc(ACAO[x.acao] || x.acao) + selo + alvo + (x.area ? " (" + esc(x.area) + ")" : "") + "</div>" +
      (x.motivo ? '<p class="hl-motivo">“' + esc(x.motivo) + "”</p>" : "") +
      '<small>' + esc(q.area || "") + (q.area ? " · " : "") + esc(g[2]) + '</small></div><span class="ev-hora">' + horaDeBrasilia(x.em) + "</span></li>";
  }
  function telaHistorico() {
    carregando("historico");
    var filtro = { grupo: "", quem: "", q: "" };
    Promise.all([api("GET", "/admin/borai/historico?tamanho=500"), comTime()]).then(function (rr) {
      var r = rr[0], itens = r.itens || [];
      var hoje = diaDeBrasilia(new Date().toISOString()), semana = diaDeBrasilia(new Date(Date.now() - 6 * 864e5).toISOString());
      var pessoas = {};
      itens.forEach(function (x) { if (x.por && x.por !== "sistema") pessoas[x.por] = 1; });
      var cont = {};
      itens.forEach(function (x) { var g = grupoDaAcao(x.acao)[1]; cont[g] = (cont[g] || 0) + 1; });
      var chips = '<button type="button" class="chip ativo" data-g="">Tudo <small>' + milhar(itens.length) + "</small></button>" +
        GRUPO_DA_ACAO.filter(function (g) { return cont[g[1]] && (g[1] !== "conversas" || CONVERSAS_NO_AR); }).map(function (g) { return '<button type="button" class="chip" data-g="' + g[1] + '">' + g[2] + " <small>" + milhar(cont[g[1]]) + "</small></button>"; }).join("");
      var quem = Object.keys(pessoas).map(function (e) { return [e, quemDoTime(e).nome]; }).sort(function (a, b) { return a[1].localeCompare(b[1], "pt-BR"); });
      casca("historico",
        '<div class="cabeca"><div><h1>Histórico</h1><p>Tudo o que o time fez, com quem e quando. Nada se apaga.</p></div></div>' +
        faixa([
          ["i-livro", "Ações guardadas", milhar(r.total || itens.length), itens.length < (r.total || 0) ? "aqui as " + milhar(itens.length) + " mais recentes" : "desde o primeiro dia"],
          ["i-raio", "Hoje", milhar(itens.filter(function (x) { return diaDeBrasilia(x.em) === hoje; }).length), "ações do time hoje"],
          ["i-check", "Nos últimos 7 dias", milhar(itens.filter(function (x) { return diaDeBrasilia(x.em) >= semana; }).length), "ações na semana"],
          ["i-gente", "Pessoas que agiram", milhar(quem.length), "do time, fora o sistema"],
        ]) +
        '<div class="secao livro-envios"><div class="le-topo"><h2>O que o time fez</h2><span class="le-trava">' + ic("i-livro") + "Fica guardado: não se edita nem se apaga</span></div>" +
        '<div class="le-filtros hl-filtros"><label class="campo le-busca"><span class="sr">Buscar</span>' + ic("i-lupa") + '<input id="hl-q" type="search" placeholder="Buscar no histórico"></label>' +
        '<label class="campo"><span class="sr">Quem fez</span><select id="hl-quem"><option value="">Quem fez: todos</option>' + quem.map(function (p) { return '<option value="' + esc(p[0]) + '">' + esc(p[1]) + "</option>"; }).join("") + '<option value="sistema">Sistema</option></select></label></div>' +
        '<div class="chips le-chips">' + chips + "</div><div id=\"hl-lista\"></div></div>");
      var lista = document.getElementById("hl-lista");
      var sem = function (t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
      var desenhar = function () {
        var b = sem(filtro.q);
        var vis = itens.filter(function (x) {
          if (filtro.grupo && grupoDaAcao(x.acao)[1] !== filtro.grupo) return false;
          if (filtro.quem && x.por !== filtro.quem) return false;
          if (b && ![quemDoTime(x.por).nome, ACAO[x.acao] || x.acao, x.lugarNome, x.alvo, x.motivo].some(function (v) { return sem(v).indexOf(b) >= 0; })) return false;
          return true;
        });
        if (!vis.length) { lista.innerHTML = '<div class="vazio"><b>' + (itens.length ? "Nada com esse filtro" : "Nada ainda") + "</b>" + (itens.length ? "Tente outra palavra ou tire um filtro." : "A primeira ação do time aparece aqui.") + "</div>"; return; }
        var dias = [], atual = null;
        vis.forEach(function (x) { var d = diaDeBrasilia(x.em); if (!atual || atual.dia !== d) dias.push((atual = { dia: d, itens: [] })); atual.itens.push(x); });
        lista.innerHTML = dias.map(function (g) { return '<section class="le-dia"><h3>' + esc(nomeDoDia(g.dia)) + " <small>" + g.itens.length + (g.itens.length === 1 ? " ação" : " ações") + '</small></h3><ul class="hl-lista">' + g.itens.map(fichaDoLivro).join("") + "</ul></section>"; }).join("");
      };
      desenhar();
      var espera = null;
      document.getElementById("hl-q").oninput = function (e) { clearTimeout(espera); espera = setTimeout(function () { filtro.q = e.target.value.trim(); desenhar(); }, 200); };
      document.getElementById("hl-quem").onchange = function (e) { filtro.quem = e.target.value; desenhar(); };
      app.querySelectorAll(".le-chips .chip").forEach(function (c) {
        c.onclick = function () { app.querySelectorAll(".le-chips .chip").forEach(function (o) { o.classList.toggle("ativo", o === c); }); filtro.grupo = c.dataset.g; desenhar(); };
      });
    }).catch(function (e) { falhou("historico", e); });
  }

  // ── boas-vindas ────────────────────────────────────────────────────
  function boasVindas() {
    var b = estado.eu && estado.eu.boasVindas;
    if (!b || document.querySelector(".parabens")) return;
    var cores = ["#F6BF4F", "#0A6E8C", "#E9A23B", "#5BB4CF", "#DC8F22"];
    var confete = "";
    for (var i = 0; i < 36; i++) confete += '<i style="left:' + Math.random() * 100 + "%;background:" + cores[i % cores.length] + ";animation-delay:" + (Math.random() * 0.9).toFixed(2) + "s;transform:rotate(" + Math.round(Math.random() * 180) + 'deg)"></i>';
    var fundo = document.createElement("div");
    fundo.className = "fundo-janela";
    fundo.innerHTML = '<div class="janela parabens" role="dialog" aria-modal="true"><div class="confete">' + confete + '</div><div class="medalha">' + ic(b.tipo === "dono" ? "i-coroa" : "i-selo") + "</div><h2>" + esc(b.titulo) + '</h2><div class="texto">' + esc(b.texto) + '</div><button class="bt ouro largo" type="button"><span>Bor<b>aí</b>!</span></button></div>';
    document.body.appendChild(fundo);
    fundo.querySelector("button").onclick = function () {
      fundo.remove();
      estado.eu.boasVindas = null;
      api("POST", "/admin/borai/boas-vindas/vista").catch(function () {});
    };
  }

  // ── Central Boraí ──────────────────────────────────────────────────
  var central = { globo: null, timer: null, vistos: null, filtro: "", dados: null };
  var EVENTO = {
    reserva: { ic: "i-guia", cor: "mare", rotulo: "Reserva" },
    borai: { ic: "i-raio", cor: "sol", rotulo: "Boraí!" },
    chegada: { ic: "i-check", cor: "certo", rotulo: "Chegou" },
    comentario: { ic: "i-estrela", cor: "sol", rotulo: "Comentário" },
    desconto: { ic: "i-moeda", cor: "certo", rotulo: "Desconto" },
    parceiro: { ic: "i-lugar", cor: "mare", rotulo: "Parceiro novo" },
  };
  var FILTRO_FEED = [["", "Tudo"], ["reserva", "Reservas"], ["comentario", "Comentários"], ["chegada", "Chegadas"], ["desconto", "Descontos"]];
  function milhar(n) { return Number(n || 0).toLocaleString("pt-BR"); }
  /** "1 pessoa", "2 pessoas" */
  function qtd(n, um, varios) { return milhar(n) + " " + (Number(n) === 1 ? um : varios); }
  function haQuanto(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return "agora";
    if (s < 3600) return "há " + Math.floor(s / 60) + " min";
    if (s < 86400) return "há " + Math.floor(s / 3600) + " h";
    if (s < 172800) return "ontem";
    return data(iso);
  }
  function fraseDoEvento(e) {
    var onde = "<b>" + esc(e.lugar) + "</b>" + (e.cidade ? " · " + esc(e.cidade) : "");
    if (e.tipo === "reserva") return "Nova reserva em " + onde + (e.pessoas ? ' <span class="calmo">para ' + e.pessoas + (e.pessoas > 1 ? " pessoas" : " pessoa") + "</span>" : "");
    if (e.tipo === "borai") return "Boraí! para " + onde;
    if (e.tipo === "chegada") return "Chegaram em " + onde + ' <span class="calmo">com o QR lido</span>';
    if (e.tipo === "comentario") return '<span class="nota-ev">' + ic("i-estrela") + num(e.nota) + "</span> em " + onde + (e.texto ? '<span class="citacao">“' + esc(e.texto) + "”</span>" : "");
    if (e.tipo === "desconto") return "Desconto usado em " + onde;
    if (e.tipo === "parceiro") return onde + " entrou no Boraí";
    return onde;
  }
  function chaveDoEvento(e) { return e.tipo + "|" + e.em + "|" + e.lugarId; }
  function contar(el, alvo, fmt) {
    if (!el) return;
    var de = Number(el.dataset.v || 0);
    el.dataset.v = alvo;
    if (de === alvo || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = fmt(alvo); return; }
    var t0 = performance.now(), dur = 900;
    (function passo(t) {
      var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      el.textContent = fmt(Math.round(de + (alvo - de) * e));
      if (k < 1) requestAnimationFrame(passo);
    })(t0);
  }
  // zoom até a rua: o planeta passa para o mapa de ruas (js/mapa.js), que só carrega quando abre
  function abrirMapa(centro) {
    var caixa = document.getElementById("c-mapa-caixa");
    if (!caixa || !window.BoraiMapa) return;
    if (central.mapa) { if (centro) central.mapa.ir(centro.lat, centro.lng, 7); caixa.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    caixa.hidden = false;
    caixa.innerHTML = '<div class="mp-carregando">Abrindo o mapa…</div>';
    caixa.scrollIntoView({ behavior: "smooth", block: "start" });
    api("GET", "/admin/borai/mapa").then(function (d) {
      central.mapa = window.BoraiMapa(caixa, d, {
        centro: centro || { lat: -22.9, lng: -46.4 },
        zoom: 7,
        // cartão do mapa: conversa e promoção pelo mesmo caminho dos recados da ficha
        api: api,
        balao: balao,
        avisar: avisar,
        haQuanto: haQuanto,
        fotoDe: fotoDe,
        aoVoltar: function () {
          if (central.mapa) central.mapa.fechar();
          central.mapa = null;
          caixa.hidden = true;
          document.querySelector(".central-topo").scrollIntoView({ behavior: "smooth", block: "start" });
        },
      });
    }).catch(function (e) { caixa.innerHTML = '<div class="mp-carregando">' + esc(e.message) + "</div>"; });
  }
  function feedHtml(limite) {
    var c = central.dados;
    var itens = c.aoVivo.filter(function (e) { return !central.filtro || e.tipo === central.filtro; }).slice(0, limite || 14);
    if (!itens.length) return '<li class="feed-vazio">' + ic("i-balao") + "<div><b>Tudo calmo por enquanto</b>Assim que alguém reservar, chegar ou comentar, aparece aqui na hora.</div></li>";
    return itens.map(function (e) {
      var k = chaveDoEvento(e), novo = central.vistos && !central.vistos[k];
      var t = EVENTO[e.tipo] || EVENTO.parceiro;
      return '<li class="ev ' + (novo ? "novo" : "") + (e.lugarId ? " clica" : "") + '"' + (e.lugarId ? ' data-ir="#lugar/' + encodeURIComponent(e.lugarId) + '"' : "") + '><span class="ev-ic ' + t.cor + '">' + ic(t.ic) + '</span><div class="ev-txt"><div>' + fraseDoEvento(e) + '</div><small>' + esc(t.rotulo) + " · " + haQuanto(e.em) + "</small></div>" +
        (e.lugarId ? '<a class="ev-ir" href="#lugar/' + encodeURIComponent(e.lugarId) + '" title="Abrir a ficha">' + ic("i-voltar") + "</a>" : "") + "</li>";
    }).join("");
  }
  function pintarCentral() {
    var c = central.dados, p = c.placar, im = c.impacto, h = c.hoje;
    contar(document.getElementById("cp-parceiros"), p.parceiros, milhar);
    contar(document.getElementById("cp-viajantes"), p.viajantes, milhar);
    // número grande: de 10.000 para cima a letra diminui para caber até 999.999 no celular
    [["cp-viajantes", p.viajantes], ["cp-parceiros", p.parceiros]].forEach(function (v) { var el = document.getElementById(v[0]); el.classList.toggle("longo", v[1] >= 10000); el.classList.toggle("enorme", v[1] >= 100000); });
    contar(document.getElementById("cp-time"), p.time, milhar);
    contar(document.getElementById("cp-total"), p.total, milhar);
    contar(document.getElementById("ci-parceiros"), im.parceirosAjudados, milhar);
    contar(document.getElementById("ci-pessoas"), im.pessoasForaDaRotina, milhar);
    contar(document.getElementById("ci-momentos"), im.momentos, milhar);
    var det = document.getElementById("cp-parceiros-det");
    det.textContent = p.parceirosNoApp ? milhar(p.parceirosNoApp) + (p.parceirosNoApp === 1 ? " parceiro aparece no app" : " parceiros aparecem no app") : "";
    det.hidden = !p.parceirosNoApp;
    document.getElementById("cp-total-rot").textContent = p.total === 1 ? "pessoa no Boraí" : "pessoas diferentes" + (p.ambos ? " (" + p.ambos + (p.ambos === 1 ? " viaja e é parceiro)" : " viajam e são parceiros)") : "");
    var novos = function (n) {
      if (!n) return "";
      var t = [];
      if (n.hoje) t.push("+" + milhar(n.hoje) + " hoje");
      if (n.semana > (n.hoje || 0)) t.push("+" + milhar(n.semana) + " nesta semana");
      return t.join(" · ");
    };
    document.getElementById("cp-viajantes-novos").textContent = novos(p.novos && p.novos.viajantes);
    document.getElementById("cp-parceiros-novos").textContent = novos(p.novos && p.novos.parceiros);
    document.getElementById("ci-momentos-det").textContent = milhar(im.estadias) + (im.estadias === 1 ? " estadia" : " estadias") + " · " + milhar(im.avaliacoes) + " avaliações · " + reais(im.movimentoBRL) + " em experiências";
    document.getElementById("c-legenda").innerHTML = '<span><i class="pt"></i>' + (function (n) { return n + (n === 1 ? " lugar com parceiro" : " lugares com parceiro"); })(c.pontos.filter(function (x) { return x.reais; }).length) + "</span><span><i class=\"pt fraco\"></i>" + c.cidades + " cidades no mapa</span>";
    document.getElementById("c-hora").textContent = dataHora(c.em);
    document.getElementById("c-hoje").innerHTML =
      '<h2>Últimas 24 horas</h2><div class="hoje-grade">' +
      '<div><b>' + milhar(h.pedidos) + "</b><span>pedidos e reservas</span></div>" +
      '<div><b>' + milhar(h.idas) + "</b><span>chegadas com QR</span></div>" +
      '<div><b>' + milhar(h.avaliacoes) + "</b><span>comentários</span></div>" +
      '<div><b>' + milhar(p.fakes) + "</b><span>lugares de exemplo no app</span></div></div>";
    document.getElementById("c-feed").innerHTML = feedHtml();
    central.vistos = {};
    c.aoVivo.forEach(function (e) { central.vistos[chaveDoEvento(e)] = 1; });
    if (central.globo) central.globo.pontos(c.pontos);
  }
  function telaCentral() {
    clearInterval(central.timer);
    central.vistos = null;
    if (central.mapa) { central.mapa.fechar(); central.mapa = null; }
    carregando("central");
    api("GET", "/admin/borai/central").then(function (c) {
      central.dados = c;
      var filtros = FILTRO_FEED.map(function (f) { return '<button type="button" class="chip ' + (central.filtro === f[0] ? "ativo" : "") + '" data-feed="' + f[0] + '">' + f[1] + "</button>"; }).join("");
      casca("central",
        '<section class="central-topo">' +
        '<div class="ct-esq">' +
        '<div class="ct-cabeca"><span class="ao-vivo"><i></i>Ao vivo</span><h1>Central Boraí</h1><p>O Boraí no mundo, agora. <span id="c-hora"></span></p></div>' +
        // contador grande, ao vivo: viajantes e parceiros lado a lado; embaixo, só o que não repete número
        '<div class="contador">' +
        '<a class="ctd" href="#usuarios/viajantes"><span class="ctd-rot">' + ic("i-gente") + 'Viajantes</span><b id="cp-viajantes">0</b><small class="ctd-novos" id="cp-viajantes-novos"></small></a>' +
        '<a class="ctd ouro" href="#usuarios/parceiros"><span class="ctd-rot">' + ic("i-lugar") + 'Parceiros</span><b id="cp-parceiros">0</b><small class="ctd-novos" id="cp-parceiros-novos"></small></a>' +
        "</div>" +
        '<div class="ctd-pe"><span id="cp-parceiros-det"></span><span><b id="cp-total">0</b> <i id="cp-total-rot">pessoas diferentes</i></span><span><b id="cp-time">0</b> no time</span><a href="#usuarios/todos">Ver a lista →</a></div>' +
        '<div class="impacto">' +
        '<a class="imp" href="#usuarios/parceiros?ajudado=sim"><b id="ci-parceiros">0</b><span>parceiros que já ajudamos</span><small>receberam clientes pelo Boraí</small><i class="ver">Ver quem →</i></a>' +
        '<a class="imp" href="#usuarios/viajantes?foram=sim"><b id="ci-pessoas">0</b><span>pessoas que saíram da rotina</span><small>foram a algum lugar com o Boraí</small><i class="ver">Ver quem →</i></a>' +
        '<a class="imp" href="#momentos"><b id="ci-momentos">0</b><span>férias e momentos de vida incríveis</span><small id="ci-momentos-det"></small><i class="ver">Ver os momentos →</i></a>' +
        "</div></div>" +
        '<div class="ct-globo"><canvas id="c-globo" aria-label="Globo com os lugares do Boraí"></canvas><div class="globo-dica" id="c-dica" hidden></div>' +
        '<div class="globo-zoom"><button type="button" id="c-mais" aria-label="Aproximar">+</button><button type="button" id="c-menos" aria-label="Afastar">−</button></div>' +
        '<div class="globo-pe"><div class="globo-legenda" id="c-legenda"></div><div class="globo-bts"><button type="button" class="bt mini vidro" id="c-brasil">' + ic("i-lugar") + 'Ver o Brasil</button><button type="button" class="bt mini vidro ouro" id="c-mapa">' + ic("i-lupa") + 'Ver as ruas</button></div></div><p class="globo-dica-zoom">Role, faça pinça ou use + para chegar até a rua.</p></div>' +
        "</section>" +
        '<section class="mapa-cheio" id="c-mapa-caixa" hidden></section>' +
        '<div class="central-baixo">' +
        '<div class="cartao feed"><div class="feed-topo"><div><h2>Agora no Boraí</h2><p class="calmo pequeno">Pedidos, reservas, chegadas e comentários, na hora em que acontecem. Sem o nome de quem viaja. <a href="#momentos?tipo=">Ver tudo →</a></p></div><div class="chips">' + filtros + "</div></div><ul id=\"c-feed\" class=\"feed-lista\"></ul></div>" +
        '<div class="central-lado"><div class="cartao hoje" id="c-hoje"></div>' +
        '<a class="cartao recado-todos" href="#avisos"><span class="rt-ic">' + ic("i-enviar") + '</span><div><b>Mandar um recado para todos</b><small>Para os parceiros, os viajantes ou todo mundo de uma vez.</small></div></a></div>' +
        "</div>");
      var cv = document.getElementById("c-globo"), dica = document.getElementById("c-dica");
      central.globo = window.BoraiGlobo ? window.BoraiGlobo(cv, function (p, x, y) {
        if (!p) { dica.hidden = true; return; }
        dica.hidden = false;
        dica.style.left = x + "px";
        dica.style.top = y + "px";
        dica.innerHTML = "<b>" + esc(p.cidade || "Boraí") + "</b>" + (p.reais ? p.reais + (p.reais > 1 ? " parceiros" : " parceiro") : "") + (p.reais && p.fakes ? " · " : "") + (p.fakes ? p.fakes + " de exemplo" : "");
      }, function (c) { abrirMapa(c); }) : null;
      document.getElementById("c-brasil").onclick = function () { if (central.globo) central.globo.brasil(); };
      document.getElementById("c-mais").onclick = function () { if (central.globo) central.globo.mais(); };
      document.getElementById("c-menos").onclick = function () { if (central.globo) central.globo.menos(); };
      document.getElementById("c-mapa").onclick = function () { abrirMapa(null); };
      app.querySelectorAll("[data-feed]").forEach(function (b) {
        b.onclick = function () {
          central.filtro = b.dataset.feed;
          app.querySelectorAll("[data-feed]").forEach(function (x) { x.classList.toggle("ativo", x === b); });
          document.getElementById("c-feed").innerHTML = feedHtml();
        };
      });
      pintarCentral();
      central.timer = setInterval(function () {
        if (location.hash !== "#central") { clearInterval(central.timer); return; }
        if (document.hidden) return;
        api("GET", "/admin/borai/central").then(function (n) { central.dados = n; pintarCentral(); }).catch(function () {});
      }, 15000);
    }).catch(function (e) { falhou("central", e); });
  }

  // ── Recado para todos ──────────────────────────────────────────────
  var PUBLICO = {
    parceiros: { ic: "i-lugar", nome: "Todos os parceiros", onde: "no app parceiro" },
    viajantes: { ic: "i-gente", nome: "Todos os viajantes", onde: "no app Boraí" },
    todos: { ic: "i-coroa", nome: "Todo mundo", onde: "nos dois apps" },
  };
  // ── Enviados x chegadas: pistas para o time olhar, nunca acusação; nada sai sem clique ──
  var chg = { dias: 30, mes: "" };
  function pct(x) { return x == null ? "—" : Math.round(x * 100) + "%"; }
  function qsChegadas() { return chg.mes ? "mes=" + chg.mes : "dias=" + chg.dias; }
  function nomeDoPeriodo(p) {
    if (p.mes) { var t = new Date(p.mes + "-15T12:00:00-03:00").toLocaleDateString("pt-BR", { month: "long", year: "numeric" }); return t.charAt(0).toUpperCase() + t.slice(1); }
    return "Últimos " + p.dias + " dias";
  }
  function controlesDoPeriodo() {
    var meses = [];
    var d = new Date();
    for (var i = 0; i < 6; i++) {
      var m = new Date(d.getFullYear(), d.getMonth() - i, 15);
      var v = m.getFullYear() + "-" + String(m.getMonth() + 1).padStart(2, "0");
      var t = m.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
      meses.push('<option value="' + v + '"' + (chg.mes === v ? " selected" : "") + ">" + t.charAt(0).toUpperCase() + t.slice(1) + "</option>");
    }
    return '<div class="chg-periodo">' + [7, 30, 90].map(function (n) { return '<button type="button" class="pilula' + (!chg.mes && chg.dias === n ? " ativo" : "") + '" data-dias="' + n + '">' + n + " dias</button>"; }).join("") +
      '<label class="campo"><span class="sr">Mês</span><select id="chg-mes"><option value="">Um mês…</option>' + meses.join("") + "</select></label></div>";
  }
  function ligarPeriodo(refazer) {
    app.querySelectorAll("[data-dias]").forEach(function (bt) { bt.onclick = function () { chg.dias = Number(bt.dataset.dias); chg.mes = ""; refazer(); }; });
    var s = document.getElementById("chg-mes");
    if (s) s.onchange = function () { if (s.value) { chg.mes = s.value; refazer(); } };
  }
  function barraDasDevidas(c) {
    if (!c.devidas) return '<div class="chg-barra vazia"><span>Nenhuma visita passou do dia ainda</span></div>';
    var w = function (n) { return (n / c.devidas * 100).toFixed(1) + "%"; };
    return '<div class="chg-barra" role="img" aria-label="' + c.qrLido + " com QR lido, " + c.semLeitura + " sem leitura, " + c.faltou + (c.faltou === 1 ? " falta" : " faltas") + '">' +
      (c.qrLido ? '<i class="lido" style="width:' + w(c.qrLido) + '"></i>' : "") + (c.semLeitura ? '<i class="sem" style="width:' + w(c.semLeitura) + '"></i>' : "") + (c.faltou ? '<i class="faltou" style="width:' + w(c.faltou) + '"></i>' : "") + "</div>";
  }
  function numerosDaVisita(c) {
    var n = function (v, r, cls) { return '<span class="chg-n' + (cls ? " " + cls : "") + '"><b>' + milhar(v) + "</b>" + r + "</span>"; };
    var pl = function (v, um, varios) { return v === 1 ? um : varios; };
    var canc = c.cancelados + c.recusados;
    return '<div class="chg-nums">' + n(c.enviados, pl(c.enviados, "enviado", "enviados")) + n(c.confirmados, pl(c.confirmados, "confirmado", "confirmados")) + n(canc, pl(canc, "cancelado ou recusado", "cancelados ou recusados")) + n(c.semResposta + c.emConversa, "sem resposta") + n(c.aAcontecer, "a acontecer") + n(c.qrLido, "QR lido", "lido") + n(c.semLeitura, "sem leitura", c.semLeitura ? "sem" : "") + (c.faltou ? n(c.faltou, pl(c.faltou, "falta marcada", "faltas marcadas")) : "") + "</div>";
  }
  function telaChegadas() {
    carregando("chegadas");
    api("GET", "/admin/borai/chegadas?" + qsChegadas()).then(function (r) {
      var g = r.geral, t = g.total;
      var resumo = faixa([
        ["i-enviar", "Enviados pelo Boraí", milhar(t.enviados), qtd(t.pessoasEnviadas, "pessoa", "pessoas") + " · " + qtd(g.reservas.enviados, "reserva", "reservas") + " e " + milhar(g.borai.enviados) + " Boraí!"],
        ["i-guia", "Já deviam ter acontecido", milhar(t.devidas), milhar(t.aAcontecer) + " ainda vão acontecer"],
        ["i-check", "Chegadas com QR lido", pct(g.taxas && g.taxas.qrLido), qtd(t.qrLido, "visita", "visitas") + " · " + qtd(t.pessoasQr, "pessoa", "pessoas"), "lido"],
        ["i-alerta", "Sem leitura do QR", pct(g.taxas && g.taxas.semLeitura), (t.semLeitura === 1 ? "1 visita passou" : milhar(t.semLeitura) + " visitas passaram") + " do dia sem o QR", "ouro"],
      ]);
      // parceiro sem nenhum envio no período não ocupa um cartão: todos numa linha no fim
      var comEnvio = r.itens.filter(function (x) { return x.total.enviados > 0; });
      var semEnvio = r.itens.filter(function (x) { return !x.total.enviados; });
      var linhaSemEnvio = semEnvio.length ? '<li class="chg-sem-envio">' + ic("i-lugar") + "<span><b>" + milhar(semEnvio.length) + (semEnvio.length === 1 ? " parceiro sem envio" : " parceiros sem envio") + " no período:</b> " +
        semEnvio.map(function (x) { return '<a href="#chegadas/' + encodeURIComponent(x.id) + '">' + esc(x.nome) + "</a>"; }).join(", ") + "</span></li>" : "";
      var linhas = comEnvio.length ? comEnvio.map(function (x) {
        var c = x.total;
        var comp = x.poucosDados ? '<span class="tag">Poucos dados</span>' : '<span class="chg-comp"><b>' + pct(x.taxas.semLeitura) + "</b> sem leitura" + (x.media ? " · média do tipo " + pct(x.media.semLeitura) : "") + "</span>";
        var caso = x.caso && x.caso.aberto ? '<span class="tag sol">Caso aberto</span>' : x.caso ? '<span class="tag">Caso fechado</span>' : "";
        var sep = '<div class="chg-sep"><span>Reservas: ' + qtd(x.reservas.enviados, "enviada", "enviadas") + ", " + milhar(x.reservas.qrLido) + " com QR</span><span>Boraí!: " + qtd(x.borai.enviados, "enviado", "enviados") + ", " + milhar(x.borai.qrLido) + " com QR</span></div>";
        return '<li class="cartao chg-linha' + (!x.poucosDados && x.atencao > 0.1 ? " atencao" : "") + '"><div class="chg-cab"><div><a class="chg-nome" href="#chegadas/' + encodeURIComponent(x.id) + '">' + esc(x.nome) + "</a><small>" + esc([x.cidade, x.tipo].filter(Boolean).join(" · ")) + "</small></div><div class=\"chg-tags\">" + caso + comp + "</div></div>" +
          barraDasDevidas(c) + numerosDaVisita(c) + sep +
          (x.pistas.length ? '<ul class="chg-pistas">' + x.pistas.map(function (p) { return "<li>" + ic("i-alerta") + "<span>" + esc(p) + "</span></li>"; }).join("") + "</ul>" : "") +
          '<div class="chg-acoes"><a class="bt claro" href="#chegadas/' + encodeURIComponent(x.id) + '">Ver e agir</a></div></li>';
      }).join("") + linhaSemEnvio : r.itens.length ? '<li class="vazio"><b>Nenhum envio neste período</b>Troque o período acima para ver outros dias.</li>' + linhaSemEnvio : '<li class="vazio"><b>Nenhum parceiro de verdade ainda</b>Quando o Boraí mandar pedidos aos parceiros, eles aparecem aqui.</li>';
      casca("chegadas",
        '<div class="cabeca"><div><h1>Enviados x chegadas</h1><p>' + esc(nomeDoPeriodo(r.periodo)) + ": o que o Boraí mandou a cada parceiro e o que chegou com o QR lido.</p></div>" + controlesDoPeriodo() + "</div>" +
        resumo +
        '<p class="chg-nota">' + ic("i-alerta") + "<span>São pistas para o time olhar, nunca conclusão. A porcentagem conta só as visitas que já deviam ter acontecido. Abaixo de " + r.poucos + " visitas, aparece “poucos dados”. Primeiro vem quem está mais acima da média do mesmo tipo de negócio. Nada é mandado sem o seu clique.</span></p>" +
        '<div class="chg-legenda"><span><i class="lido"></i>QR lido</span><span><i class="sem"></i>Sem leitura</span><span><i class="faltou"></i>Falta marcada pelo parceiro</span></div>' +
        '<ul class="chg-lista">' + linhas + "</ul>");
      ligarPeriodo(telaChegadas);
    }).catch(function (e) { falhou("chegadas", e); });
  }
  var ACOES_CHG = {
    recado_qr: { ic: "i-balao", nome: "Recado ao parceiro sobre o QR", diz: "Vai para o app parceiro, na conversa com o time.", botao: "Mandar o recado" },
    lembrete_viajantes: { ic: "i-gente", nome: "Lembrete aos viajantes", diz: "Vai só para quem tem visita marcada neste parceiro.", botao: "Mandar o lembrete" },
    cliente_oculto: { ic: "i-lupa", nome: "Cliente oculto", diz: "Só anota no caso. Ninguém recebe nada.", botao: "Anotar no caso" },
    fechar: { ic: "i-check", nome: "Fechar o caso", diz: "Só anota no caso. Ninguém recebe nada.", botao: "Fechar o caso" },
  };
  function telaUmaChegada(id) {
    carregando("chegadas");
    Promise.all([api("GET", "/admin/borai/chegadas?" + qsChegadas() + "&parceiro=" + encodeURIComponent(id)), api("GET", "/admin/borai/chegadas/" + encodeURIComponent(id))]).then(function (r) {
      var x = r[0].itens[0], caso = r[1];
      var podeAgir = estado.eu.papel === "dono" || estado.eu.papel === "time";
      var bloco = x ? '<div class="cartao chg-linha">' + barraDasDevidas(x.total) + numerosDaVisita(x.total) +
        '<div class="chg-sep"><span>Reservas: ' + qtd(x.reservas.enviados, "enviada", "enviadas") + ", " + milhar(x.reservas.qrLido) + " com QR</span><span>Boraí!: " + qtd(x.borai.enviados, "enviado", "enviados") + ", " + milhar(x.borai.qrLido) + " com QR</span><span>" + (x.poucosDados ? "Poucos dados para comparar" : pct(x.taxas.semLeitura) + " sem leitura · média do tipo " + pct(x.media && x.media.semLeitura)) + "</span></div>" +
        (x.pistas.length ? '<ul class="chg-pistas">' + x.pistas.map(function (p) { return "<li>" + ic("i-alerta") + "<span>" + esc(p) + "</span></li>"; }).join("") + "</ul>" : "") + "</div>" : '<div class="vazio"><b>Sem pedidos no período</b></div>';
      var acoes = Object.keys(ACOES_CHG).map(function (k) {
        var a = ACOES_CHG[k];
        var semGente = k === "lembrete_viajantes" && !caso.viajantesComVisita;
        var diz = k === "lembrete_viajantes" ? (caso.viajantesComVisita ? "Vai para " + caso.viajantesComVisita + (caso.viajantesComVisita === 1 ? " viajante" : " viajantes") + " com visita marcada aqui." : "Ninguém com visita marcada aqui agora.") : a.diz;
        return '<form class="cartao chg-acao" data-acao="' + k + '"><h3>' + ic(a.ic) + esc(a.nome) + "</h3><p>" + esc(diz) + "</p>" +
          '<label class="campo"><span>Texto (pode editar)</span><textarea name="texto" rows="5" maxlength="1500"' + (podeAgir && !semGente ? "" : " disabled") + ">" + esc(caso.textos[k] || "") + "</textarea></label>" +
          '<div class="erro" hidden></div><button class="bt' + (k === "fechar" ? " claro" : "") + '"' + (podeAgir && !semGente ? "" : " disabled") + ">" + esc(a.botao) + "</button></form>";
      }).join("");
      var hist = caso.historico.length ? '<ul class="chg-hist">' + caso.historico.map(function (h) {
        return '<li><div class="ev-topo"><span class="tag ' + (h.acao === "fechar" ? "" : "mare") + '">' + esc(h.acaoNome || h.acao) + '</span><span class="ev-hora">' + dataHora(h.em) + "</span></div>" + (h.texto ? '<p class="ev-texto">' + esc(h.texto) + "</p>" : "") +
          '<div class="ev-pe">' + (h.alcance != null ? '<span class="ev-alcance">' + ic("i-gente") + (h.acao === "recado_qr" ? "1 parceiro" : "chegou a " + h.alcance + (h.alcance === 1 ? " viajante" : " viajantes")) + "</span>" : "") + '<span class="ev-autor"><i>' + inicial(h.autor) + "</i>" + esc(h.autor) + " <small>" + esc(h.autorArea || "") + "</small></span></div></li>";
      }).join("") + "</ul>" : '<div class="vazio"><b>Nenhuma ação ainda</b>Cada ação fica guardada aqui, com quem fez e quando.</div>';
      casca("chegadas",
        '<a class="voltar" href="#chegadas">' + ic("i-voltar") + "Enviados x chegadas</a>" +
        '<div class="cabeca"><div><h1>' + esc(caso.nome) + "</h1><p>" + esc(nomeDoPeriodo(r[0].periodo)) + (caso.aberto ? ' · <span class="tag sol">Caso aberto</span>' : "") + "</p></div>" + controlesDoPeriodo() + "</div>" +
        bloco +
        '<div class="secao"><h2>O que fazer</h2>' + (podeAgir ? "" : '<p class="calmo">Seu papel vê, mas não age nas chegadas.</p>') + '<div class="chg-acoes-grade">' + acoes + "</div></div>" +
        '<div class="secao"><h2>Histórico do caso</h2>' + hist + "</div>");
      ligarPeriodo(function () { telaUmaChegada(id); });
      if (!podeAgir) return;
      app.querySelectorAll(".chg-acao").forEach(function (f) {
        f.onsubmit = function (e) {
          e.preventDefault();
          var k = f.dataset.acao, a = ACOES_CHG[k], texto = f.texto.value.trim(), er = f.querySelector(".erro");
          er.hidden = true;
          if (!texto) { er.textContent = "Escreva o texto."; er.hidden = false; return; }
          var vai = k === "recado_qr" ? "O recado vai para o app parceiro do " + caso.nome + "." : k === "lembrete_viajantes" ? "O lembrete vai para " + caso.viajantesComVisita + (caso.viajantesComVisita === 1 ? " viajante" : " viajantes") + " com visita marcada aqui." : "Fica só no histórico do caso; ninguém recebe nada.";
          pedir({ titulo: a.nome + "?", texto: vai + " Fica guardado com o seu nome e a hora.", botao: a.botao, ouro: k !== "fechar", html: "<span></span>" }, function () {
            return api("POST", "/admin/borai/chegadas/" + encodeURIComponent(id) + "/acao", { acao: k, texto: texto }).then(function () { avisar("Feito. Ficou no histórico do caso."); telaUmaChegada(id); });
          });
        };
      });
    }).catch(function (e) { falhou("chegadas", e); });
  }

  // ── Recado para todos: escrever + livro de tudo o que o time mandou (só leitura) ──
  var TIPO_DO_ENVIO = { geral: { nome: "Recado para todos", cor: "mare" }, parceiro: { nome: "A um parceiro", cor: "sol" }, lembrete: { nome: "Lembrete", cor: "" } };
  function horaDeBrasilia(iso) {
    return new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  }
  function diaDeBrasilia(iso) {
    return new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
  }
  function nomeDoDia(dia) {
    var hoje = diaDeBrasilia(new Date().toISOString());
    var ontem = diaDeBrasilia(new Date(Date.now() - 86400000).toISOString());
    if (dia === hoje) return "Hoje";
    if (dia === ontem) return "Ontem";
    var t = new Date(dia + "T12:00:00-03:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });
    return t.charAt(0).toUpperCase() + t.slice(1);
  }
  function fichaDoEnvio(x) {
    var t = TIPO_DO_ENVIO[x.tipo] || { nome: x.tipoNome || "Envio", cor: "" };
    var longo = String(x.texto || "").length > 220;
    var lido = x.tipo === "parceiro" ? '<span class="ev-lido' + (x.lido ? " sim" : "") + '">' + ic(x.lido ? "i-check" : "i-balao") + (x.lido ? "Lido pelo parceiro" + (x.lidoEm ? " em " + dataHora(x.lidoEm) : "") : "Ainda não lido") + "</span>" : "";
    var alcance = x.alcance == null ? "" : '<span class="ev-alcance">' + ic("i-gente") + (x.tipo === "parceiro" ? "1 parceiro" : "chegou a " + milhar(x.alcance) + (x.alcance === 1 ? " conta" : " contas")) + "</span>";
    return '<li class="envio"><div class="ev-topo"><span class="tag ' + t.cor + '">' + esc(t.nome) + '</span><span class="ev-hora">' + horaDeBrasilia(x.em) + ' <small>Brasília</small></span></div>' +
      "<b class=\"ev-titulo\">" + esc(x.titulo) + "</b>" +
      (longo ? '<details class="ev-texto"><summary><span>' + esc(String(x.texto).slice(0, 220).trim()) + '…</span> <em>ler tudo</em></summary><p>' + esc(x.texto) + "</p></details>" : '<p class="ev-texto">' + esc(x.texto) + "</p>") +
      '<div class="ev-pe"><span class="ev-para">' + ic(x.tipo === "parceiro" ? "i-lugar" : (PUBLICO[x.para] || {}).ic || "i-gente") + esc(x.paraNome || "") + "</span>" + alcance + lido +
      '<span class="ev-autor"><i>' + inicial(x.autor) + "</i>" + esc(x.autor) + (x.autorArea ? " <small>" + esc(x.autorArea) + "</small>" : "") + "</span></div></li>";
  }
  function telaAvisos() {
    carregando("avisos");
    var filtro = { tipo: "", autor: "", para: "", q: "", pagina: 1 };
    Promise.all([api("GET", "/admin/borai/avisos"), api("GET", "/admin/borai/envios?tamanho=30")]).then(function (r) {
      var a = r[0], primeiraLeva = r[1];
      var dono = estado.eu.papel === "dono";
      var al = a.alcance || {};
      var quantos = function (k) {
        if (k === "parceiros") return milhar(al.parceiros) + (al.parceiros === 1 ? " parceiro" : " parceiros");
        if (k === "viajantes") return milhar(al.viajantes) + (al.viajantes === 1 ? " viajante" : " viajantes");
        return qtd(al.todos, "conta", "contas");
      };
      var opcoes = ["parceiros", "viajantes", "todos"].map(function (k, i) {
        var p = PUBLICO[k];
        return '<label class="publico"><input type="radio" name="para" value="' + k + '"' + (i === 0 ? " checked" : "") + '><span class="pub-caixa">' + ic(p.ic) + "<b>" + p.nome + '</b><strong class="pub-n">' + quantos(k) + "</strong><small>aparece " + p.onde + "</small></span></label>";
      }).join("");
      var form = dono
        ? '<form class="cartao aviso-form" id="f-aviso"><h2>Escrever um recado</h2>' +
          '<p class="passo"><b>1</b>Para quem vai</p><div class="publicos">' + opcoes + "</div>" +
          '<p class="quem-recebe">' + ic("i-alerta") + "<span>Recebe quem o motor conhece hoje: parceiros com conta e viajantes que já pediram, avaliaram, usaram desconto ou conversaram com o concierge com a conta. Visitante sem conta não recebe. Quem entrar no app nos próximos 90 dias também vê o recado.</span></p>" +
          '<p class="passo"><b>2</b>O que dizer</p>' +
          '<label class="campo"><span>Título</span><input name="titulo" maxlength="80" required placeholder="Ex.: Feliz Natal do time Boraí!"></label>' +
          '<label class="campo"><span>Recado <em class="contador" id="a-conta">0 / 1500</em></span><textarea name="texto" maxlength="1500" required rows="7" placeholder="Escreva como você falaria com cada um."></textarea></label>' +
          '<div class="erro" hidden></div><button class="bt agua largo" id="a-mandar"><span class="agua-onda" aria-hidden="true"></span><span class="agua-txt">' + ic("i-enviar") + "<span id=\"a-rotulo\">Mandar</span></span></button></form>"
        : '<div class="cartao aviso-form"><h2>Só o fundador manda o recado geral</h2><p class="calmo">Você vê abaixo tudo o que o time já mandou.</p></div>';
      var previa = '<div class="aviso-previa"><div class="tel"><div class="tel-topo"><img src="/assets/marca/borai-logo.svg?v=2" alt=""><span>agora</span></div><div class="tel-balao"><small>Time Boraí</small><b id="pv-titulo">Título do recado</b><p id="pv-texto">O texto aparece assim no app.</p></div></div><small class="calmo" id="pv-onde">Como aparece no app</small></div>';
      var autores = (primeiraLeva.autores || []).map(function (n) { return '<option value="' + esc(n) + '">' + esc(n) + "</option>"; }).join("");
      var cont = primeiraLeva.contagem || {};
      var chips = [["", "Tudo"], ["geral", "Recado para todos"], ["parceiro", "A um parceiro"], ["lembrete", "Lembretes"]].map(function (c) {
        var n = c[0] ? cont[c[0]] || 0 : (cont.geral || 0) + (cont.parceiro || 0) + (cont.lembrete || 0);
        return '<button type="button" class="chip' + (c[0] === "" ? " ativo" : "") + '" data-tipo="' + c[0] + '">' + c[1] + " <small>" + milhar(n) + "</small></button>";
      }).join("");
      casca("avisos",
        '<div class="cabeca"><div><h1>Recado para todos</h1><p>Escreva para parceiros, viajantes ou todos. Abaixo fica tudo o que o time já mandou.</p></div></div>' +
        '<div class="aviso-grade">' + form + previa + "</div>" +
        '<div class="secao livro-envios"><div class="le-topo"><h2>Tudo o que o time já mandou</h2><span class="le-trava">' + ic("i-livro") + "Fica guardado: não se edita nem se apaga</span></div>" +
        '<div class="le-filtros"><label class="campo le-busca"><span class="sr">Buscar</span>' + ic("i-lupa") + '<input id="le-q" type="search" placeholder="Buscar nos envios"></label>' +
        '<label class="campo"><span class="sr">Quem mandou</span><select id="le-autor"><option value="">Quem mandou: todos</option>' + autores + "</select></label>" +
        '<label class="campo"><span class="sr">Para quem</span><select id="le-para"><option value="">Para quem: todos</option><option value="parceiros">Todos os parceiros</option><option value="viajantes">Todos os viajantes</option><option value="todos">Todo mundo</option><option value="parceiro">Um parceiro</option></select></label></div>' +
        '<div class="chips le-chips">' + chips + "</div>" +
        '<div id="le-lista"></div></div>');

      var lista = document.getElementById("le-lista");
      var itens = [];
      var desenhar = function (resp, somar) {
        itens = somar ? itens.concat(resp.itens) : resp.itens;
        if (!itens.length) {
          lista.innerHTML = '<div class="vazio"><b>' + (filtro.q || filtro.tipo || filtro.autor || filtro.para ? "Nada com esse filtro" : "Nada mandado ainda") + "</b>" + (filtro.q || filtro.tipo || filtro.autor || filtro.para ? "Tente outra palavra ou tire um filtro." : "O primeiro recado aparece aqui, com quem mandou, para quem e a hora.") + "</div>";
          return;
        }
        var porDia = [], atual = null;
        itens.forEach(function (x) {
          var d = diaDeBrasilia(x.em);
          if (!atual || atual.dia !== d) porDia.push((atual = { dia: d, itens: [] }));
          atual.itens.push(x);
        });
        lista.innerHTML = porDia.map(function (g) {
          return '<section class="le-dia"><h3>' + esc(nomeDoDia(g.dia)) + " <small>" + g.itens.length + (g.itens.length === 1 ? " envio" : " envios") + '</small></h3><ul class="envios">' + g.itens.map(fichaDoEnvio).join("") + "</ul></section>";
        }).join("") +
          '<p class="le-conta">' + milhar(itens.length) + " de " + milhar(resp.total) + "</p>" +
          (itens.length < resp.total ? '<div class="le-mais"><button type="button" class="bt claro" id="le-mais">Ver mais antigos</button></div>' : "");
        var mais = document.getElementById("le-mais");
        if (mais) mais.onclick = function () { filtro.pagina++; buscar(true); };
      };
      var buscar = function (somar) {
        if (!somar) filtro.pagina = 1;
        var qs = "?tamanho=30&pagina=" + filtro.pagina + ["tipo", "autor", "para", "q"].map(function (k) { return filtro[k] ? "&" + k + "=" + encodeURIComponent(filtro[k]) : ""; }).join("");
        api("GET", "/admin/borai/envios" + qs).then(function (resp) { desenhar(resp, somar); }).catch(function (e) { lista.innerHTML = '<div class="vazio"><b>Não deu para carregar</b>' + esc(e.message || "") + "</div>"; });
      };
      desenhar(primeiraLeva, false);
      var espera = null;
      document.getElementById("le-q").oninput = function (e) { clearTimeout(espera); espera = setTimeout(function () { filtro.q = e.target.value.trim(); buscar(); }, 300); };
      document.getElementById("le-autor").onchange = function (e) { filtro.autor = e.target.value; buscar(); };
      document.getElementById("le-para").onchange = function (e) { filtro.para = e.target.value; buscar(); };
      Array.prototype.forEach.call(document.querySelectorAll(".le-chips .chip"), function (b) {
        b.onclick = function () {
          Array.prototype.forEach.call(document.querySelectorAll(".le-chips .chip"), function (c) { c.classList.toggle("ativo", c === b); });
          filtro.tipo = b.getAttribute("data-tipo");
          buscar();
        };
      });

      if (!dono) return;
      var f = document.getElementById("f-aviso"), er = f.querySelector(".erro");
      var atualizar = function () {
        var k = f.para.value;
        document.getElementById("a-rotulo").textContent = "Mandar para " + quantos(k);
        document.getElementById("pv-titulo").textContent = f.titulo.value.trim() || "Título do recado";
        document.getElementById("pv-texto").textContent = f.texto.value.trim() || "O texto aparece assim no app.";
        document.getElementById("pv-onde").textContent = "Como aparece " + PUBLICO[k].onde;
        document.getElementById("a-conta").textContent = f.texto.value.length + " / 1500";
      };
      f.oninput = atualizar;
      f.onchange = atualizar;
      f.onsubmit = function (e) {
        e.preventDefault();
        er.hidden = true;
        var k = f.para.value, corpo = { para: k, titulo: f.titulo.value, texto: f.texto.value };
        var detalhe = k === "todos" ? " (" + quantos("parceiros") + " e " + quantos("viajantes") + ")" : "";
        pedir({
          titulo: "Mandar para " + quantos(k) + "?",
          texto: "“" + corpo.titulo.trim() + "” vai para " + quantos(k) + detalhe + " e aparece " + PUBLICO[k].onde + ". Quem entrar nos próximos 90 dias também vê. Depois de mandado, não dá para desfazer nem apagar.",
          botao: "Mandar agora", ouro: true, html: "<span></span>",
        }, function () {
          return api("POST", "/admin/borai/avisos", corpo).then(function () { avisar("Recado mandado para " + quantos(k) + "."); telaAvisos(); });
        });
      };
      atualizar();
    }).catch(function (e) { falhou("avisos", e); });
  }

  // ── Usuários: listas com busca por trás de cada número da Central ──
  function lerHash() {
    var h = location.hash.replace(/^#/, ""), i = h.indexOf("?"), p = {};
    if (i >= 0) h.slice(i + 1).split("&").forEach(function (kv) { var a = kv.split("="); if (a[0]) p[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ""); });
    return { rota: i >= 0 ? h.slice(0, i) : h, p: p };
  }
  function qs(o) { return Object.keys(o).filter(function (k) { return o[k] !== "" && o[k] != null; }).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(o[k]); }).join("&"); }
  var CONTAS = { reais: { fake: "nao", teste: "nao" }, teste: { teste: "sim" }, exemplos: { fake: "sim" }, todas: {} };
  var NOTAS = { "": {}, "45": { notaMin: 4.5 }, "4": { notaMin: 4 }, baixa: { notaMax: 4 }, sem: { semNota: "sim" } };
  var SITUACOES = { "": {}, completo: { completo: "sim" }, incompleto: { completo: "nao" }, visivel: { visivel: "sim" }, standby: { visivel: "nao" } };
  var usu = { aba: "parceiros", f: {}, pagina: 1, itens: [], total: 0, cidades: [] };
  function botaoTeste(l) {
    if (estado.eu.papel !== "dono" || l.fake) return "";
    return '<button type="button" class="bt mini ' + (l.teste ? "claro" : "fantasma") + '" data-teste="' + esc(l.id) + '" data-valor="' + (l.teste ? "nao" : "sim") + '">' + (l.teste ? "Voltar a contar" : "É teste") + "</button>";
  }
  function linhaParceiro(l) {
    var url = fotoDe(l), n = l.numeros || {};
    var chips = (l.teste ? '<span class="tag teste">Conta de teste</span>' : "") + (l.fake ? '<span class="tag fake">Exemplo</span>' : "") +
      (l.semPagina ? '<span class="tag alerta">Sem página</span>' : l.completo ? '<span class="tag ok">Completo</span>' : '<span class="tag alerta">Faltam ' + l.faltando.length + "</span>") +
      (l.fake ? "" : l.visivel ? '<span class="tag ok">Visível</span>' : '<span class="tag">Standby</span>');
    var selos = (l.selos || []).map(function (s) { var d = SELO[s.selo]; return d ? '<span class="selo-mini s-' + s.selo + '" title="' + esc(d.nome) + '">' + ic(d.ic) + "</span>" : ""; }).join("");
    return '<a class="linha-u" href="#lugar/' + encodeURIComponent(l.id) + '">' +
      '<span class="lu-foto"' + (url ? ' style="background-image:url(&quot;' + esc(url) + '&quot;)"' : "") + ">" + (url ? "" : ic(ICONE_TIPO[l.tipo] || "i-lugar")) + "</span>" +
      '<span class="lu-nome"><b>' + esc(l.nome) + "</b><small>" + esc(NOME_TIPO[l.tipo] || l.tipo || "—") + (l.cidade ? " · " + esc(l.cidade) : "") + (l.criadoEm ? " · desde " + esc(data(l.criadoEm)) : "") + "</small></span>" +
      '<span class="lu-chips">' + chips + selos + "</span>" +
      '<span class="lu-num"><b>' + (l.nota != null ? "★ " + num(l.nota) : "—") + "</b><small>" + (l.nAvaliacoes || 0) + " avaliações</small></span>" +
      '<span class="lu-num"><b>' + (l.fake ? "—" : milhar(n.atendimentos)) + "</b><small>atendimentos</small></span>" +
      '<span class="lu-num"><b>' + (l.fake ? "—" : milhar(n.clientes)) + "</b><small>clientes</small></span>" +
      '<span class="lu-num"><b>' + (l.fake ? "—" : reais(n.comissaoBRL)) + "</b><small>comissão</small></span>" +
      '<span class="lu-acao">' + botaoTeste(l) + ic("i-voltar", "seta") + "</span></a>";
  }
  function linhaViajante(v) {
    return '<a class="linha-u" href="#viajante/' + encodeURIComponent(v.codigo) + '">' +
      '<span class="av">' + inicial(v.nome) + "</span>" +
      '<span class="lu-nome"><b>' + esc(v.nome) + ' <em class="codigo">' + esc(v.codigo) + "</em></b><small>" + (v.cidades.length ? esc(v.cidades.join(", ")) : "ainda sem cidade") + (v.desde ? " · desde " + esc(data(v.desde)) : "") + "</small></span>" +
      '<span class="lu-chips">' + (v.idas ? '<span class="tag ok">Já saiu da rotina</span>' : '<span class="tag">Ainda não foi</span>') + "</span>" +
      '<span class="lu-num"><b>' + milhar(v.pedidos) + "</b><small>pedidos</small></span>" +
      '<span class="lu-num"><b>' + milhar(v.idas) + "</b><small>idas com QR</small></span>" +
      '<span class="lu-num"><b>' + milhar(v.avaliacoes) + (v.notaMedia != null ? ' <i class="nota-ev">' + ic("i-estrela") + num(v.notaMedia) + "</i>" : "") + "</b><small>avaliações</small></span>" +
      '<span class="lu-num"><b>' + reais(v.gastoBRL) + "</b><small>em experiências</small></span>" +
      '<span class="lu-acao">' + (v.ultima ? '<small class="calmo">' + haQuanto(v.ultima) + "</small>" : "") + ic("i-voltar", "seta") + "</span></a>";
  }
  function filtrosParceiros(f) {
    var op = function (lista, atual) { return lista.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(atual || "") === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); };
    return '<div class="filtros-u">' +
      '<label class="busca">' + ic("i-lupa") + '<input id="u-q" placeholder="Buscar pelo nome, cidade ou tipo" value="' + esc(f.q || "") + '"></label>' +
      '<select id="u-tipo">' + op(TIPOS.map(function (t) { return [t[0], t[0] ? t[1] : "Todos os tipos"]; }), f.tipo) + "</select>" +
      '<select id="u-cidade">' + op([["", "Todas as cidades"]].concat(usu.cidades.map(function (c) { return [c, c]; })), f.cidade) + "</select>" +
      '<select id="u-situacao">' + op([["", "Toda situação"], ["completo", "Página completa"], ["incompleto", "Faltando itens"], ["visivel", "Visível no app"], ["standby", "Em standby"]], f.situacao) + "</select>" +
      '<select id="u-nota">' + op([["", "Qualquer nota"], ["45", "Nota 4,5 ou mais"], ["4", "Nota 4 ou mais"], ["baixa", "Nota abaixo de 4"], ["sem", "Ainda sem nota"]], f.nota) + "</select>" +
      '<select id="u-selo">' + op([["", "Qualquer selo"], ["qualquer", "Com algum selo"], ["achadinho", "Achadinho"], ["indicacao", "Indicação do time"], ["respondeRapido", "Responde rápido"], ["selecoes", "Boraí Seleções"]], f.selo) + "</select>" +
      '<select id="u-contas">' + op([["reais", "Parceiros de verdade"], ["teste", "Só contas de teste"], ["exemplos", "Só os de exemplo"], ["todas", "Tudo (com teste e exemplos)"]], f.contas || "reais") + "</select>" +
      '<select id="u-ordem">' + op([["nome", "Ordem: nome"], ["recentes", "Mais novos"], ["rende", "Mais comissão"], ["clientes", "Mais clientes"], ["nota", "Melhor nota"]], f.ordem || "nome") + "</select>" +
      '<label class="marcar"><input type="checkbox" id="u-ajudado"' + (f.ajudado ? " checked" : "") + "> Só os que já receberam clientes</label></div>";
  }
  function filtrosViajantes(f) {
    return '<div class="filtros-u">' +
      '<label class="busca">' + ic("i-lupa") + '<input id="u-q" placeholder="Buscar pelo nome, código ou cidade" value="' + esc(f.q || "") + '"></label>' +
      '<select id="u-ordem">' + [["recentes", "Ordem: mais recentes"], ["idas", "Mais idas"], ["gasto", "Mais gastaram"], ["antigos", "Mais antigos"], ["nome", "Nome"]].map(function (o) { return '<option value="' + o[0] + '"' + ((f.ordem || "recentes") === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>" +
      '<label class="marcar"><input type="checkbox" id="u-foram"' + (f.foram ? " checked" : "") + "> Só quem já saiu da rotina (foi com QR)</label></div>";
  }
  function pedirLista(aba, f, pagina) {
    if (aba === "viajantes") return api("GET", "/admin/borai/viajantes?" + qs({ q: f.q, ordem: f.ordem, foram: f.foram ? "sim" : "", pagina: pagina, tamanho: 50 }));
    var c = CONTAS[f.contas || "reais"], n = NOTAS[f.nota || ""], s = SITUACOES[f.situacao || ""];
    var o = { q: f.q, tipo: f.tipo, cidade: f.cidade, selo: f.selo, ordem: f.ordem || "nome", ajudado: f.ajudado ? "sim" : "", pagina: pagina, tamanho: 50 };
    [c, n, s].forEach(function (x) { Object.keys(x).forEach(function (k) { o[k] = x[k]; }); });
    return api("GET", "/admin/borai/lugares?" + qs(o));
  }
  function telaUsuarios(aba, p) {
    aba = ["parceiros", "viajantes", "time", "todos"].indexOf(aba) >= 0 ? aba : "parceiros";
    usu.aba = aba;
    usu.f = { q: p.q || "", tipo: p.tipo || "", cidade: p.cidade || "", situacao: p.situacao || "", nota: p.nota || "", selo: p.selo || "", contas: p.contas || "reais", ordem: p.ordem || "", ajudado: p.ajudado === "sim", foram: p.foram === "sim" };
    usu.pagina = 1;
    carregando("usuarios");
    Promise.all([
      api("GET", "/admin/borai/central"),
      aba === "time" ? api("GET", "/admin/borai/time").catch(function () { return { itens: [] }; }) : aba === "todos" ? Promise.all([pedirLista("parceiros", { contas: "reais", ordem: "recentes" }, 1), pedirLista("viajantes", {}, 1)]) : pedirLista(aba, usu.f, 1),
    ]).then(function (r) {
      var c = r[0], dados = r[1], pl = c.placar;
      var abas = [["parceiros", "Parceiros", pl.parceiros, "i-lugar"], ["viajantes", "Viajantes", pl.viajantes, "i-gente"], ["time", "Time", pl.time, "i-coroa"], ["todos", "Todos", pl.total, "i-check"]].map(function (a) {
        return '<a class="aba-u ' + (a[0] === aba ? "ativo" : "") + '" href="#usuarios/' + a[0] + '">' + ic(a[3]) + a[1] + " <b>" + milhar(a[2]) + "</b></a>";
      }).join("");
      var corpo = "";
      if (aba === "parceiros" || aba === "viajantes") {
        usu.itens = dados.itens; usu.total = dados.total;
        if (dados.cidades) usu.cidades = dados.cidades;
        corpo = (aba === "parceiros" ? filtrosParceiros(usu.f) : filtrosViajantes(usu.f)) +
          '<div class="conta-u" id="u-conta"></div><div class="lista-u" id="u-lista"></div><div class="mais-u" id="u-mais"></div>';
      } else if (aba === "time") {
        var membros = (dados.itens || []).filter(function (m) { return m.ativo; });
        corpo = '<div class="lista-u">' + (membros.length ? membros.map(function (m) {
          return '<a class="linha-u" href="#time"><span class="av ' + (m.papel === "dono" ? "dono" : "") + '">' + inicial(primeiro(m.nome, m.email)) + '</span><span class="lu-nome"><b>' + esc(m.nome || primeiro("", m.email)) + "</b><small>" + esc(m.email) + (m.emailBorai ? " · " + esc(m.emailBorai) : "") + '</small></span><span class="lu-chips"><span class="tag mare">' + esc(m.areaNome || PAPEL[m.papel] || m.papel) + '</span></span><span class="lu-num"><b>' + esc(data(m.desde)) + '</b><small>no time desde</small></span><span class="lu-num"><b>' + (m.primeiraEntrada ? "Sim" : "Ainda não") + '</b><small>entrou no painel</small></span><span class="lu-acao">' + ic("i-voltar", "seta") + "</span></a>";
        }).join("") : '<div class="vazio"><b>Só o fundador vê a lista do time</b></div>') + "</div>";
      } else {
        var ps = dados[0], vs = dados[1];
        corpo = '<div class="secao"><h2>Parceiros <span class="conta">' + milhar(ps.total) + '</span></h2><div class="lista-u">' + (ps.itens.length ? ps.itens.slice(0, 20).map(linhaParceiro).join("") : '<div class="vazio"><b>Nenhum parceiro de verdade ainda</b></div>') + "</div>" + (ps.total > 20 ? '<a class="bt claro" href="#usuarios/parceiros">Ver os ' + ps.total + " parceiros</a>" : "") + "</div>" +
          '<div class="secao"><h2>Viajantes <span class="conta">' + milhar(vs.total) + '</span></h2><div class="lista-u">' + (vs.itens.length ? vs.itens.slice(0, 20).map(linhaViajante).join("") : '<div class="vazio"><b>Nenhum viajante ainda</b>Aparece aqui quem pedir, reservar, avaliar ou guardar um desconto no app.</div>') + "</div>" + (vs.total > 20 ? '<a class="bt claro" href="#usuarios/viajantes">Ver os ' + vs.total + " viajantes</a>" : "") + "</div>";
      }
      casca("usuarios",
        '<a class="voltar" href="#central">' + ic("i-voltar") + " Central Boraí</a>" +
        '<div class="cabeca"><div><h1>Usuários do Boraí</h1><p>Quem está no Boraí, com busca.</p></div></div>' +
        '<nav class="abas-u">' + abas + "</nav>" + corpo);
      if (aba === "parceiros" || aba === "viajantes") { pintarLista(); ligarFiltros(); }
    }).catch(function (e) { falhou("usuarios", e); });
  }
  function pintarLista() {
    var vazio = usu.aba === "parceiros" ? '<div class="vazio"><b>Nenhum parceiro com esses filtros</b>Tente tirar um filtro ou mudar a busca.</div>' : '<div class="vazio"><b>Nenhum viajante com esses filtros</b>Aparece aqui quem pedir, reservar, avaliar ou guardar um desconto no app.</div>';
    document.getElementById("u-conta").textContent = milhar(usu.total) + (usu.aba === "parceiros" ? (usu.total === 1 ? " parceiro" : " parceiros") : usu.total === 1 ? " viajante" : " viajantes");
    document.getElementById("u-lista").innerHTML = usu.itens.length ? usu.itens.map(usu.aba === "parceiros" ? linhaParceiro : linhaViajante).join("") : vazio;
    document.getElementById("u-mais").innerHTML = usu.itens.length < usu.total ? '<button type="button" class="bt claro" id="u-carregar">Mostrar mais ' + Math.min(50, usu.total - usu.itens.length) + "</button>" : "";
    var b = document.getElementById("u-carregar");
    if (b) b.onclick = function () {
      b.disabled = true;
      pedirLista(usu.aba, usu.f, ++usu.pagina).then(function (d) { usu.itens = usu.itens.concat(d.itens); usu.total = d.total; pintarLista(); });
    };
  }
  function ligarFiltros() {
    var t;
    var aplicar = function () {
      var g = function (id) { var el = document.getElementById(id); return el ? (el.type === "checkbox" ? el.checked : el.value) : ""; };
      usu.f = { q: g("u-q"), tipo: g("u-tipo"), cidade: g("u-cidade"), situacao: g("u-situacao"), nota: g("u-nota"), selo: g("u-selo"), contas: g("u-contas") || "reais", ordem: g("u-ordem"), ajudado: g("u-ajudado"), foram: g("u-foram") };
      usu.pagina = 1;
      history.replaceState(null, "", "#usuarios/" + usu.aba + "?" + qs({ q: usu.f.q, tipo: usu.f.tipo, cidade: usu.f.cidade, situacao: usu.f.situacao, nota: usu.f.nota, selo: usu.f.selo, contas: usu.f.contas === "reais" ? "" : usu.f.contas, ordem: usu.f.ordem, ajudado: usu.f.ajudado ? "sim" : "", foram: usu.f.foram ? "sim" : "" }));
      pedirLista(usu.aba, usu.f, 1).then(function (d) { usu.itens = d.itens; usu.total = d.total; pintarLista(); }).catch(function (e) { avisar(e.message, true); });
    };
    app.querySelectorAll(".filtros-u select, .filtros-u input[type=checkbox]").forEach(function (el) { el.onchange = aplicar; });
    var q = document.getElementById("u-q");
    q.oninput = function () { clearTimeout(t); t = setTimeout(aplicar, 250); };
  }

  // marcar parceiro como conta de teste (só o dono): vale na lista e na ficha
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-teste]");
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();
    var marcar = b.dataset.valor === "sim";
    pedir({ titulo: marcar ? "Marcar como conta de teste?" : "Voltar a contar este parceiro?", texto: marcar ? "Ele sai do placar e da Central e aparece em “Só contas de teste”. Nada é apagado e dá para desfazer." : "Ele volta a contar no placar e na Central.", botao: marcar ? "É teste" : "Voltar a contar", html: "<span></span>" }, function () {
      return api("POST", "/admin/borai/lugares/" + encodeURIComponent(b.dataset.teste) + "/teste", { teste: marcar }).then(function () { avisar(marcar ? "Marcado como teste." : "Voltou a contar."); rotear(); });
    });
  }, true);

  // ── ficha do viajante ──────────────────────────────────────────────
  var LINHA_V = { reserva: ["i-guia", "mare", "Reserva"], borai: ["i-raio", "sol", "Boraí!"], comentario: ["i-estrela", "sol", "Avaliou"], desconto: ["i-moeda", "certo", "Usou desconto"], desconto_guardado: ["i-moeda", "mare", "Guardou desconto"] };
  function telaViajante(codigo) {
    carregando("usuarios");
    api("GET", "/admin/borai/viajantes/" + encodeURIComponent(codigo)).then(function (v) {
      var linha = v.linha.length ? v.linha.map(function (x) {
        var t = LINHA_V[x.tipo] || LINHA_V.reserva, onde = "<b>" + esc(x.lugar) + "</b>" + (x.cidade ? " · " + esc(x.cidade) : "");
        var txt = x.tipo === "comentario" ? '<span class="nota-ev">' + ic("i-estrela") + num(x.nota) + "</span> em " + onde + (x.texto ? '<span class="citacao">“' + esc(x.texto) + "”</span>" : "")
          : (x.tipo === "reserva" ? "Reserva em " : x.tipo === "borai" ? "Boraí! para " : x.tipo === "desconto" ? "Usou um desconto em " : "Guardou um desconto de ") + onde +
            (x.pessoas ? ' <span class="calmo">para ' + x.pessoas + (x.pessoas > 1 ? " pessoas" : " pessoa") + "</span>" : "") + (x.dia ? ' <span class="calmo">· dia ' + esc(x.dia.split("-").reverse().join("/")) + "</span>" : "") +
            (x.foi ? ' <span class="tag ok">foi' + (x.valorBRL ? " · " + reais(x.valorBRL) : "") + "</span>" : x.estado && x.tipo !== "desconto" && x.tipo !== "desconto_guardado" ? ' <span class="tag">' + esc(x.estado) + "</span>" : "");
        return '<li class="ev"><span class="ev-ic ' + t[1] + '">' + ic(t[0]) + '</span><div class="ev-txt"><div>' + txt + "</div><small>" + esc(t[2]) + " · " + esc(dataHora(x.em)) + "</small></div>" + (x.lugarId ? '<a class="ev-ir" href="#lugar/' + encodeURIComponent(x.lugarId) + '" title="Abrir a ficha do lugar">' + ic("i-voltar") + "</a>" : "") + "</li>";
      }).join("") : '<li class="feed-vazio">' + ic("i-balao") + "<div><b>Nada ainda</b></div></li>";
      var cartao = function (icone, rot, val, det, cls) { return '<div class="cartao numero ' + (cls || "") + '">' + ic(icone) + '<span class="rotulo">' + rot + '</span><span class="valor ' + (String(val).length > 7 ? "menor" : "") + '">' + val + '</span><span class="det">' + det + "</span></div>"; };
      casca("usuarios",
        '<a class="voltar" href="#usuarios/viajantes">' + ic("i-voltar") + " Viajantes</a>" +
        '<div class="viajante-topo"><span class="av grande">' + inicial(v.nome) + '</span><div><h1>' + esc(v.nome) + ' <em class="codigo">' + esc(v.codigo) + "</em></h1><p class=\"calmo\">" + (v.desde ? "No Boraí desde " + esc(data(v.desde)) : "") + (v.ultima ? " · última vez " + haQuanto(v.ultima) : "") + (v.cidades.length ? " · " + esc(v.cidades.join(", ")) : "") + "</p></div></div>" +
        '<div class="grade g6">' +
        cartao("i-guia", "Pedidos", milhar(v.pedidos), "reservas e Boraí!") +
        cartao("i-check", "Idas com QR", milhar(v.idas), v.idas ? "saiu da rotina" : "ainda não foi") +
        cartao("i-estrela", "Avaliações", milhar(v.avaliacoes), v.notaMedia != null ? "nota média " + num(v.notaMedia) : "ainda sem nota") +
        cartao("i-moeda", "Descontos usados", milhar(v.descontos), "com o QR") +
        cartao("i-lugar", "Lugares", milhar(v.lugares), v.cidades.length + (v.cidades.length === 1 ? " cidade" : " cidades")) +
        cartao("i-moeda", "Em experiências", reais(v.gastoBRL), "soma do que pagou nas idas", "ouro") +
        "</div>" +
        '<div class="cartao secao"><h2 style="margin-bottom:6px">Tudo o que fez no Boraí</h2><ul class="feed-lista">' + linha + "</ul></div>" +
        '<p class="calmo pequeno" style="margin-top:14px">Aqui aparecem o nome e a foto da conta. E-mail e telefone não saem do motor.</p>');
    }).catch(function (e) { falhou("usuarios", e); });
  }

  // ── Quem está usando (viajantes e parceiros, inclusive quem só conversou) ──
  var SIT = { agora: ["Agora", "agora"], hoje: ["Hoje", "hoje"], semana: ["Nos últimos 7 dias", "semana"], parado: ["Visto há mais tempo", "parado"] };
  /** Rótulo da situação: para quem não apareceu nos últimos 7 dias, a última visita ("Visto em 16 de dez") */
  function rotuloSit(x) {
    var s = SIT[x.situacao] || SIT.parado;
    if (s === SIT.parado && x.ultima) return ["Visto em " + dataCurta(x.ultima), "parado"];
    return s;
  }
  var uso = { f: {}, pagina: 1, itens: [], total: 0, cidades: [] };
  function linhaUso(x) {
    var eDono = estado.eu.papel === "dono";
    var ir = x.tipo === "parceiro" ? "#lugar/" + encodeURIComponent(x.id) : x.ficha ? "#viajante/" + encodeURIComponent(x.codigo) : x.conversas && eDono && CONVERSAS_NO_AR ? "#conversas?codigo=" + encodeURIComponent(x.codigo) : "";
    var nome = x.nome ? esc(x.nome) : '<span class="sem-nome">Sem nome no app</span>';
    var quem = x.tipo === "parceiro" ? "" : ' <em class="codigo">' + esc(x.codigo) + "</em>";
    var cidades = x.tipo === "parceiro" ? x.cidade : (x.cidadesPedidas || []).concat((x.cidadesFoi || []).filter(function (c) { return (x.cidadesPedidas || []).indexOf(c) < 0; })).join(", ");
    var s = rotuloSit(x);
    var chips = '<span class="tag sit-' + s[1] + '">' + (x.situacao === "agora" ? '<i class="pulso"></i>' : "") + s[0] + "</span>" +
      '<span class="tag ' + (x.tipo === "parceiro" ? "mare" : "") + '">' + (x.tipo === "parceiro" ? "Parceiro" : "Viajante") + "</span>" +
      (x.tipo === "viajante" && x.conversas && !x.pedidos ? '<span class="tag">Só conversou</span>' : "") + (x.teste ? '<span class="tag teste">Conta de teste</span>' : "") + (x.ultima ? '<span class="tag so-cel">' + haQuanto(x.ultima) + "</span>" : "");
    var botao = eDono && x.conversas && CONVERSAS_NO_AR ? '<a class="bt mini claro" href="#conversas?codigo=' + encodeURIComponent(x.tipo === "parceiro" ? x.id : x.codigo) + '">' + ic("i-balao") + "Conversas</a>" : "";
    return '<div class="linha-u linha-uso' + (ir ? "" : " sem-ir") + '"' + (ir ? ' data-ir="' + esc(ir) + '" tabindex="0" role="link"' : "") + ">" +
      '<span class="av ' + (x.tipo === "parceiro" ? "parc" : "") + '">' + (x.tipo === "parceiro" ? ic("i-lugar") : x.nome ? inicial(x.nome) : ic("i-gente")) + "</span>" +
      '<span class="lu-nome"><b>' + nome + quem + "</b><small>" + (cidades ? esc(cidades) : x.tipo === "parceiro" ? "sem cidade na página" : "ainda sem cidade") + (x.primeiro ? " · desde " + esc(data(x.primeiro)) : "") + "</small></span>" +
      '<span class="lu-chips">' + chips + "</span>" +
      '<span class="lu-num"><b>' + milhar(x.conversas) + "</b><small>" + (x.conversas === 1 ? "conversa" : "conversas") + "</small></span>" +
      '<span class="lu-num"><b>' + milhar(x.pedidos) + "</b><small>" + (x.tipo === "parceiro" ? "pedidos recebidos" : "pedidos") + "</small></span>" +
      '<span class="lu-num"><b>' + milhar(x.idas) + "</b><small>idas com QR</small></span>" +
      '<span class="lu-num"><b>' + (x.ultima ? haQuanto(x.ultima) : "—") + "</b><small>última atividade</small></span>" +
      '<span class="lu-acao">' + botao + (ir ? ic("i-voltar", "seta") : "") + "</span></div>";
  }
  /** Cartão compacto da pessoa: foto (ou iniciais), nome completo, papéis no mesmo cartão, situação, cidades e números */
  function cartaoUso(x) {
    var eParc = x.tipo === "parceiro";
    var papeis = x.papeis || [x.tipo];
    var ir = eParc ? "#lugar/" + encodeURIComponent(x.id) : "#viajante/" + encodeURIComponent(x.codigo);
    var nomeTxt = eParc ? (x.nome || x.nomeDaConta || x.nomeCompleto || "") : (x.nomeCompleto || x.nome || "");
    var nome = nomeTxt ? esc(nomeTxt) : '<span class="sem-nome">' + (eParc ? "Página ainda sem nome" : "Nome ainda não veio da conta") + "</span>";
    var sub = eParc && !x.nome ? (nomeTxt ? "página ainda sem nome" : "") : x.codigo ? '<em class="codigo">' + esc(x.codigo) + "</em>" : "";
    if (eParc && x.nome && x.nomeCompleto) sub = "conta de " + esc(x.nomeCompleto.split(/\s+/)[0]);
    var iniciais = (nomeTxt || "").split(/\s+/).filter(Boolean).slice(0, 2).map(function (p) { return p.charAt(0).toUpperCase(); }).join("");
    var foto = x.foto ? '<img src="' + esc(x.foto) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">' : "";
    var cidades = (eParc && x.cidade ? [x.cidade] : []).concat(x.cidadesPedidas || [], (x.cidadesFoi || []).filter(function (c) { return (x.cidadesPedidas || []).indexOf(c) < 0; }));
    cidades = cidades.filter(function (c, i) { return c && cidades.indexOf(c) === i; });
    var s = rotuloSit(x);
    var chips = '<span class="tag sit-' + s[1] + '">' + (x.situacao === "agora" ? '<i class="pulso"></i>' : "") + s[0] + "</span>" +
      (papeis.indexOf("viajante") >= 0 ? '<span class="tag">Viajante</span>' : "") +
      (papeis.indexOf("parceiro") >= 0 ? '<span class="tag mare">Parceiro</span>' : "") +
      (x.teste ? '<span class="tag teste">Conta de teste</span>' : "");
    var pedidos = eParc ? (x.pedidosFeitos || 0) : x.pedidos;
    var idas = eParc ? (x.idasFeitas || 0) : x.idas;
    var num = function (n, um, varios) { return n > 0 ? "<span><b>" + milhar(n) + "</b><small>" + (n === 1 ? um : varios) + "</small></span>" : ""; };
    var nums = num(x.conversas, "conversa", "conversas") + num(pedidos, "pedido", "pedidos") + num(idas, "ida com QR", "idas com QR") + (eParc ? num(x.pedidos, "recebido", "recebidos") : "");
    return '<div class="pessoa-c' + (x.situacao === "agora" ? " agora" : "") + '" data-ir="' + esc(ir) + '" tabindex="0" role="link">' +
      '<div class="pc-topo"><span class="pc-foto' + (eParc ? " parc" : "") + '">' + (iniciais ? "<i>" + esc(iniciais) + "</i>" : ic(eParc ? "i-lugar" : "i-gente")) + foto + "</span>" +
      '<span class="pc-nome"><b>' + nome + "</b><small>" + sub + "</small></span></div>" +
      '<div class="pc-chips">' + chips + "</div>" +
      '<div class="pc-cid">' + ic("i-lugar") + (cidades.length ? esc(cidades.slice(0, 3).join(", ")) + (cidades.length > 3 ? " +" + (cidades.length - 3) : "") : '<span class="calmo">ainda sem cidade</span>') + "</div>" +
      (nums ? '<div class="pc-nums">' + nums + "</div>" : '<div class="pc-nums vazio-c">' + (x.primeiro ? "Conta criada em " + esc(dataCurta(x.primeiro)) : "Conta nova") + "</div>") +
      '<div class="pc-pe">' + (x.ultima ? "Última atividade " + esc(/^há|agora|ontem/.test(haQuanto(x.ultima)) ? haQuanto(x.ultima) : dataCurta(x.ultima)) : "Sem atividade ainda") + "</div></div>";
  }
  function filtrosUso(f) {
    var op = function (lista, atual) { return lista.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(atual || "") === o[0] ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); };
    return '<div class="filtros-u uma-linha">' +
      '<label class="busca">' + ic("i-lupa") + '<input id="s-q" placeholder="Buscar pessoa ou cidade" value="' + esc(f.q || "") + '"></label>' +
      '<select id="s-tipo" aria-label="Quem">' + op([["", "Todos"], ["viajantes", "Viajantes"], ["parceiros", "Parceiros"]], f.tipo) + "</select>" +
      '<select id="s-ativo" aria-label="Quando">' + op([["", "Sempre"], ["agora", "Agora (15 min)"], ["hoje", "Hoje"], ["semana", "7 dias"], ["parados", "Há mais tempo"]], f.ativo) + "</select>" +
      '<select id="s-cidade" aria-label="Cidade">' + op([["", "Cidades"]].concat(uso.cidades.map(function (c) { return [c, c]; })), f.cidade) + "</select>" +
      '<select id="s-ordem" aria-label="Ordem">' + op([["recentes", "Recentes"], ["antigos", "Antigos"], ["conversas", "Conversas"], ["pedidos", "Pedidos"], ["nome", "Nome"]], f.ordem || "recentes") + "</select>" +
      '<select id="s-acao" aria-label="Uso">' + op([["", "Tudo"], ["so", "Só conversou"], ["pediu", "Já pediu"]], f.soConversou ? "so" : f.pediu ? "pediu" : "") + "</select></div>";
  }
  function pedirUso(f, pagina) {
    return api("GET", "/admin/borai/uso?" + qs({ q: f.q, tipo: f.tipo, ativo: f.ativo, cidade: f.cidade, ordem: f.ordem, soConversou: f.soConversou ? "sim" : "", pediu: f.pediu ? "sim" : "", pagina: pagina, tamanho: 50 }));
  }
  function placarUso(p) {
    var v = p.viajantes, pa = p.parceiros;
    var quem = function (a, b) { return milhar(a) + " viajante" + (a === 1 ? "" : "s") + " · " + milhar(b) + " parceiro" + (b === 1 ? "" : "s"); };
    return faixa([
      ["i-raio", "Ativos agora", milhar(v.agora + pa.agora), quem(v.agora, pa.agora) + " · últimos 15 minutos", "agora"],
      ["i-check", "Ativos hoje", milhar(v.hoje + pa.hoje), quem(v.hoje, pa.hoje) + " · desde a meia-noite"],
      ["i-guia", "Ativos em 7 dias", milhar(v.semana + pa.semana), quem(v.semana, pa.semana)],
      ["i-gente", "Todos que já usaram", milhar(p.pessoas ? p.pessoas.total : v.total + pa.total), quem(v.total, pa.total) + (p.pessoas && p.pessoas.total < v.total + pa.total ? " · quem é os dois conta uma vez" : "")],
    ]);
  }
  function telaUso(p) {
    uso.f = { q: p.q || "", tipo: p.tipo || "", ativo: p.ativo || "", cidade: p.cidade || "", ordem: p.ordem || "", soConversou: p.so === "sim", pediu: p.pediu === "sim" };
    uso.pagina = 1;
    carregando("uso");
    pedirUso(uso.f, 1).then(function (d) {
      uso.itens = d.itens; uso.total = d.total; uso.cidades = d.cidades || [];
      casca("uso",
        '<div class="cabeca"><div><h1>Quem está usando o Boraí</h1><p>Viajantes e parceiros, inclusive quem só conversou com o concierge.</p></div>' +
        '<button type="button" class="bt claro" id="s-atualizar">' + ic("i-raio") + "Atualizar</button></div>" +
        placarUso(d.placar) + filtrosUso(uso.f) +
        '<div class="conta-u" id="s-conta"></div><div class="lista-u" id="s-lista"></div><div class="mais-u" id="s-mais"></div>');
      pintarUso();
      ligarUso();
      document.getElementById("s-atualizar").onclick = function () { telaUso(lerHash().p); };
    }).catch(function (e) { falhou("uso", e); });
  }
  function pintarUso() {
    document.getElementById("s-conta").textContent = milhar(uso.total) + (uso.total === 1 ? " pessoa" : " pessoas") + " com esses filtros";
    var lista = document.getElementById("s-lista");
    lista.className = "grade-pessoas" + (uso.itens.length && uso.itens.length < 3 ? " poucos" : "");
    var semFiltro = !uso.f.q && !uso.f.tipo && !uso.f.ativo && !uso.f.cidade && !uso.f.soConversou && !uso.f.pediu;
    lista.innerHTML = uso.itens.length ? uso.itens.map(cartaoUso).join("") + (semFiltro && uso.total < 4 ? '<div class="pessoa-c convite"><span class="pc-foto">' + ic("i-raio") + '</span><b>Quem criar a conta aparece aqui sozinho</b><small>Basta abrir o app do Boraí com a conta: nome, foto e o que a pessoa faz no app entram aqui, sem ninguém cadastrar nada.</small></div>' : "") : '<div class="vazio"><b>Ninguém com esses filtros</b>Tente tirar um filtro ou mudar a busca.</div>';
    document.getElementById("s-mais").innerHTML = uso.itens.length < uso.total ? '<button type="button" class="bt claro" id="s-carregar">Mostrar mais ' + Math.min(50, uso.total - uso.itens.length) + "</button>" : "";
    var b = document.getElementById("s-carregar");
    if (b) b.onclick = function () { b.disabled = true; pedirUso(uso.f, ++uso.pagina).then(function (d) { uso.itens = uso.itens.concat(d.itens); uso.total = d.total; pintarUso(); }); };
  }
  function ligarUso() {
    var t;
    var aplicar = function () {
      var g = function (id) { var el = document.getElementById(id); return el ? (el.type === "checkbox" ? el.checked : el.value) : ""; };
      uso.f = { q: g("s-q"), tipo: g("s-tipo"), ativo: g("s-ativo"), cidade: g("s-cidade"), ordem: g("s-ordem"), soConversou: g("s-acao") === "so", pediu: g("s-acao") === "pediu" };
      uso.pagina = 1;
      history.replaceState(null, "", "#uso?" + qs({ q: uso.f.q, tipo: uso.f.tipo, ativo: uso.f.ativo, cidade: uso.f.cidade, ordem: uso.f.ordem, so: uso.f.soConversou ? "sim" : "", pediu: uso.f.pediu ? "sim" : "" }));
      pedirUso(uso.f, 1).then(function (d) { uso.itens = d.itens; uso.total = d.total; pintarUso(); }).catch(function (e) { avisar(e.message, true); });
    };
    app.querySelectorAll(".filtros-u select, .filtros-u input[type=checkbox]").forEach(function (el) { el.onchange = aplicar; });
    document.getElementById("s-q").oninput = function () { clearTimeout(t); t = setTimeout(aplicar, 250); };
  }
  // a linha inteira abre a ficha (o botão Conversas dentro dela abre as conversas)
  document.addEventListener("click", function (e) {
    var li = e.target.closest && e.target.closest(".linha-uso[data-ir], .pessoa-c[data-ir]");
    if (li && !e.target.closest("a,button")) location.hash = li.dataset.ir;
  });
  document.addEventListener("keydown", function (e) {
    var li = e.target.closest && e.target.closest(".linha-uso[data-ir], .pessoa-c[data-ir]");
    if (li && e.key === "Enter") location.hash = li.dataset.ir;
  });

  // ── Conversas (só o dono; só leitura; cada abertura fica no Histórico) ──
  var QUEM_FALA = { pessoa: "Pessoa", bot: "Concierge", equipe: "Time", sistema: "Sistema" };
  function nomeNaConversa(x) {
    if (x.tipo === "visitante") return "Visitantes sem conta";
    return (x.nome ? esc(x.nome) : '<span class="sem-nome">Sem nome no app</span>') + (x.tipo === "viajante" ? ' <em class="codigo">' + esc(x.codigo) + "</em>" : "");
  }
  function avConversa(x) { return '<span class="av ' + (x.tipo === "parceiro" ? "parc" : "") + '">' + (x.tipo === "parceiro" ? ic("i-lugar") : x.tipo === "visitante" ? ic("i-gente") : x.nome ? inicial(x.nome) : ic("i-gente")) + "</span>"; }
  function diaBR(d) { return String(d || "").split("-").reverse().join("/"); }
  function hora(iso) { var d = new Date(iso); return isNaN(d) ? "" : d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
  var PRIVACIDADE_CONVERSAS = '<p class="aviso-priv">' + ic("i-alerta") + "<span><b>Só você vê esta tela.</b> As conversas são só para leitura: o registro tem corrente de conferência e não muda. Cada conversa aberta e cada busca ficam no Histórico (quem, qual e quando), sem o texto. Use só para melhorar o concierge e ajudar quem pediu ajuda.</span></p>";
  var conv = { pagina: 1, itens: [], total: 0, codigo: "" };
  function linhaConversa(x) {
    return '<a class="linha-u linha-conv" href="#conversas/' + encodeURIComponent(x.codigo) + "/" + encodeURIComponent(x.dia) + '">' + avConversa(x) +
      '<span class="lu-nome"><b>' + nomeNaConversa(x) + "</b><small>" + (x.tipo === "parceiro" ? "Parceiro" : x.tipo === "visitante" ? "Quem usa o app sem entrar na conta" : "Viajante") + "</small></span>" +
      '<span class="lu-num"><b>' + esc(diaBR(x.dia)) + "</b><small>" + esc(hora(x.primeira)) + " – " + esc(hora(x.ultima)) + "</small></span>" +
      '<span class="lu-num"><b>' + milhar(x.falas) + "</b><small>mensagens</small></span>" +
      '<span class="lu-num"><b>' + milhar(x.conversas) + "</b><small>" + (x.conversas === 1 ? "conversa" : "conversas") + "</small></span>" +
      '<span class="lu-acao"><small class="calmo">' + haQuanto(x.ultima) + "</small>" + ic("i-voltar", "seta") + "</span></a>";
  }
  function telaConversas(p) {
    if (estado.eu.papel !== "dono") return casca("conversas", '<div class="vazio"><b>Só o fundador lê as conversas</b>As conversas com o concierge ficam guardadas no motor e só o dono abre.</div>');
    conv.codigo = p.codigo || "";
    conv.pagina = 1;
    carregando("conversas");
    api("GET", "/admin/borai/conversas?" + qs({ codigo: conv.codigo, pagina: 1, tamanho: 50 })).then(function (d) {
      conv.itens = d.itens; conv.total = d.total;
      var de = conv.codigo && d.itens[0] ? " de " + nomeNaConversa(d.itens[0]) : "";
      casca("conversas",
        (conv.codigo ? '<a class="voltar" href="#conversas">' + ic("i-voltar") + " Todas as conversas</a>" : "") +
        '<div class="cabeca"><div><h1>Conversas' + de + "</h1><p>O que cada pessoa falou com o concierge, por dia.</p></div></div>" +
        PRIVACIDADE_CONVERSAS +
        '<form class="filtros-u" id="c-busca" autocomplete="off"><label class="busca larga">' + ic("i-lupa") + '<input id="c-q" placeholder="Buscar palavras nas conversas (ex.: Ubatuba, aniversário)" maxlength="80"></label><button class="bt" type="submit">Buscar</button></form>' +
        '<div id="c-achados"></div>' +
        '<div class="conta-u" id="c-conta"></div><div class="lista-u" id="c-lista"></div><div class="mais-u" id="c-mais"></div>');
      pintarConversas();
      document.getElementById("c-busca").onsubmit = function (e) {
        e.preventDefault();
        var q = document.getElementById("c-q").value.trim(), alvo = document.getElementById("c-achados");
        if (q.length < 2) return avisar("Escreva pelo menos 2 letras.", true);
        alvo.innerHTML = '<div class="carregando pequeno"><div><div class="onda"></div>Buscando…</div></div>';
        // a palavra buscada vai no corpo do pedido: nunca no endereço da página
        api("POST", "/admin/borai/conversas/busca", { q: q }).then(function (r) {
          var termo = q.toLowerCase();
          alvo.innerHTML = '<div class="cartao secao achados"><h2>' + milhar(r.itens.length) + (r.itens.length === 1 ? " trecho achado" : " trechos achados") + (r.itens.length >= 40 ? ' <small class="calmo">(os 40 mais recentes)</small>' : "") + '</h2><ul class="feed-lista">' +
            (r.itens.length ? r.itens.map(function (x) {
              var t = esc(x.trecho), i = t.toLowerCase().indexOf(esc(termo));
              if (i >= 0) t = t.slice(0, i) + "<mark>" + t.slice(i, i + esc(termo).length) + "</mark>" + t.slice(i + esc(termo).length);
              return '<li class="ev"><span class="ev-ic ' + (x.quem === "pessoa" ? "sol" : "mare") + '">' + ic("i-balao") + '</span><div class="ev-txt"><div>' + t + "</div><small>" + nomeNaConversa(x) + " · " + esc(QUEM_FALA[x.quem] || x.quem) + " · " + esc(diaBR(x.dia)) + " às " + esc(hora(x.quando)) + '</small></div><a class="ev-ir" href="#conversas/' + encodeURIComponent(x.codigo) + "/" + encodeURIComponent(x.dia) + '" title="Abrir a conversa">' + ic("i-voltar") + "</a></li>";
            }).join("") : '<li class="feed-vazio">' + ic("i-lupa") + "<div><b>Nada achado</b></div></li>") + "</ul></div>";
        }).catch(function (e2) { alvo.innerHTML = ""; avisar(e2.message, true); });
      };
    }).catch(function (e) { falhou("conversas", e); });
  }
  function pintarConversas() {
    document.getElementById("c-conta").textContent = milhar(conv.total) + (conv.total === 1 ? " conversa (pessoa e dia)" : " conversas (pessoa e dia)");
    document.getElementById("c-lista").innerHTML = conv.itens.length ? conv.itens.map(linhaConversa).join("") : '<div class="vazio"><b>Nenhuma conversa ainda</b>Aparece aqui quem conversar com o concierge no app.</div>';
    document.getElementById("c-mais").innerHTML = conv.itens.length < conv.total ? '<button type="button" class="bt claro" id="c-carregar">Mostrar mais ' + Math.min(50, conv.total - conv.itens.length) + "</button>" : "";
    var b = document.getElementById("c-carregar");
    if (b) b.onclick = function () { b.disabled = true; api("GET", "/admin/borai/conversas?" + qs({ codigo: conv.codigo, pagina: ++conv.pagina, tamanho: 50 })).then(function (d) { conv.itens = conv.itens.concat(d.itens); conv.total = d.total; pintarConversas(); }); };
  }
  function balaoConversa(f) {
    var lado = f.quem === "pessoa" ? "dele" : f.quem === "bot" ? "nosso" : "meio";
    return '<li class="fala ' + lado + '"><div class="fala-txt">' + esc(f.texto).replace(/\n/g, "<br>") + '</div><small>' + esc(QUEM_FALA[f.quem] || f.quem) + " · " + esc(hora(f.quando)) + "</small></li>";
  }
  function telaUmaConversa(codigo, dia) {
    if (estado.eu.papel !== "dono") return telaConversas({});
    carregando("conversas");
    api("POST", "/admin/borai/conversas/ler", { codigo: codigo, dia: dia }).then(function (r) {
      var falas = r.falas.slice();
      var selo = r.integro ? (r.integro.ok ? '<span class="tag ok">' + ic("i-check") + "Registro conferido: corrente inteira (" + milhar(r.integro.linhas) + " linhas no dia)</span>" : '<span class="tag alerta">' + ic("i-alerta") + "A corrente deste dia não fecha na linha " + esc(r.integro.linha) + "</span>") : "";
      var dias = (r.dias || []).map(function (d) { return '<a class="chip-dia' + (d.dia === r.dia ? " ativo" : "") + '" href="#conversas/' + encodeURIComponent(r.codigo) + "/" + encodeURIComponent(d.dia) + '">' + esc(diaBR(d.dia)) + " <b>" + milhar(d.falas) + "</b></a>"; }).join("");
      casca("conversas",
        '<a class="voltar" href="#conversas?codigo=' + encodeURIComponent(r.codigo) + '">' + ic("i-voltar") + " Conversas desta pessoa</a>" +
        '<div class="viajante-topo">' + avConversa(r).replace('class="av', 'class="av grande') + "<div><h1>" + nomeNaConversa(r) + '</h1><p class="calmo">Conversa de ' + esc(diaBR(r.dia)) + (r.tipo === "viajante" && r.codigo ? ' · <a href="#viajante/' + encodeURIComponent(r.codigo) + '">ficha do viajante</a>' : r.tipo === "parceiro" ? ' · <a href="#lugar/' + encodeURIComponent(r.codigo) + '">ficha do lugar</a>' : "") + "</p></div></div>" +
        PRIVACIDADE_CONVERSAS +
        '<div class="conv-topo">' + selo + (dias ? '<div class="dias-conv"><span class="calmo">Outros dias:</span>' + dias + "</div>" : "") + "</div>" +
        '<div class="cartao conversa"><ul class="falas" id="c-falas">' + falas.map(balaoConversa).join("") + '</ul><div class="mais-u" id="c-mais-falas"></div></div>' +
        (r.tipo === "viajante" && /^V[0-9A-F]{6}$/.test(r.codigo || "") ? '<div class="excluir-conv"><div><b>A pessoa pediu para apagar os dados?</b><span class="calmo">As conversas dela somem do painel e a memória do concierge é apagada. O registro lacrado não é reescrito: ele sai inteiro pelo prazo de 12 meses.</span></div><button type="button" class="bt perigo claro" id="b-excluir-conv">Excluir as conversas desta pessoa</button></div>' : ""));
      var bx = document.getElementById("b-excluir-conv");
      if (bx) bx.onclick = function () {
        pedir({ titulo: "Excluir as conversas de " + r.codigo + "?", texto: "Use só quando a própria pessoa pediu a exclusão. Não dá para desfazer pelo painel. Para confirmar, escreva o código " + r.codigo + ".", html: '<label class="campo"><span>Código da pessoa</span><input name="confirmo" autocomplete="off" required maxlength="7" placeholder="escreva o código"></label>', botao: "Excluir de vez", perigo: true }, function (form) {
          return api("POST", "/admin/borai/conversas/excluir", { codigo: r.codigo, confirmo: form.confirmo.value }).then(function () { avisar("Conversas excluídas do painel e da memória do concierge."); location.hash = "#conversas"; });
        });
      };
      var mais = function (prox) {
        var el = document.getElementById("c-mais-falas");
        el.innerHTML = prox ? '<button type="button" class="bt claro">Mostrar o resto da conversa</button>' : "";
        if (prox) el.firstChild.onclick = function () {
          el.firstChild.disabled = true;
          api("POST", "/admin/borai/conversas/ler", { codigo: codigo, dia: dia, desde: prox }).then(function (r2) {
            document.getElementById("c-falas").insertAdjacentHTML("beforeend", r2.falas.map(balaoConversa).join(""));
            mais(r2.proximo);
          }).catch(function (e) { avisar(e.message, true); });
        };
      };
      mais(r.proximo);
    }).catch(function (e) { falhou("conversas", e); });
  }

  // ── momentos (tudo o que está por trás dos números) ────────────────
  var mom = { tipo: "chegada,desconto", q: "", pagina: 1, itens: [], total: 0 };
  function telaMomentos(p) {
    mom.tipo = p.tipo != null ? p.tipo : "chegada,desconto";
    mom.q = p.q || "";
    mom.pagina = 1;
    carregando("central");
    var buscar = function (pagina) { return api("GET", "/admin/borai/acontecimentos?" + qs({ tipo: mom.tipo, q: mom.q, pagina: pagina, tamanho: 50 })); };
    buscar(1).then(function (d) {
      mom.itens = d.itens; mom.total = d.total;
      var chips = [["chegada,desconto", "Férias e momentos"], ["", "Tudo"], ["reserva,borai", "Reservas"], ["chegada", "Chegadas"], ["comentario", "Comentários"], ["desconto", "Descontos"], ["parceiro", "Parceiros novos"]].map(function (c) {
        return '<button type="button" class="chip ' + (mom.tipo === c[0] ? "ativo" : "") + '" data-mom="' + c[0] + '">' + c[1] + "</button>";
      }).join("");
      casca("central",
        '<a class="voltar" href="#central">' + ic("i-voltar") + " Central Boraí</a>" +
        '<div class="cabeca"><div><h1>Tudo o que aconteceu no Boraí</h1><p>Cada momento por trás dos números, do mais novo ao mais antigo.</p></div></div>' +
        '<div class="cartao"><div class="feed-topo"><label class="busca larga">' + ic("i-lupa") + '<input id="m-q" placeholder="Buscar pelo lugar, cidade ou comentário" value="' + esc(mom.q) + '"></label><div class="chips">' + chips + '</div></div><div class="conta-u" id="m-conta"></div><ul class="feed-lista" id="m-lista"></ul><div class="mais-u" id="m-mais"></div></div>');
      var pintar = function () {
        document.getElementById("m-conta").textContent = milhar(mom.total) + (mom.total === 1 ? " momento" : " momentos");
        var salva = central.dados; central.dados = { aoVivo: mom.itens }; var f = central.filtro; central.filtro = "";
        var vs = central.vistos; central.vistos = null;
        document.getElementById("m-lista").innerHTML = feedHtml(500);
        central.dados = salva; central.filtro = f; central.vistos = vs;
        document.getElementById("m-mais").innerHTML = mom.itens.length < mom.total ? '<button type="button" class="bt claro" id="m-carregar">Mostrar mais</button>' : "";
        var b = document.getElementById("m-carregar");
        if (b) b.onclick = function () { b.disabled = true; buscar(++mom.pagina).then(function (d2) { mom.itens = mom.itens.concat(d2.itens); mom.total = d2.total; pintar(); }); };
      };
      var refazer = function () {
        history.replaceState(null, "", "#momentos?" + qs({ tipo: mom.tipo, q: mom.q }));
        mom.pagina = 1;
        buscar(1).then(function (d2) { mom.itens = d2.itens; mom.total = d2.total; pintar(); });
      };
      app.querySelectorAll("[data-mom]").forEach(function (b) { b.onclick = function () { mom.tipo = b.dataset.mom; app.querySelectorAll("[data-mom]").forEach(function (x) { x.classList.toggle("ativo", x === b); }); refazer(); }; });
      var t; document.getElementById("m-q").oninput = function (e) { clearTimeout(t); t = setTimeout(function () { mom.q = e.target.value; refazer(); }, 250); };
      pintar();
    }).catch(function (e) { falhou("central", e); });
  }

  // ── Raspadinha Boraí: a promoção do Boraí (a tela fica em js/raspadinha.js) ──
  function telaRaspadinha() {
    if (!window.BoraiRaspadinha) return falhou("raspadinha", new Error("A tela da raspadinha não carregou. Recarregue a página."));
    window.BoraiRaspadinha({ casca: casca, carregando: carregando, falhou: falhou, api: api, esc: esc, ic: ic, avisar: avisar, pedir: pedir, faixa: faixa, milhar: milhar, reais: reais, data: data, eu: estado.eu, demo: !!estado.demo, contar: contarRevisoes });
  }
  // contador de pedidos de revisão do repasse no menu (o motor manda em /resumo como revisoesRepasse)
  function contarRevisoes(n) {
    estado.resumo = estado.resumo || {};
    estado.resumo.revisoesRepasse = n;
    var a = document.querySelector('.nav a[href="#raspadinha"]');
    if (!a) return;
    var s = a.querySelector(".conta");
    if (!n) { if (s) s.remove(); return; }
    if (!s) { s = document.createElement("span"); s.className = "conta"; a.appendChild(s); }
    s.textContent = n;
  }

  // ── rotas ──────────────────────────────────────────────────────────
  function rotear() {
    if (!estado.eu) return;
    var lh = lerHash(), h = lh.rota;
    if (estado.demo && TELAS_DA_DEMO.indexOf(h) < 0) return telaForaDaDemo();
    var lado = document.getElementById("lado");
    if (lado) lado.classList.remove("aberto");
    if (h.indexOf("lugar/") === 0) return telaLugar(decodeURIComponent(h.slice(6)));
    if (h.indexOf("viajante/") === 0) return telaViajante(decodeURIComponent(h.slice(9)));
    if (h === "usuarios" || h.indexOf("usuarios/") === 0) return telaUsuarios(h.slice(9), lh.p);
    if (h === "momentos") return telaMomentos(lh.p);
    if (h === "uso") return telaUso(lh.p);
    if (h.indexOf("conversas/") === 0 && CONVERSAS_NO_AR) { var cd = h.slice(10).split("/"); return telaUmaConversa(decodeURIComponent(cd[0] || ""), decodeURIComponent(cd[1] || "")); }
    if (h === "conversas" && CONVERSAS_NO_AR) return telaConversas(lh.p);
    if (h.indexOf("chegadas/") === 0) return telaUmaChegada(decodeURIComponent(h.slice(9)));
    if (h === "raspadinha") return telaRaspadinha();
    var t = { central: telaCentral, chegadas: telaChegadas, avisos: telaAvisos, parceiros: telaParceiros, selos: telaSelos, indicacao: telaIndicacao, selecoes: telaSelecoes, especiais: telaEspeciais, time: telaTime, historico: telaHistorico }[h];
    if (h === "parceiros") estado.pagina = 1;
    if (!estado.resumo && h !== "" && h !== "inicio") atualizarResumo().catch(function () {});
    (t || telaInicio)();
  }

  function abrir() {
    if (!location.hash) location.hash = "#inicio";
    rotear();
    boasVindas();
  }

  window.addEventListener("hashchange", rotear);
  // a linha inteira do "Agora no Boraí" abre a ficha
  document.addEventListener("click", function (e) {
    var li = e.target.closest && e.target.closest(".ev[data-ir]");
    if (li && !e.target.closest("a,button")) location.hash = li.dataset.ir;
  });

  app.innerHTML = '<div class="carregando"><div><div class="onda"></div>Abrindo o painel…</div></div>';
  acharMotor().then(function (m) {
    estado.motor = m;
    if (!estado.passe) return telaEntrar("");
    return api("GET", "/admin/borai/eu").then(function (eu) { estado.eu = eu; abrir(); }).catch(function () { telaEntrar(""); });
  }).catch(function () {
    app.innerHTML = '<main class="entrar"><div class="entrar-caixa"><img class="logo" src="/assets/marca/borai-logo.svg?v=2" alt="Boraí"><h1>Motor fora do ar</h1><p>Não achei o endereço do motor agora. Tente de novo em instantes.</p><button class="bt largo" onclick="location.reload()">Tentar de novo</button></div></main>';
  });
})();
