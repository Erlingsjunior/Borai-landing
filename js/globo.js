/* Globo da Central Boraí: um globo 3D desenhado à mão (projeção ortográfica num canvas), sem biblioteca.
 * Os continentes vêm de /assets/painel/terra-pontos.json (lista plana lat,lng,lat,lng… feita do Natural Earth, domínio público);
 * sem o arquivo, o globo aparece só com o oceano e as linhas. Os pontinhos amarelos são onde o Boraí está.
 * Gira sozinho devagar; dá para arrastar; "Ver o Brasil" volta para cá. */
(function () {
  "use strict";
  var RAD = Math.PI / 180;
  var BRASIL = { lon: -47, lat: -17 };
  var calmo = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var terraCache = null;

  function carregarTerra() {
    if (terraCache) return terraCache;
    terraCache = fetch("/assets/painel/terra-pontos.json", { cache: "force-cache" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; });
    return terraCache;
  }

  window.BoraiGlobo = function (canvas, aoPassar) {
    var ctx = canvas.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var lon = BRASIL.lon + 70, lat = BRASIL.lat; // começa longe e gira até o Brasil
    var alvo = { lon: BRASIL.lon, lat: BRASIL.lat }; // para onde está indo (null = girando livre)
    var pontos = [], terra = null, arrasto = null, ultimoToque = 0, antes = performance.now(), vivo = true, visiveis = [];

    carregarTerra().then(function (t) { terra = t; });

    function medir() {
      var r = canvas.getBoundingClientRect();
      var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }

    // ortográfica: devolve [x, y, profundidade] ou null se estiver do outro lado
    function proj(la, lo, R, cx, cy, sf0, cf0) {
      var f = la * RAD, l = (lo - lon) * RAD;
      var cf = Math.cos(f), sf = Math.sin(f), cl = Math.cos(l);
      var z = sf0 * sf + cf0 * cf * cl;
      if (z < 0) return null;
      return [cx + R * cf * Math.sin(l), cy - R * (cf0 * sf - sf0 * cf * cl), z];
    }

    function linha(lista, R, cx, cy, sf0, cf0) {
      var aberto = false;
      for (var i = 0; i < lista.length; i++) {
        var p = proj(lista[i][0], lista[i][1], R, cx, cy, sf0, cf0);
        if (!p) { aberto = false; continue; }
        if (!aberto) { ctx.moveTo(p[0], p[1]); aberto = true; } else ctx.lineTo(p[0], p[1]);
      }
    }

    function quadro(agora) {
      if (!vivo) return;
      if (!canvas.isConnected) { vivo = false; return; }
      var dt = Math.min(64, agora - antes);
      antes = agora;
      medir();
      var W = canvas.width, H = canvas.height, R = Math.min(W, H) * 0.43, cx = W / 2, cy = H / 2;

      if (!arrasto) {
        if (alvo) {
          var d = ((alvo.lon - lon + 540) % 360) - 180;
          lon += d * Math.min(1, dt * 0.0022);
          lat += (alvo.lat - lat) * Math.min(1, dt * 0.0022);
          if (Math.abs(d) < 0.05 && Math.abs(alvo.lat - lat) < 0.05) alvo = null;
        } else if (!calmo && agora - ultimoToque > 5000) {
          lon += dt * 0.0035; // uma volta a cada ~100 s
        }
      }
      var f0 = lat * RAD, sf0 = Math.sin(f0), cf0 = Math.cos(f0);
      ctx.clearRect(0, 0, W, H);

      // brilho em volta (atmosfera)
      var halo = ctx.createRadialGradient(cx, cy, R * 0.96, cx, cy, R * 1.22);
      halo.addColorStop(0, "rgba(120,205,240,.34)");
      halo.addColorStop(0.35, "rgba(80,170,220,.12)");
      halo.addColorStop(1, "rgba(60,150,210,0)");
      ctx.fillStyle = halo;
      ctx.beginPath(); ctx.arc(cx, cy, R * 1.22, 0, Math.PI * 2); ctx.fill();

      // oceano
      var mar = ctx.createRadialGradient(cx - R * 0.38, cy - R * 0.42, R * 0.05, cx, cy, R);
      mar.addColorStop(0, "#2A7FA3");
      mar.addColorStop(0.45, "#0F4C6B");
      mar.addColorStop(1, "#06233A");
      ctx.fillStyle = mar;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

      // linhas (a cada 20°)
      ctx.lineWidth = 1 * dpr;
      ctx.strokeStyle = "rgba(255,255,255,.075)";
      ctx.beginPath();
      var la, lo, seg;
      for (la = -60; la <= 60; la += 20) { seg = []; for (lo = -180; lo <= 180; lo += 4) seg.push([la, lo]); linha(seg, R, cx, cy, sf0, cf0); }
      for (lo = -180; lo < 180; lo += 20) { seg = []; for (la = -84; la <= 84; la += 4) seg.push([la, lo]); linha(seg, R, cx, cy, sf0, cf0); }
      ctx.stroke();
      // linha do equador, um pouco mais forte
      ctx.strokeStyle = "rgba(255,255,255,.12)";
      ctx.beginPath(); seg = []; for (lo = -180; lo <= 180; lo += 3) seg.push([0, lo]); linha(seg, R, cx, cy, sf0, cf0); ctx.stroke();

      // continentes em pontinhos
      if (terra && terra.length) {
        var tam = Math.max(1, 1.25 * dpr * (R / (300 * dpr)));
        for (var i = 0; i < terra.length; i += 2) {
          var p = proj(terra[i], terra[i + 1], R, cx, cy, sf0, cf0);
          if (!p) continue;
          ctx.fillStyle = "rgba(205,232,244," + (0.18 + 0.62 * p[2]).toFixed(3) + ")";
          ctx.fillRect(p[0] - tam / 2, p[1] - tam / 2, tam, tam);
        }
      }

      // pontinhos do Boraí: minúsculos, amarelos, com um pulso leve
      visiveis = [];
      var pulso = calmo ? 0.5 : (Math.sin(agora / 520) + 1) / 2;
      for (var k = 0; k < pontos.length; k++) {
        var q = pontos[k], pp = proj(q.lat, q.lng, R, cx, cy, sf0, cf0);
        if (!pp) continue;
        var forte = q.reais > 0;
        var r0 = (forte ? 2.1 : 1.5) * dpr;
        ctx.fillStyle = "rgba(255,200,70," + ((forte ? 0.22 : 0.12) + 0.16 * pulso * pp[2]).toFixed(3) + ")";
        ctx.beginPath(); ctx.arc(pp[0], pp[1], r0 * (2.6 + 1.6 * pulso), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = forte ? "#FFD25E" : "rgba(255,214,110,.85)";
        ctx.beginPath(); ctx.arc(pp[0], pp[1], r0, 0, Math.PI * 2); ctx.fill();
        visiveis.push({ x: pp[0] / dpr, y: pp[1] / dpr, ponto: q });
      }

      // luz na borda e sombra do lado da noite
      var sombra = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.5, cx, cy, R * 1.02);
      sombra.addColorStop(0, "rgba(0,0,0,0)");
      sombra.addColorStop(1, "rgba(0,8,18,.42)");
      ctx.fillStyle = sombra;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(170,225,250,.35)";
      ctx.lineWidth = 1.2 * dpr;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();

      requestAnimationFrame(quadro);
    }

    // arrastar para girar
    canvas.addEventListener("pointerdown", function (e) {
      var r = canvas.getBoundingClientRect();
      arrasto = { x: e.clientX, y: e.clientY, lon: lon, lat: lat, R: Math.min(r.width, r.height) * 0.43 };
      alvo = null;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add("arrastando");
    });
    canvas.addEventListener("pointermove", function (e) {
      if (arrasto) {
        lon = arrasto.lon - ((e.clientX - arrasto.x) / arrasto.R) * 57.3;
        lat = Math.max(-75, Math.min(75, arrasto.lat + ((e.clientY - arrasto.y) / arrasto.R) * 57.3));
        ultimoToque = performance.now();
        return;
      }
      if (!aoPassar) return;
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, melhor = null, dist = 12;
      visiveis.forEach(function (v) { var d = Math.hypot(v.x - x, v.y - y); if (d < dist) { dist = d; melhor = v; } });
      aoPassar(melhor && melhor.ponto, x, y);
    });
    function soltar() { arrasto = null; ultimoToque = performance.now(); canvas.classList.remove("arrastando"); }
    canvas.addEventListener("pointerup", soltar);
    canvas.addEventListener("pointercancel", soltar);
    canvas.addEventListener("pointerleave", function () { if (aoPassar && !arrasto) aoPassar(null); });

    requestAnimationFrame(quadro);
    return {
      pontos: function (p) { pontos = p || []; },
      brasil: function () { alvo = { lon: BRASIL.lon, lat: BRASIL.lat }; ultimoToque = performance.now(); },
      parar: function () { vivo = false; },
    };
  };
})();
