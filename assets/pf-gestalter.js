/* Tüte selbst gestalten: Live-Vorschau von Vorder- und Rückseite (Daten: products.json → gestalter).
   Der Druck wird als SVG gezeichnet und perspektivisch auf ein Foto der leeren Tüte gelegt
   (Mischmodus „Multiplizieren“, wie Farbe auf Papier). Das hochgeladene Logo bleibt im Browser. */
(function () {
  var root = document.getElementById('gestalten');
  var dataEl = document.getElementById('pf-data');
  if (!root || !dataEl) return;
  var p = JSON.parse(dataEl.textContent).product;
  var g = p.gestalter;
  var W = 220, H = 280; // Druckfläche in mm/10 (Standardgröße 22 × 28 cm)
  var PS = 4; // Druckebene wird 4-fach groß gezeichnet und herunterskaliert, damit Schrift scharf bleibt
  var FONTS = { welle: 'PF Montserrat', bogen: 'PF Nunito', klassisch: 'PF Playfair' };

  var st = {
    design: g.designs ? g.designs[0].id : 'welle',
    name: g.name, zeile: g.zeile, web: '', tel: '',
    farbe: g.farben[0].hex, farbName: g.farben[0].name,
    braun: false, feld: g.feldAn !== false, logo: null, seite: 'vorne'
  };

  var $ = function (s) { return root.querySelector(s); };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function font() { return FONTS[st.design] || FONTS.welle; }

  // Name aufteilen: "Muster Apotheke" → groß "Muster", darunter "APOTHEKE"
  function splitName(n) {
    n = n.trim() || g.name;
    if (g.zusatz) {
      var m = n.match(new RegExp('^(.+?)[\\s\\-–]+(' + g.zusatz + ')$', 'i'));
      if (m) return { big: m[1], sub: g.zusatz };
      m = n.match(new RegExp('^(' + g.zusatz + ')\\s+(.+)$', 'i'));
      if (m && m[2].length > 3) return { big: m[2], sub: m[1], vorne: true };
    }
    return { big: n, sub: '' };
  }
  function lines(t, max) {
    if (t.length <= max || t.indexOf(' ') < 0) return [t];
    var words = t.split(' '), best = null;
    for (var i = 1; i < words.length; i++) {
      var a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
      var d = Math.max(a.length, b.length);
      if (!best || d < best.d) best = { d: d, l: [a, b] };
    }
    return best.l;
  }
  function size() {
    var b = document.querySelector('.config-panel .pf-opt.active[data-key="size"] b');
    return b ? b.textContent.trim() : '';
  }

  // Druckfarben: auf Braun druckt Dunkelbraun statt Schwarz, Weiß bleibt Papier
  function ink() { return st.braun ? '#2B2521' : '#1d1d1f'; }
  function nameInk() { return st.braun ? '#2B2521' : st.farbe; }
  function txt(x, y, s, fs, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-family="' + (o.ff || font()) + '" font-size="' + fs + '" font-weight="' + (o.fw || 800) + '"' +
      (o.anchor ? ' text-anchor="' + o.anchor + '"' : '') + (o.ls ? ' letter-spacing="' + o.ls + '"' : '') +
      ' fill="' + (o.fill || ink()) + '"' + (o.fit ? ' data-fit="' + o.fit + '"' : '') + (o.fg ? ' data-fg="' + o.fg + '"' : '') + '>' + esc(s) + '</text>';
  }

  // Schriftzug oder Logo. box: {cx, cy, w, k (Größe), align}
  function brand(b) {
    var k = b.k || 1, al = b.align || 'middle', x = al === 'start' ? b.x : b.cx;
    if (st.logo) {
      var bw = b.w, bh = 74 * k;
      return '<image href="' + st.logo + '" x="' + (al === 'start' ? b.x : b.cx - bw / 2) + '" y="' + (b.cy - bh / 2) + '" width="' + bw + '" height="' + bh + '" preserveAspectRatio="' + (al === 'start' ? 'xMinYMid' : 'xMidYMid') + ' meet"/>';
    }
    var n = splitName(st.name), L = b.k < 1 ? [n.big] : lines(n.big, 11), big = (b.size || 40) * k * (L.length > 1 ? .78 : 1);
    var subF = Math.max(10.5 * k, 5.5), gap = st.design === 'klassisch' ? 1.08 : 1.0;
    var blockH = L.length * big * gap + (n.sub ? subF * 1.9 : 0);
    var y = b.cy - blockH / 2 + big * .78, out = '';
    if (n.sub && n.vorne) { out += sub(n.sub, x, y - big * .78 + subF * .5, subF, al, k); y += subF * 1.9; }
    L.forEach(function (l, i) {
      out += txt(x, y + i * big * gap, l, big, { anchor: al, fill: b.fill || nameInk(), fit: b.w, fg: 'n' + (b.id || ''), ls: st.design === 'klassisch' ? '0' : '-.02em', fw: st.design === 'klassisch' ? 700 : 800 });
    });
    if (n.sub && !n.vorne) out += sub(n.sub, x, y + (L.length - 1) * big * gap + subF * 1.75, subF, al, k);
    return out;
  }
  function sub(s, x, y, f, al, k) {
    var out = txt(x, y, s.toUpperCase(), f, { anchor: al, ff: 'PF Montserrat', fw: 600, ls: '.24em', fill: st.design === 'bogen' && !st.braun ? st.farbe : ink() });
    if (al === 'middle' && k >= 1) {
      var half = s.length * f * .52 + 8;
      out += '<path d="M' + (x - half - 26) + ' ' + (y - f * .36) + 'h24M' + (x + half + 2) + ' ' + (y - f * .36) + 'h24" stroke="' + ink() + '" stroke-width="1"/>';
    }
    return out;
  }
  function crosses(y0, h, c, op, xmax) {
    var out = '';
    for (var y = y0 + 6; y < y0 + h; y += 12) for (var x = 6; x < (xmax || W); x += 12) {
      var a = op * Math.min(1, (y - y0) / h * 1.4);
      out += '<path d="M' + x + ' ' + (y - 2.4) + 'v4.8M' + (x - 2.4) + ' ' + y + 'h4.8" stroke="' + c + '" stroke-opacity="' + a.toFixed(2) + '" stroke-width="1.3" stroke-linecap="round"/>';
    }
    return out;
  }
  function waves(t) {
    var tint = st.braun ? '#5E5E5A' : st.farbe;
    return '<path d="M0 ' + (t + 6) + 'C60 ' + (t - 10) + ' 140 ' + (t + 22) + ' ' + W + ' ' + (t - 2) + 'V' + H + 'H0Z" fill="' + tint + '" fill-opacity="' + (st.braun ? '.9' : '.3') + '"/>' +
      '<path d="M0 ' + (t + 18) + 'C70 ' + (t + 2) + ' 150 ' + (t + 34) + ' ' + W + ' ' + (t + 12) + 'V' + H + 'H0Z" fill="' + st.farbe + '"/>';
  }
  function slogan(x, y, al, fill, fs) {
    return st.zeile.trim() ? txt(x, y, st.zeile.trim(), fs || 9.5, { anchor: al, fw: st.design === 'klassisch' ? 700 : 600, fill: fill, fit: 190, ff: st.design === 'klassisch' ? 'PF Playfair' : 'PF Montserrat' }) : '';
  }
  // Unterer Abschluss je Design (Vorder- und Rückseite gleich)
  function footer(t) {
    if (st.design === 'bogen') {
      var L = lines(st.zeile.trim(), 14);
      return '<circle cx="258" cy="' + (t + 142) + '" r="174" fill="none" stroke="' + st.farbe + '" stroke-opacity=".3" stroke-width="7"/>' +
        '<circle cx="258" cy="' + (t + 142) + '" r="158" fill="' + st.farbe + '"/>' +
        L.map(function (l, i) { return txt(204, H - 16 - (L.length - 1 - i) * 12, l, 9.5, { anchor: 'end', ff: 'PF Montserrat', fw: 600, fill: '#fff', fit: 96 }); }).join('');
    }
    if (st.design === 'klassisch') {
      return '<path d="M' + (W / 2 - 14) + ' ' + (H - 40) + 'h28" stroke="' + st.farbe + '" stroke-width="1.2"/>' + slogan(W / 2, H - 24, 'middle', nameInk(), 10);
    }
    return waves(t) + slogan(14, H - 14, 'start', '#fff', 9.5);
  }
  function frame() {
    return st.design === 'klassisch' ? '<rect x="11" y="11" width="' + (W - 22) + '" height="' + (H - 22) + '" fill="none" stroke="' + st.farbe + '" stroke-width="1.6"/><rect x="15.5" y="15.5" width="' + (W - 31) + '" height="' + (H - 31) + '" fill="none" stroke="' + st.farbe + '" stroke-width=".6"/>' : '';
  }

  function printFront() {
    var out = frame();
    if (st.design === 'bogen') {
      out += brand({ x: 20, cy: 74, w: 180, size: 36, align: 'start', id: 'f' });
      out += '<rect x="20" y="' + (st.logo ? 118 : 116) + '" width="30" height="3.2" rx="1.6" fill="' + st.farbe + '"/>';
      out += crosses(132, 36, st.braun ? '#2B2521' : st.farbe, .45, 110);
      return out + footer(176);
    }
    if (st.design === 'klassisch') {
      if (!st.logo) {
        var n = splitName(st.name), caps = n.big.match(/[A-ZÄÖÜ]/), ini = (caps ? caps[0] : n.big.trim().charAt(0)).toUpperCase();
        out += '<circle cx="' + W / 2 + '" cy="72" r="21" fill="none" stroke="' + st.farbe + '" stroke-width="1.5"/><circle cx="' + W / 2 + '" cy="72" r="17.5" fill="none" stroke="' + st.farbe + '" stroke-width=".6"/>' +
          (ini === 'A' || !/[A-ZÄÖÜ0-9]/.test(ini) ? '<path d="M' + W / 2 + ' 63v18M' + (W / 2 - 9) + ' 72h18" stroke="' + st.farbe + '" stroke-width="3.2" stroke-linecap="round"/>' : txt(W / 2, 81, ini, 25, { anchor: 'middle', ff: 'PF Playfair', fw: 700, fill: st.farbe }));
      }
      out += brand({ cx: W / 2, cy: st.logo ? 118 : 140, w: 176, size: 34, id: 'f' });
      return out + footer(0);
    }
    out += brand({ cx: W / 2, cy: 116, w: 186, size: 42, id: 'f' });
    out += crosses(160, 58, st.braun ? '#FBFBF9' : st.farbe, st.braun ? .55 : .5);
    return out + footer(214);
  }

  // Platzhalter-QR (kein echter Code): feste Ecken, Muster aus dem Website-Text
  function qr(x, y, s) {
    var n = 21, m = s / n, seed = 0, t = st.web || 'packfactory', d = '';
    for (var i = 0; i < t.length; i++) seed = (seed * 31 + t.charCodeAt(i)) >>> 0;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var inF = (r < 8 && c < 8) || (r < 8 && c > n - 9) || (r > n - 9 && c < 8);
      if (!inF && rnd() > .52) d += 'M' + (x + c * m) + ' ' + (y + r * m) + 'h' + m + 'v' + m + 'h-' + m + 'z';
    }
    function finder(fx, fy) {
      return '<rect x="' + (x + fx * m + m / 2) + '" y="' + (y + fy * m + m / 2) + '" width="' + 6 * m + '" height="' + 6 * m + '" fill="none" stroke="' + ink() + '" stroke-width="' + m + '"/><rect x="' + (x + (fx + 2) * m) + '" y="' + (y + (fy + 2) * m) + '" width="' + 3 * m + '" height="' + 3 * m + '" fill="' + ink() + '"/>';
    }
    return '<path d="' + d + '" fill="' + ink() + '"/>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7);
  }
  function contact(x, y, al, fs, fit) {
    var w = st.web.trim() || 'deine-website.de', t = st.tel.trim() || '0000 000000';
    return txt(x, y, w, fs, { anchor: al, ff: 'PF Montserrat', fw: 600, fill: st.web.trim() ? ink() : '#9a9aa0', fit: fit }) +
      txt(x, y + fs * 1.5, 'Tel. ' + t.replace(/^Tel\.?\s*/i, ''), fs, { anchor: al, ff: 'PF Montserrat', fw: 600, fill: st.tel.trim() ? ink() : '#9a9aa0', fit: fit });
  }
  function printBack() {
    var out = frame(), kl = st.design === 'klassisch', bo = st.design === 'bogen';
    var top = kl ? 30 : 20, foot = bo ? (st.feld ? 216 : 196) : kl ? 0 : 230;
    out += brand({ cx: W / 2, x: 20, cy: top + 14, w: 120, size: 40, k: .46, align: bo ? 'start' : 'middle', id: 'b' });
    var head = lines(g.rueckseite, 14), hy = top + 49, hf = 16.5, al = bo ? 'start' : 'middle', hx = bo ? 20 : W / 2;
    head.forEach(function (l, i) { out += txt(hx, hy + i * hf * 1.12, l, hf, { anchor: al, fill: ink(), fit: kl ? 176 : 186, fw: kl ? 700 : 800 }); });
    var y = hy + (head.length - 1) * hf * 1.12 + 12;
    if (st.feld) {
      var bx = kl ? 24 : 16, bw = W - bx * 2, bh = 92;
      out += '<rect x="' + bx + '" y="' + y + '" width="' + bw + '" height="' + bh + '" rx="' + (kl ? 0 : 6) + '" fill="#fff" fill-opacity="0" stroke="' + st.farbe + '" stroke-width="1.3"/>';
      ['Vorname', 'Nachname', 'Telefon', 'Bemerkung'].forEach(function (l, i) {
        var ly = y + 17 + i * 15;
        out += txt(bx + 8, ly, l, 7, { ff: 'PF Montserrat', fw: 600 }) + '<path d="M' + (bx + 54) + ' ' + (ly + 1.5) + 'H' + (bx + bw - 8) + '" stroke="' + ink() + '" stroke-opacity=".5" stroke-width=".7"/>';
      });
      ['Bezahlt', 'Frei', 'Nachlieferung'].forEach(function (l, i) {
        var cx = bx + 8 + [0, .3, .55][i] * (bw - 16), cy = y + bh - 12;
        out += '<rect x="' + cx + '" y="' + (cy - 7) + '" width="8.5" height="8.5" rx="1.5" fill="none" stroke="' + ink() + '" stroke-width=".9"/>' + txt(cx + 12.5, cy, l, 7, { ff: 'PF Montserrat', fw: 600 });
      });
      y += bh + 9;
      out += qr(bx, y, 32) + contact(bx + 40, y + 12, 'start', 8, bw - 44);
    } else {
      out += qr(W / 2 - 36, y + 4, 72) + contact(W / 2, y + 96, 'middle', 9.5, 186);
    }
    return out + footer(foot);
  }

  function fit(el) {
    el.querySelectorAll('[data-fit]').forEach(function (t) {
      var max = +t.getAttribute('data-fit'), l = t.getComputedTextLength ? t.getComputedTextLength() : 0;
      if (l > max) t.setAttribute('font-size', (parseFloat(t.getAttribute('font-size')) * max / l).toFixed(2));
    });
    ['nf', 'nb'].forEach(function (k) {
      var fg = el.querySelectorAll('[data-fg="' + k + '"]'), min = Infinity;
      fg.forEach(function (t) { min = Math.min(min, parseFloat(t.getAttribute('font-size'))); });
      fg.forEach(function (t) { t.setAttribute('font-size', min); });
    });
  }

  // Perspektive: Rechteck W×H auf vier Punkte im Foto abbilden (Homographie → CSS matrix3d)
  function homography(q) {
    var s = [[0, 0], [W * PS, 0], [W * PS, H * PS], [0, H * PS]], A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = s[i][0], y = s[i][1], u = q[i][0], v = q[i][1];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
    }
    for (var c = 0; c < 8; c++) { // Gauß-Elimination
      var piv = c;
      for (var r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      var t = A[c]; A[c] = A[piv]; A[piv] = t; t = b[c]; b[c] = b[piv]; b[piv] = t;
      for (r = 0; r < 8; r++) if (r !== c) {
        var f = A[r][c] / A[c][c];
        for (var k = c; k < 8; k++) A[r][k] -= f * A[c][k];
        b[r] -= f * b[c];
      }
    }
    var h = b.map(function (v, i) { return v / A[i][i]; });
    return 'matrix3d(' + [h[0], h[3], 0, h[6], h[1], h[4], 0, h[7], 0, 0, 1, 0, h[2], h[5], 0, 1].join(',') + ')';
  }

  // Henkel in Hausfarbe: Maske aus dem Foto (Grau = Helligkeit, Alpha = Farbanteil) neu einfärben
  var henkel = {}, sides = {};
  function tintHandles(cv, src, color) {
    var h = henkel[src];
    if (!h) {
      h = henkel[src] = { img: new Image() };
      h.img.onload = function () {
        var c = document.createElement('canvas'); c.width = h.img.naturalWidth; c.height = h.img.naturalHeight;
        var x = c.getContext('2d'); x.drawImage(h.img, 0, 0);
        h.data = x.getImageData(0, 0, c.width, c.height); render();
      };
      h.img.src = src;
    }
    if (!h.data) return;
    if (cv.getAttribute('data-c') === color) return;
    var w = h.data.width, ht = h.data.height, d = h.data.data;
    cv.width = w; cv.height = ht;
    var ctx = cv.getContext('2d'), out = ctx.createImageData(w, ht), o = out.data;
    var r = parseInt(color.slice(1, 3), 16) / 255, gg = parseInt(color.slice(3, 5), 16) / 255, b = parseInt(color.slice(5, 7), 16) / 255;
    for (var i = 0; i < d.length; i += 4) {
      var a = d[i + 1] / 255;
      if (a < 0.01) continue;
      var v = d[i];
      o[i] = v * (1 - a + a * r); o[i + 1] = v * (1 - a + a * gg); o[i + 2] = v * (1 - a + a * b); o[i + 3] = 255;
    }
    ctx.putImageData(out, 0, 0);
    cv.setAttribute('data-c', color);
  }

  function paintSide(key, inner) {
    var s = sides[key], foto = g.fotos && g.fotos[st.braun ? 'braun' : 'weiss'];
    if (!s) return;
    var box = s.el.getBoundingClientRect().width;
    s.svg.innerHTML = '<defs><clipPath id="pf-clip-' + key + '"><rect width="' + W + '" height="' + H + '"/></clipPath></defs><g clip-path="url(#pf-clip-' + key + ')">' + inner + '</g>';
    fit(s.svg);
    if (!foto || !box || !s.img) return;
    var flip = key === 'hinten';
    if (s.img.getAttribute('src') !== foto.bild) { s.img.srcset = foto.srcset || ''; s.img.src = foto.bild; }
    s.wrap.classList.toggle('is-flip', flip);
    s.cv.hidden = !foto.henkel || st.braun;
    if (!s.cv.hidden) tintHandles(s.cv, foto.henkel, st.farbe);
    var q = foto.quad.map(function (pt) { return [(flip ? 1 - pt[0] : pt[0]) * box, pt[1] * box]; });
    if (flip) q = [q[1], q[0], q[3], q[2]];
    s.print.style.transform = homography(q);
  }

  function message() {
    var cfg = function (key) { var b = document.querySelector('.config-panel .pf-opt.active[data-key="' + key + '"] b'); return b ? b.textContent.trim() : ''; };
    var d = (g.designs || []).filter(function (x) { return x.id === st.design; })[0];
    return [
      'Hallo PackFactory, ich habe meine ' + p.catalog.title.replace(/en$/, 'e') + ' gestaltet:',
      'Design: ' + (d ? d.name : st.design),
      'Name: ' + (st.name.trim() || g.name),
      'Zeile: ' + (st.zeile.trim() || '–'),
      'Hausfarbe: ' + st.farbName + ' (' + st.farbe.toUpperCase() + ')',
      'Papier: ' + (st.braun ? 'Braun' : 'Weiß'),
      'Rückseite: ' + g.rueckseite + (st.web.trim() ? ', ' + st.web.trim() : '') + (st.tel.trim() ? ', Tel. ' + st.tel.trim() : ''),
      g.feld + ': ' + (st.feld ? 'ja' : 'nein'),
      'Größe: ' + cfg('size') + ', Menge: ' + cfg(p.qtyKey),
      'Mein Logo schicke ich hier im Chat.',
      'Bitte schickt mir einen kostenlosen Entwurf.'
    ].join('\n');
  }

  function render() {
    root.setAttribute('data-seite', st.seite); // zuerst, damit die sichtbare Seite eine Breite hat
    paintSide('vorne', printFront());
    paintSide('hinten', printBack());
    $('#pf-g-size').textContent = size() + (st.braun ? ' · Braun' : ' · Weiß');
    $('#pf-g-wa').href = 'https://wa.me/491776990017?text=' + encodeURIComponent(message());
    root.querySelectorAll('[data-farbe]').forEach(function (b) { var on = b.getAttribute('data-farbe') === st.farbe; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    var own = $('#pf-g-own'); own.classList.toggle('is-on', !g.farben.some(function (f) { return f.hex === st.farbe; })); own.style.setProperty('--c', st.farbe);
    root.querySelectorAll('[data-papier]').forEach(function (b) { var on = (b.getAttribute('data-papier') === 'braun') === st.braun; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    root.querySelectorAll('[data-design]').forEach(function (b) { var on = b.getAttribute('data-design') === st.design; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    root.querySelectorAll('[data-seite-btn]').forEach(function (b) { var on = b.getAttribute('data-seite-btn') === st.seite; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    $('#pf-g-logo-del').hidden = !st.logo;
    $('#pf-g-feld').checked = st.feld;
    root.classList.toggle('is-braun', st.braun);
  }

  ['vorne', 'hinten'].forEach(function (k) {
    var el = root.querySelector('[data-side="' + k + '"]');
    if (el) sides[k] = { el: el, wrap: el.querySelector('.pf-gest-photo'), img: el.querySelector('img'), cv: el.querySelector('canvas'), print: el.querySelector('.pf-gest-print'), svg: el.querySelector('svg') };
    if (el && !sides[k].wrap) sides[k].print.style.position = 'static';
  });

  // Papier mit der Auswahl oben abgleichen (gleicher Preis wie im Warenkorb)
  function readPaper() {
    var b = document.querySelector('.config-panel .pf-opt.active[data-key="' + g.papier + '"]');
    st.braun = !!b && b.getAttribute('data-id') === 'braun';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('.config-panel .pf-opt')) setTimeout(function () { readPaper(); render(); }, 0);
  });

  function bind(id, key, seite) {
    var el = $(id);
    el.addEventListener('input', function () { st[key] = el.value; if (seite) st.seite = seite; render(); });
    el.addEventListener('focus', function () { if (seite && st.seite !== seite) { st.seite = seite; render(); } });
  }
  bind('#pf-g-name', 'name', 'vorne');
  bind('#pf-g-zeile', 'zeile', null);
  bind('#pf-g-web', 'web', 'hinten');
  bind('#pf-g-tel', 'tel', 'hinten');

  root.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-farbe')) { st.farbe = b.getAttribute('data-farbe'); st.farbName = b.getAttribute('data-name'); }
    if (b.hasAttribute('data-design')) { st.design = b.getAttribute('data-design'); st.seite = 'vorne'; }
    if (b.hasAttribute('data-papier')) {
      var want = b.getAttribute('data-papier');
      var opt = document.querySelector('.config-panel .pf-opt[data-key="' + g.papier + '"][data-id="' + want + '"]');
      if (opt && !opt.classList.contains('active')) { opt.click(); return; }
      st.braun = want === 'braun';
    }
    if (b.hasAttribute('data-seite-btn')) st.seite = b.getAttribute('data-seite-btn');
    if (b.id === 'pf-g-logo-del') { st.logo = null; $('#pf-g-logo').value = ''; }
    render();
  });
  $('#pf-g-color').addEventListener('input', function (e) { st.farbe = e.target.value; st.farbName = 'Eigene Farbe'; render(); });
  $('#pf-g-feld').addEventListener('change', function (e) { st.feld = e.target.checked; st.seite = 'hinten'; render(); });
  $('#pf-g-logo').addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f || !/^image\//.test(f.type)) return;
    var r = new FileReader();
    r.onload = function () { st.logo = r.result; st.seite = 'vorne'; render(); };
    r.readAsDataURL(f);
  });

  readPaper();
  render();
  // Schriften nachladen, dann neu messen; bei Größenänderung Perspektive neu rechnen
  if (document.fonts && document.fonts.load) {
    Promise.all(['PF Montserrat', 'PF Nunito', 'PF Playfair'].map(function (f) { return document.fonts.load('800 20px "' + f + '"').catch(function () {}); })).then(render);
  }
  if (window.ResizeObserver) new ResizeObserver(function () { render(); }).observe(root.querySelector('.pf-gest-sides'));
  else window.addEventListener('resize', render);
})();
