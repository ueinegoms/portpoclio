/* O olho (porta fiel de Olho.qml + OlhoFerramentas.qml) pra navegador.
   Determinístico: o estado só avança em tick() (33 ms), com sorteio semeado, então o mesmo roteiro
   gera sempre os mesmos quadros (o gerador do GIF usa isso). Tudo desenhado num canvas só, em
   coordenadas do olho (0,0 = canto do olho de 100x100). */
(function (G) {
  const TAU = Math.PI * 2;
  const TERRAS = [
    [-168,66,-156,71,-128,70,-95,72,-82,73,-80,63,-94,59,-82,52,-79,62,-64,60,-56,52,-66,45,-75,38,-81,31,-80,25,-84,30,-97,26,-97,19,-87,21,-88,15,-83,9,-78,8,-86,12,-105,20,-115,30,-124,40,-124,48,-135,58,-150,61,-165,55,-158,59],
    [-78,8,-72,12,-60,10,-50,0,-35,-6,-39,-15,-48,-26,-58,-35,-65,-41,-69,-52,-74,-52,-72,-35,-70,-18,-81,-6,-80,1],
    [-52,60,-43,60,-22,70,-18,76,-32,83,-62,82,-72,78,-55,70],
    [-17,15,-17,21,-6,36,10,37,20,31,32,31,43,12,51,12,40,-3,40,-15,32,-29,19,-35,12,-17,9,-1,9,4,-8,4],
    [-10,36,-9,43,-2,44,-5,48,8,54,10,58,5,59,14,68,28,71,60,69,75,73,105,77,140,73,180,69,178,65,163,60,156,51,142,59,135,54,140,46,127,35,122,40,121,30,108,20,109,11,103,2,98,8,94,17,87,22,80,13,77,8,72,20,67,25,57,25,48,30,56,24,57,18,43,13,35,28,36,36,27,37,23,38,19,42,13,45,18,40,15,38,8,44,3,43],
    [114,-22,122,-17,130,-12,137,-12,142,-11,146,-19,153,-26,150,-37,141,-38,132,-32,116,-34],
    [-5,50,1,51,-2,56,-5,58],[44,-25,47,-25,50,-15,49,-12,44,-17],[131,31,140,35,142,43,140,41,133,35],[109,1,117,7,119,1,114,-4]
  ];
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  class Olho {
    constructor(o = {}) { this.bg = o.bg || "#4a2a5e"; this.verde = "#39ff6a"; this.seed = o.seed || 7; this.lado = o.lado || "baixo"; this.reset(); }
    reset() {
      this.rnd = mulberry(this.seed);
      this.quadro = 0; this.tique = 0; this.pt = 0;
      this.modo = ""; this.ouvindo = ""; this.falando = false; this.voz = 0;
      this.open = 1; this.look = 0; this.nuvem = 0; this.pixel = 0; this.rede = 0; this.fase = 0;
      this.blink = -1; this.glance = null; this.fixo = 0; this.proxPisca = 90; this.proxOlhada = 200;
      this.itens = ["mundo", "notícias", "vídeos", "receitas"]; this.bracos = 2;
      this.digitado = ""; this.fonte = ""; this.lido = 0; this.passo = "";
      this.dedos = new Array(18).fill(0);
      this.postos = [
        { lado: 1, oy: 64, x: [30, 72], y: [20, 42] }, { lado: -1, oy: 64, x: [30, 72], y: [20, 42] },
        { lado: 1, oy: 84, x: [60, 96], y: [48, 62] }, { lado: -1, oy: 84, x: [60, 96], y: [48, 62] },
        { lado: 1, oy: 42, x: [6, 32], y: [8, 22] }, { lado: -1, oy: 42, x: [6, 32], y: [8, 22] }];
      this.maos = this.postos.map(p => ({ x: p.x[0], y: p.y[0], ax: p.x[1], ay: p.y[1] }));
      this.giro = 0; this.pinos = []; this.bxs = null; this.extra = [];
    }
    // o que ele escreve na telinha do pczinho (cada passo novo entra embaixo)
    escreve(txt) { if (txt && txt !== this.passo) { this.passo = txt; this.fonte = (this.digitado ? "\n\n" : "") + txt; this.lido = 0; } }
    piscar() { this.blink = 0; }
    olhar(lado, seg) { this.glance = { t: 0, alvo: lado * (6 + this.rnd() * 5), seg: seg || 1.1 }; }
    get digitando() { return this.lido < this.fonte.length; }
    caixa() {  // onde fica o pczinho / mundinho (sem limites de tela: o palco decide o lado)
      const noNote = this.pixel >= this.rede, lado = this.lado, bw = noNote ? 228 : 210, bh = noNote ? 213 : 210;
      const lat = noNote && (lado === "direita" || lado === "esquerda"), W = lat ? 78 + 5 + 228 : bw, H = lat ? 130 : bh;
      let x, y;
      if (lado === "baixo" || lado === "cima") { x = 50 - W / 2; y = lado === "baixo" ? 112 : -12 - H; }
      else { y = -10; x = lado === "direita" ? 140 : -40 - W; }
      return { x, y };
    }
    tick() {
      this.quadro++; this.tique = Math.floor(this.quadro * 33 / 90);
      const ease = (a, alvo, k) => a + (alvo - a) * k;
      this.nuvem = ease(this.nuvem, this.modo === "nuvem" ? 1 : 0, .13);
      this.pixel = ease(this.pixel, this.modo === "codigo" ? 1 : 0, .17);
      this.rede = ease(this.rede, this.modo === "web" ? 1 : 0, .14);
      if (this.nuvem < .002) this.nuvem = 0; if (this.pixel < .002) this.pixel = 0; if (this.rede < .002) this.rede = 0;
      if (this.nuvem > .998) this.nuvem = 1; if (this.pixel > .998) this.pixel = 1; if (this.rede > .998) this.rede = 1;
      this.fase += (this.modo === "web" || this.rede > .05 ? TAU / 9 / 30 * 1 : TAU / 2.4 / 30);
      if (this.quadro % 5 === 0) this.pt++;
      // piscada: 70 ms fecha, 140 ms abre (2 + 4 quadros)
      if (this.blink >= 0) { this.blink++; this.open = this.blink < 2 ? 1 - .95 * this.blink / 2 : this.blink < 6 ? .05 + .95 * (this.blink - 2) / 4 : (this.blink = -1, 1); }
      if (this.autoplay !== false) {
        if (--this.proxPisca <= 0) { this.piscar(); this.proxPisca = 100 + Math.floor(this.rnd() * 140); }
        if (--this.proxOlhada <= 0) { this.olhar(this.rnd() < .5 ? -1 : 1, .7 + this.rnd() * 1.1); this.proxOlhada = 240 + Math.floor(this.rnd() * 500); }
      }
      if (!this.glance) this.look += ((this.fixo || 0) - this.look) * .15;   // olhar parado pra um lado (sem tremer)
      if (this.glance) { // sobe 260 ms, segura, volta 320 ms
        const g = this.glance; g.t++; const sobe = 8, seg = Math.round(g.seg * 30), volta = 10;
        const e = x => x < .5 ? 2 * x * x : 1 - 2 * (1 - x) ** 2;
        this.look = g.t < sobe ? g.alvo * e(g.t / sobe) : g.t < sobe + seg ? g.alvo : g.alvo * (1 - e((g.t - sobe - seg) / volta));
        if (g.t >= sobe + seg + volta) { this.glance = null; }
      }
      if (this.ouvindo === "fala" || this.falando) { this.voz = .035 + Math.abs(Math.sin(this.quadro * .37)) * (.5 + .5 * Math.sin(this.quadro * .11 + 1)) * .12; }
      else this.voz = 0;
      if (this.vozExt != null) this.voz = this.vozExt;   // a fala gravada manda na boca
      // ferramentas (Timer de 33 ms de OlhoFerramentas)
      if (this.pixel > 0 || this.rede > 0) {
        const d = this.dedos, r = this.rnd;
        if (this.pixel > 0) {
          for (let i = 0; i < d.length; i++) if (d[i] > 0) d[i] = d[i] + .17 >= 1 ? 0 : d[i] + .17;
          for (let j = 0; j < this.bracos; j += 2) if (r() < (this.digitando ? .3 : .04)) { const i = j * 3 + Math.floor(r() * Math.min(6, (this.bracos - j) * 3)); if (d[i] === 0) d[i] = .01; }
          this.maos.forEach((m, i) => { const p = this.postos[i]; if (r() < .06) { m.ax = p.x[0] + r() * (p.x[1] - p.x[0]); m.ay = p.y[0] + r() * (p.y[1] - p.y[0]); } m.x += (m.ax - m.x) * .18; m.y += (m.ay - m.y) * .18; });
          if (this.digitando && this.quadro % 2 === 0) { const n = Math.min(2, this.fonte.length - this.lido); this.digitado = (this.digitado + this.fonte.substr(this.lido, n)).slice(-600); this.lido += n; }
        }
        if (this.rede > 0) {
          const fase = this.tique % 33; this.giro = (this.giro + (fase < 9 ? 4 : .12)) % 360;
          if (fase === 9 && (!this.pinos.length || this.pinos[this.pinos.length - 1].t !== this.tique))
            this.pinos = this.pinos.concat([{ lo: -this.giro - 40 + r() * 50, la: -20 + r() * 60, t: this.tique, q: this.quadro }]).slice(-7);
        } else if (this.pinos.length) this.pinos = [];
      }
    }
    /* desenha com o canto do olho em (x,y), escala s. alfa geral a. */
    draw(c, x = 0, y = 0, s = 1, a = 1) {
      const bg = this.bg, k = this;
      for (const e of k.extra) k.braco(c, x, y, s, a, e);   // os braços avulsos saem de baixo do corpo
      c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a;
      const rr = (px, py, w, h, r) => { c.beginPath(); c.roundRect(px, py, Math.max(0, w), Math.max(0, h), r); };
      const A = a;
      // corpo
      const fundo = k.pixel > .5 ? "#000" : bg;
      c.globalAlpha = A * (1 - k.nuvem); c.fillStyle = fundo; rr(0, 0, 100, 100, 24 + 26 * k.rede); c.fill();
      if (k.nuvem > 0) {
        c.globalAlpha = A * k.nuvem; c.fillStyle = bg; rr(14, 14, 72, 72, 30); c.fill();
        for (let i = 0; i < 12; i++) { const an = i / 12 * TAU, r = 15 + 3 * Math.sin(k.fase * 2 * (TAU / 2.4) / (TAU / 2.4) + i * 1.7), cx = 50 + 32 * Math.cos(an), cy = 50 + 32 * Math.sin(an); c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.fill(); }
      }
      // esclera + pupila
      const lei = k.pixel > 0 ? (-15 + (k.pt % 11) * 3) * k.pixel : 0, h = 36 * k.open;
      if (h > .5 && k.pixel < 1) {
        c.globalAlpha = A * (1 - k.pixel); c.fillStyle = "#fff"; rr(17, 50 - h / 2, 66, h, h / 2); c.fill();
        c.fillStyle = bg; rr(30 + k.look + lei, 50 - (h + 6) / 2, 40, h + 6, 20); c.fill();
      }
      // olho em pixel (grade 20x20 x5)
      if (k.pixel > 0) {
        c.globalAlpha = A * k.pixel; c.fillStyle = k.verde;
        const pu = Math.round((k.look + lei) / 5), meia = Math.max(0, Math.round(3.5 * k.open));
        c.beginPath();   // um caminho só: sem fresta entre os pixels (fillRect separado deixava uma linha fina)
        for (let yy = 10 - meia; yy < 10 + meia; yy++) for (let xx = 3; xx < 17; xx++) {
          const dy = yy + .5 - 10, cx = xx + .5 < 3 + meia ? 3 + meia : (xx + .5 > 17 - meia ? 17 - meia : xx + .5);
          if ((xx + .5 - cx) ** 2 + dy * dy > meia * meia) continue;
          const px = xx - (6 + pu); if (px >= 0 && px < 8) continue;
          c.rect(xx * 5 - .02, yy * 5 - .02, 5.04, 5.04);
        }
        c.fill();
      }
      c.globalAlpha = A;
      // ouvidos e boca
      const esc = k.ouvindo === "fala" || k.ouvindo === "pensando";
      if (esc) {
        const alt = k.ouvindo === "pensando" ? 22 : Math.max(4, 40 * Math.min(1, k.voz * 6));
        c.fillStyle = k.ouvindo === "pensando" ? "#ffd166" : "#7bdc93";
        for (const bx of [6, 91]) { rr(bx, 50 - alt / 2, 3, alt, 1.5); c.fill(); }
      }
      if (k.falando && !esc) { const w = Math.max(4, 60 * k.voz * 1.6); c.fillStyle = "#fff"; rr(50 - w / 2, 80, w, 3, 1.5); c.fill(); }
      c.restore();
      if (k.pixel > .06 || k.rede > .06) k.ferramentas(c, x, y, s, a);
    }
    // braço avulso (ex.: o que abre a porta): do olho até (tx,ty) em coords do olho
    braco(c, x, y, s, a, e) {
      const es = e.esticado == null ? 1 : e.esticado; if (es < .03) return;   // recolhido: nada aparece
      c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha = a * (e.k == null ? 1 : e.k); c.lineCap = "round";
      const ox = e.lado < 0 ? 22 : 78, oy = e.oy || 60;    // nasce dentro do corpo e sai por baixo dele
      const hx = ox + (e.tx - ox) * es, hy = oy + (e.ty - oy) * es;
      const qx = (ox + hx) / 2, qy = Math.min(oy, hy) - 40 * (e.arco == null ? 1 : e.arco) * es;
      c.strokeStyle = this.bg; c.lineWidth = 8 * Math.min(1, es * 3); c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(qx, qy, hx, hy); c.stroke();
      c.fillStyle = this.bg; c.beginPath(); c.arc(hx, hy, 11 * Math.min(1, es * 2.5), 0, TAU); c.fill();
      c.restore();
    }
    ferramentas(c, ex, ey, es, ea) {
      const f = this, t = f.tique, bg = f.bg, verde = f.verde;
      const bxy = f.caixa(); f.bx = bxy.x; f.by = bxy.y;
      c.save(); c.translate(ex, ey); c.scale(es, es); c.lineCap = "round"; c.lineJoin = "round";
      const corp = f.pixel > .5 ? "#000" : bg;   // o corpo vira preto quando o olho está no código
      const traco = (d, larg) => { c.strokeStyle = corp; c.lineWidth = larg; c.beginPath(); d(); c.stroke(); };
      const bola = (px, py, r) => { c.fillStyle = corp; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill(); };
      const caixa = (px, py, w, h, cor) => { c.fillStyle = cor; c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 1.5; c.beginPath(); c.roundRect(px, py, w, h, 7); c.fill(); c.stroke(); };
      const codigo = f.pixel, web = f.rede;
      if (codigo > 0) {
        c.globalAlpha = ea * codigo;
        const W = 228, TH = 78, SH = 130, x0 = f.bx, cima = f.lado === "cima", lateral = f.lado === "direita" || f.lado === "esquerda", dir = f.lado === "direita";
        const ky = cima ? f.by + SH + 5 : f.by, sy = lateral ? f.by : cima ? f.by : ky + TH + 5, sx = lateral && dir ? x0 + TH + 5 : x0;
        const dob = cima ? ky - 5 : ky + TH, cx = x0 + W / 2;
        if (!lateral) { c.fillStyle = "#555"; c.fillRect(x0 + 24, dob, 40, 5); c.fillRect(x0 + W - 64, dob, 40, 5); }
        c.save();
        if (lateral) { if (dir) { c.translate(x0, f.by + SH); c.rotate(-Math.PI / 2); } else { c.translate(x0 + W + 5 + TH, f.by); c.rotate(Math.PI / 2); } c.scale(SH / W, 1); }
        const kx = lateral ? 0 : x0, kyy = lateral ? 0 : ky;
        caixa(kx, kyy, W, TH, "#5c5c66"); c.fillStyle = "#45454e";
        for (let l = 0; l < 4; l++) for (let i = 0; i < 13; i++) c.fillRect(kx + 9 + i * 16.2 + (l % 2) * 3, kyy + (cima ? 7 : 22) + l * 13, 13, 10);
        c.fillRect(kx + 62, kyy + (cima ? 60 : 7), 104, 10);
        c.restore();
        caixa(sx, sy, W, SH, "#000");
        c.font = "13px monospace"; c.textAlign = "left";
        const cabe = Math.max(10, Math.floor((W - 22) / c.measureText("m").width)), linhas = [];
        for (const l of f.digitado.split("\n")) for (let i = 0; i < Math.max(1, l.length); i += cabe) linhas.push(l.slice(i, i + cabe));
        const ult = linhas.slice(-7); if (!ult.length) ult.push("");
        c.fillStyle = verde; ult.forEach((l, i) => c.fillText(l + (i === ult.length - 1 && t % 6 < 3 ? "█" : ""), sx + 9, sy + 19 + i * 17));
        for (let kk = 0; kk < f.bracos; kk++) {
          const posto = f.postos[kk], lado = posto.lado, m = f.maos[kk], sai = codigo;
          const ox = lateral ? (f.lado === "direita" ? 97 : 3) : 50 + lado * 47, oy = lateral ? 22 + kk * 11 : cima ? 100 - posto.oy : posto.oy;
          const u = W / 2 + lado * m.x;
          const tx = lateral ? (dir ? x0 + m.y : x0 + W + 5 + TH - m.y) : cx + lado * m.x, ty = lateral ? (dir ? f.by + SH - u * SH / W : f.by + u * SH / W) : ky + m.y;
          const hx = ox + (tx - ox) * sai, hy = oy + (ty - oy) * sai;
          const qx0 = lateral ? (ox + tx) / 2 : 50 + lado * (125 + Math.floor(kk / 2) * 18) + (cx - 50) / 2, qy0 = lateral ? Math.min(oy, ty) - 55 - kk * 9 : (oy + ty) / 2;
          const qx = ox + (qx0 - ox) * sai, qy = oy + (qy0 - oy) * sai;
          traco(() => { c.moveTo(ox, oy); c.quadraticCurveTo(qx, qy, hx, hy); }, 7);
          const tam = Math.hypot(hx - qx, hy - qy) || 1, ux = (hx - qx) / tam, uy = (hy - qy) / tam;
          for (const d of [-1, 0, 1]) {
            const bate = Math.sin(Math.PI * f.dedos[kk * 3 + d + 1]), lat = d * (10 + 2 * bate), frente = 11 + 12 * bate;
            const px = hx - uy * lat + ux * frente, py = hy + ux * lat + uy * frente;
            if (bate > .7) { c.fillStyle = "rgba(255,255,255,0.35)"; c.beginPath(); c.roundRect(px - 7, py - 5, 14, 10, 2); c.fill(); }
            traco(() => { c.moveTo(hx - uy * d * 6 + ux * 3, hy + ux * d * 6 + uy * 3); c.lineTo(px, py); }, 7.5);
          }
          bola(hx, hy, 10 * Math.min(1, sai * 2.5));
        }
      }
      if (web > 0) {
        c.globalAlpha = ea * web;
        const gr = 95, gx = f.bx + 105, gy = f.by + 105, giro = f.giro, rad = Math.PI / 180;
        c.save(); c.beginPath(); c.arc(gx, gy, gr, 0, TAU); c.fillStyle = "#16324a"; c.fill(); c.clip();
        c.fillStyle = "#2f8f5b";
        for (const p of TERRAS) {
          let visto = false; const pts = [];
          for (let i = 0; i < p.length; i += 2) {
            const lo = (p[i] + giro) * rad, la = p[i + 1] * rad; let xx = Math.cos(la) * Math.sin(lo), yy = -Math.sin(la);
            if (Math.cos(la) * Math.cos(lo) >= 0) visto = true; else { const m = Math.hypot(xx, yy) || 1; xx /= m; yy /= m; }
            pts.push(gx + xx * gr, gy + yy * gr);
          }
          if (!visto) continue; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); c.fill();
        }
        for (const p of f.pinos) {
          const lo = (p.lo + giro) * rad, la = p.la * rad; if (Math.cos(la) * Math.cos(lo) < .15) continue;
          const xx = gx + Math.cos(la) * Math.sin(lo) * gr, yy = gy - Math.sin(la) * gr, cai = Math.max(0, 1 - (f.quadro - p.q) / 8) * 26;
          c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(xx, yy - cai); c.lineTo(xx, yy - 11 - cai); c.stroke();
          c.fillStyle = "#ff5a4f"; c.beginPath(); c.arc(xx, yy - 13 - cai, 5, 0, TAU); c.fill();
        }
        c.restore(); c.strokeStyle = "rgba(255,255,255,0.45)"; c.lineWidth = 1.5; c.beginPath(); c.arc(gx, gy, gr, 0, TAU); c.stroke();
        const lx = gx + 34 * Math.cos(t / 22), ly = gy - 12 + 24 * Math.sin(t / 15), lr = 66, an = Math.PI / 4;
        const cx1 = lx + lr * Math.cos(an), cy1 = ly + lr * Math.sin(an), cx2 = lx + (lr + 24) * Math.cos(an), cy2 = ly + (lr + 24) * Math.sin(an);
        const esq = f.lado === "esquerda", ox = esq ? 3 : 97, oy = f.lado === "cima" ? 34 : 64;
        const vert = f.lado === "baixo" || f.lado === "cima";
        const qgx = vert ? 200 + (gx - 50) / 2 : (ox + cx2) / 2, qgy = vert ? (oy + cy2) / 2 : Math.min(oy, cy2) - 60;
        c.strokeStyle = bg; c.lineWidth = 8; c.beginPath(); c.moveTo(ox, oy); c.quadraticCurveTo(qgx, qgy, cx2 + 3, cy2 + 3); c.stroke();
        c.strokeStyle = "#c9a36a"; c.lineWidth = 8; c.beginPath(); c.moveTo(cx1, cy1); c.lineTo(cx2, cy2); c.stroke();
        c.fillStyle = bg; c.beginPath(); c.arc(cx2 + 3, cy2 + 3, 10, 0, TAU); c.fill();
        const n = f.itens.length, vez = Math.floor(t / 33), nome = n ? String(f.itens[vez % n]) : "…";
        c.save(); c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.fillStyle = "#f4f4f0"; c.fill(); c.clip();
        const rola = (t % 33) * 1.6, larg = [92, 104, 78, 98, 60];
        c.fillStyle = "#333"; c.fillRect(lx - 46, ly - 22 - rola, 70 + (vez * 17) % 22, 9);
        c.fillStyle = ["#7aa7d9", "#d99a7a", "#8fbf8a", "#b79ad9"][vez % 4]; c.fillRect(lx - 46, ly - 7 - rola, 92, 36);
        c.fillStyle = "#b8b8b4"; for (let i = 0; i < 12; i++) c.fillRect(lx - 46, ly + 35 + i * 9 - rola, larg[(i + vez) % 5], 4);
        c.fillStyle = "#26262a"; c.fillRect(lx - lr, ly - lr, 2 * lr, 36);
        c.fillStyle = "#fff"; c.font = "11px monospace"; c.textAlign = "center"; c.fillText(nome.slice(0, 13), lx, ly - lr + 29);
        c.restore();
        c.strokeStyle = "rgba(255,255,255,0.92)"; c.lineWidth = 5; c.beginPath(); c.arc(lx, ly, lr, 0, TAU); c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.25)"; c.lineWidth = 2; c.beginPath(); c.arc(lx - 14, ly - 17, 20, Math.PI * 1.1, Math.PI * 1.45); c.stroke();
      }
      c.restore();
    }
  }
  G.Olho = Olho;
})(window);
