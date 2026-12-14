/* Tüte selbst gestalten: Live-Vorschau von Vorder- und Rückseite (Daten: products.json → gestalter).
   Das hochgeladene Logo bleibt im Browser, es wird nirgendwohin geschickt. */
(function () {
  var root = document.getElementById('gestalten');
  var dataEl = document.getElementById('pf-data');
  if (!root || !dataEl) return;
  var p = JSON.parse(dataEl.textContent).product;
  var g = p.gestalter;
  var NS = 'http://www.w3.org/2000/svg';
  var W = 220, H = 280; // Zeichenfläche in mm/10 (Standardgröße 22 × 28 cm)

  var st = {
    name: g.name, zeile: g.zeile, web: '', tel: '',
    farbe: g.farben[0].hex, farbName: g.farben[0].name,
    braun: false, feld: false, logo: null, seite: 'vorne'
  };

  var $ = function (s) { return root.querySelector(s); };
  var front = $('#pf-g-front'), back = $('#pf-g-back');

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // Name aufteilen: "Muster Apotheke" → groß "Muster", darunter "APOTHEKE"
  function splitName(n) {
    n = n.trim() || g.name;
    var z = g.zusatz;
    if (z) {
      var m = n.match(new RegExp('^(.+?)[\\s\\-–]+(' + z + ')$', 'i'));
      if (m) return { big: m[1], sub: z };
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
    var m = b && b.textContent.match(/(\d+)\s*×\s*\d+\s*×\s*(\d+)/);
    return m ? { w: +m[1], h: +m[2], label: b.textContent } : { w: 22, h: 28, label: b ? b.textContent : '' };
  }

  function paper() { return st.braun ? '#C9A274' : '#FBFBF9'; }
  function inkName() { return st.braun ? '#2B2521' : st.farbe; }
  function ink() { return st.braun ? '#2B2521' : '#1d1d1f'; }

  function defs(id) {
    return '<defs>' +
      '<pattern id="x' + id + '" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M6 3.6v4.8M3.6 6h4.8" stroke="' + (st.braun ? '#FBFBF9' : st.farbe) + '" stroke-width="1.3" stroke-linecap="round"/></pattern>' +
      '<linearGradient id="f' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="1"/></linearGradient>' +
      '<mask id="m' + id + '"><rect x="0" y="0" width="' + W + '" height="' + H + '" fill="url(#f' + id + ')"/></mask>' +
      '<filter id="k' + id + '" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .14  0 0 0 .55 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>' +
      '<clipPath id="c' + id + '"><rect width="' + W + '" height="' + H + '" rx="3"/></clipPath>' +
      '</defs>';
  }
  function body(id) {
    return '<rect width="' + W + '" height="' + H + '" rx="3" fill="' + paper() + '"/>' +
      (st.braun ? '<rect width="' + W + '" height="' + H + '" fill="' + paper() + '" filter="url(#k' + id + ')" opacity=".5"/>' : '') +
      '<rect y="0" width="' + W + '" height="16" fill="#000" opacity=".045"/>';
  }
  function handle() {
    var c = st.braun ? '#B48A5C' : st.farbe;
    return '<path d="M66 14V-46H154V14" fill="none" stroke="' + c + '" stroke-width="15" stroke-linejoin="round"/>' +
      '<path d="M66 14V-46H154V14" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="15" stroke-dasharray="1 3" stroke-linejoin="round"/>';
  }
  function wave(t, zeile) {
    var tint = st.braun ? '#6F6F6A' : st.farbe;
    return '<path d="M0 ' + (t + 6) + 'C60 ' + (t - 10) + ' 140 ' + (t + 22) + ' ' + W + ' ' + (t - 2) + 'V' + H + 'H0Z" fill="' + tint + '" opacity="' + (st.braun ? '.85' : '.28') + '"/>' +
      '<path d="M0 ' + (t + 18) + 'C70 ' + (t + 2) + ' 150 ' + (t + 34) + ' ' + W + ' ' + (t + 12) + 'V' + H + 'H0Z" fill="' + st.farbe + '"/>' +
      (zeile ? '<text x="14" y="' + (H - 14) + '" font-size="9" font-weight="500" fill="#fff" data-fit="190">' + esc(zeile) + '</text>' : '');
  }
  // Name als Schriftzug oder hochgeladenes Logo; cy = Mitte, scale = Größe (1 = Vorderseite)
  function brand(cy, k) {
    if (st.logo) {
      var bw = 170 * k, bh = 74 * k;
      return '<image href="' + st.logo + '" x="' + (W - bw) / 2 + '" y="' + (cy - bh / 2) + '" width="' + bw + '" height="' + bh + '" preserveAspectRatio="xMidYMid meet"/>';
    }
    var n = splitName(st.name), L = lines(n.big, 12), fs = (L.length > 1 ? 30 : 40) * k;
    var y0 = cy - (L.length - 1) * fs * .5 + (n.sub ? 0 : fs * .35);
    var out = L.map(function (l, i) {
      return '<text x="' + W / 2 + '" y="' + (y0 + i * fs * 1.02) + '" text-anchor="middle" font-size="' + fs + '" font-weight="800" letter-spacing="-.02em" fill="' + inkName() + '" data-fg="n" data-fit="' + 186 * Math.min(1, k * 1.25) + '">' + esc(l) + '</text>';
    }).join('');
    if (n.sub) {
      var sy = y0 + (L.length - 1) * fs * 1.02 + 17 * k, sf = Math.max(11 * k, 6), half = (n.sub.length * sf * .42 + 10 * k);
      out += '<text x="' + W / 2 + '" y="' + sy + '" text-anchor="middle" font-size="' + sf + '" font-weight="600" letter-spacing=".22em" fill="' + ink() + '">' + esc(n.sub.toUpperCase()) + '</text>' + (k < 1 ? '' :
        '<path d="M' + (W / 2 - half - 34 * k) + ' ' + (sy - sf * .35) + 'h' + 30 * k + 'M' + (W / 2 + half + 4 * k) + ' ' + (sy - sf * .35) + 'h' + 30 * k + '" stroke="' + ink() + '" stroke-width="1"/>');
    }
    return out;
  }
  // Platzhalter-QR (kein echter Code): feste Ecken, Muster aus dem Website-Text
  function qr(x, y, s) {
    var n = 21, m = s / n, seed = 0, txt = st.web || 'packfactory', out = '<rect x="' + x + '" y="' + y + '" width="' + s + '" height="' + s + '" fill="#fff"/>';
    for (var i = 0; i < txt.length; i++) seed = (seed * 31 + txt.charCodeAt(i)) >>> 0;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    function finder(fx, fy) {
      return '<rect x="' + (x + fx * m + m / 2) + '" y="' + (y + fy * m + m / 2) + '" width="' + 6 * m + '" height="' + 6 * m + '" fill="none" stroke="#1d1d1f" stroke-width="' + m + '"/><rect x="' + (x + (fx + 2) * m) + '" y="' + (y + (fy + 2) * m) + '" width="' + 3 * m + '" height="' + 3 * m + '" fill="#1d1d1f"/>';
    }
    var d = '';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
      var inF = (r < 8 && c < 8) || (r < 8 && c > n - 9) || (r > n - 9 && c < 8);
      if (!inF && rnd() > .52) d += 'M' + (x + c * m) + ' ' + (y + r * m) + 'h' + m + 'v' + m + 'h-' + m + 'z';
    }
    return out + '<path d="' + d + '" fill="#1d1d1f"/>' + finder(0, 0) + finder(n - 7, 0) + finder(0, n - 7);
  }
  function contact(x, y, anchor, fs) {
    var w = st.web.trim() || 'deine-website.de', t = st.tel.trim() || 'Deine Telefonnummer';
    var a = ' text-anchor="' + anchor + '" font-size="' + fs + '" font-weight="600"';
    return '<text x="' + x + '" y="' + y + '"' + a + ' fill="' + (st.web.trim() ? ink() : '#9a9aa0') + '" data-fit="' + (anchor === 'middle' ? 190 : 150) + '">' + esc(w) + '</text>' +
      '<text x="' + x + '" y="' + (y + fs * 1.45) + '"' + a + ' fill="' + (st.tel.trim() ? ink() : '#9a9aa0') + '" data-fit="' + (anchor === 'middle' ? 190 : 150) + '">' + esc('Tel. ' + t.replace(/^Tel\.?\s*/i, '')) + '</text>';
  }

  function svgFront() {
    return defs('v') + handle() + '<g clip-path="url(#cv)">' + body('v') +
      brand(112, 1) +
      '<rect x="0" y="160" width="' + W + '" height="64" fill="url(#xv)" mask="url(#mv)" opacity="' + (st.braun ? '.55' : '.5') + '"/>' +
      wave(214, st.zeile) + '</g>';
  }
  function svgBack() {
    var head = lines(g.rueckseite, 14), out = defs('h') + handle() + '<g clip-path="url(#ch)">' + body('h');
    out += brand(st.feld ? 36 : 40, .42);
    var hy = st.feld ? 70 : 82, hf = st.feld ? 15 : 18;
    out += head.map(function (l, i) { return '<text x="' + W / 2 + '" y="' + (hy + i * hf * 1.15) + '" text-anchor="middle" font-size="' + hf + '" font-weight="800" letter-spacing="-.02em" fill="' + ink() + '" data-fit="190">' + esc(l) + '</text>'; }).join('');
    if (st.feld) {
      var bx = 16, by = 98, bw = W - 32, line = ink();
      out += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="98" rx="5" fill="' + (st.braun ? '#fff' : '#fff') + '" fill-opacity="' + (st.braun ? '.35' : '1') + '" stroke="' + st.farbe + '" stroke-width="1.2"/>';
      ['Vorname', 'Nachname', 'Telefon', 'Bemerkung'].forEach(function (l, i) {
        var y = by + 18 + i * 15;
        out += '<text x="' + (bx + 8) + '" y="' + y + '" font-size="7" font-weight="600" fill="' + line + '">' + l + '</text><path d="M' + (bx + 52) + ' ' + (y + 1) + 'H' + (bx + bw - 8) + '" stroke="' + line + '" stroke-opacity=".45" stroke-width=".8"/>';
      });
      ['Bezahlt', 'Frei', 'Nachlieferung'].forEach(function (l, i) {
        var x = bx + 8 + i * 56, y = by + 82;
        out += '<rect x="' + x + '" y="' + (y - 7) + '" width="8" height="8" rx="1.5" fill="none" stroke="' + line + '" stroke-width=".9"/><text x="' + (x + 12) + '" y="' + y + '" font-size="7" font-weight="600" fill="' + line + '">' + l + '</text>';
      });
      out += qr(16, 204, 34) + contact(58, 216, 'start', 8.5);
      out += wave(244, st.zeile);
    } else {
      out += qr(W / 2 - 38, 112, 76) + contact(W / 2, 206, 'middle', 9.5);
      out += wave(228, st.zeile);
    }
    return out + '</g>';
  }

  function paint(el, inner) {
    var s = size(), k = Math.sqrt((s.w * s.h) / (22 * 28));
    // Gleicher Maßstab für alle Größen: kleine Tüte erscheint kleiner
    var tx = (260 - W * k) / 2, ty = 380 - 8 - H * k;
    el.innerHTML = '<ellipse cx="130" cy="374" rx="' + 112 * k + '" ry="5" fill="#1d1d1f" opacity=".08"/>' +
      '<g transform="translate(' + tx + ' ' + ty + ') scale(' + k + ')">' + inner + '</g>';
    el.querySelectorAll('[data-fit]').forEach(function (t) {
      var max = +t.getAttribute('data-fit'), l = t.getComputedTextLength ? t.getComputedTextLength() : 0;
      if (l > max) t.setAttribute('font-size', (parseFloat(t.getAttribute('font-size')) * max / l).toFixed(2));
    });
    // Zweizeiliger Name: beide Zeilen gleich groß
    var fg = el.querySelectorAll('[data-fg="n"]'), min = Infinity;
    fg.forEach(function (t) { min = Math.min(min, parseFloat(t.getAttribute('font-size'))); });
    fg.forEach(function (t) { t.setAttribute('font-size', min); });
    return s;
  }

  function message() {
    var cfg = function (key) { var b = document.querySelector('.config-panel .pf-opt.active[data-key="' + key + '"] b'); return b ? b.textContent.trim() : ''; };
    var rows = [
      'Hallo PackFactory, ich habe meine ' + p.catalog.title.replace(/en$/, 'e') + ' gestaltet:',
      'Name: ' + (st.name.trim() || g.name),
      'Zeile unten: ' + (st.zeile.trim() || '–'),
      'Hausfarbe: ' + st.farbName + ' (' + st.farbe.toUpperCase() + ')',
      'Papier: ' + (st.braun ? 'Braun' : 'Weiß'),
      'Rückseite: ' + g.rueckseite + (st.web.trim() ? ', ' + st.web.trim() : '') + (st.tel.trim() ? ', Tel. ' + st.tel.trim() : ''),
      g.feld + ': ' + (st.feld ? 'ja' : 'nein'),
      'Größe: ' + cfg('size') + ', Menge: ' + cfg(p.qtyKey),
      st.logo ? 'Mein Logo schicke ich gleich hier im Chat.' : 'Logo schicke ich hier im Chat.',
      'Bitte schickt mir einen kostenlosen Entwurf.'
    ];
    return rows.join('\n');
  }

  function render() {
    var s = paint(front, svgFront());
    paint(back, svgBack());
    $('#pf-g-size').textContent = s.label ? s.label + (st.braun ? ' · Braun' : ' · Weiß') : '';
    $('#pf-g-wa').href = 'https://wa.me/491776990017?text=' + encodeURIComponent(message());
    root.querySelectorAll('[data-farbe]').forEach(function (b) { var on = b.getAttribute('data-farbe') === st.farbe; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    var own = $('#pf-g-own'); own.classList.toggle('is-on', !g.farben.some(function (f) { return f.hex === st.farbe; }));
    own.style.setProperty('--c', st.farbe);
    root.querySelectorAll('[data-papier]').forEach(function (b) { var on = (b.getAttribute('data-papier') === 'braun') === st.braun; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
    $('#pf-g-logo-del').hidden = !st.logo;
    root.setAttribute('data-seite', st.seite);
    root.querySelectorAll('[data-seite-btn]').forEach(function (b) { var on = b.getAttribute('data-seite-btn') === st.seite; b.classList.toggle('active', on); b.setAttribute('aria-pressed', on); });
  }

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
    if (b.hasAttribute('data-farbe')) { st.farbe = b.getAttribute('data-farbe'); st.farbName = b.getAttribute('data-name'); render(); }
    if (b.hasAttribute('data-papier')) {
      var want = b.getAttribute('data-papier');
      var opt = document.querySelector('.config-panel .pf-opt[data-key="' + g.papier + '"][data-id="' + want + '"]');
      if (opt && !opt.classList.contains('active')) opt.click(); else { st.braun = want === 'braun'; render(); }
    }
    if (b.hasAttribute('data-seite-btn')) { st.seite = b.getAttribute('data-seite-btn'); render(); }
    if (b.id === 'pf-g-logo-del') { st.logo = null; $('#pf-g-logo').value = ''; render(); }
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
})();
