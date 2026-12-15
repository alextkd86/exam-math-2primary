/* Utilidades comunes */
(function () {
  const U = {};

  U.rnd = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;
  U.shuffle = (a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /* Crear elementos DOM */
  U.h = function (tag, attrs, ...kids) {
    const e = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k === 'text') e.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
        else if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
        else e.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const c of kids.flat(Infinity)) {
      if (c == null || c === false) continue;
      e.append(c.nodeType ? c : document.createTextNode(String(c)));
    }
    return e;
  };

  U.numInput = (opts = {}) =>
    U.h('input', {
      type: 'text',
      inputmode: 'numeric',
      pattern: '[0-9]*',
      autocomplete: 'off',
      autocorrect: 'off',
      spellcheck: 'false',
      enterkeyhint: 'done',
      class: 'num ' + (opts.cls || ''),
      'aria-label': opts.label || 'número',
      placeholder: opts.ph || '',
      maxlength: opts.max || 5,
    });

  /* Lee un número de un input: null si vacío, NaN si no es número */
  U.val = (inp) => {
    const s = (inp.value || '').trim().replace(/[\s.]/g, '');
    if (s === '') return null;
    if (!/^\d+$/.test(s)) return NaN;
    return parseInt(s, 10);
  };

  U.mark = (el, ok) => {
    if (!el) return;
    el.classList.remove('is-ok', 'is-bad');
    el.classList.add(ok ? 'is-ok' : 'is-bad');
  };
  U.clearMarks = (root) => root.querySelectorAll('.is-ok,.is-bad').forEach((e) => e.classList.remove('is-ok', 'is-bad'));

  U.noAcc = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  U.p = (lines) => lines.filter(Boolean).map((l) => `<p>${l}</p>`).join('');

  /* Números en letra (0 - 1000) */
  const UN = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve'];
  const TEEN = ['diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve'];
  const VEINTI = ['veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
  const TENS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
  const HUN = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
  function below100(r) {
    if (r < 10) return UN[r];
    if (r < 20) return TEEN[r - 10];
    if (r < 30) return VEINTI[r - 20];
    const t = Math.floor(r / 10), u = r % 10;
    return TENS[t] + (u ? ' y ' + UN[u] : '');
  }
  U.numWords = (n) => {
    if (n === 1000) return 'mil';
    if (n === 100) return 'cien';
    const h = Math.floor(n / 100), r = n % 100;
    const parts = [];
    if (h) parts.push(HUN[h]);
    if (r || !h) parts.push(below100(r));
    return parts.join(' ');
  };

  /* Descomposición por órdenes */
  U.digits = (n) => ({ c: Math.floor(n / 100), d: Math.floor((n % 100) / 10), u: n % 10 });
  U.placeParts = (n) => {
    const c = Math.floor(n / 100) * 100, d = Math.floor((n % 100) / 10) * 10, u = n % 10;
    return [c, d, u].filter((x) => x > 0);
  };
  U.sumSteps = (a, b) => {
    let cur = a;
    const out = [];
    for (const p of U.placeParts(b)) {
      out.push(`${cur} + ${p} = ${cur + p}`);
      cur += p;
    }
    return out;
  };
  U.subSteps = (a, b) => {
    let cur = a;
    const out = [];
    for (const p of U.placeParts(b)) {
      const cu = cur % 10;
      if (p < 10 && p > cu && cu > 0) {
        out.push(`${cur} − ${cu} = ${cur - cu}`);
        cur -= cu;
        out.push(`${cur} − ${p - cu} = ${cur - (p - cu)}`);
        cur -= p - cu;
      } else {
        out.push(`${cur} − ${p} = ${cur - p}`);
        cur -= p;
      }
    }
    return out;
  };

  /* Dibujo ABN: centena = cuadrado con raya, decena = palito con bolita, unidad = palito */
  U.palillos = (c, d, u) => {
    let x = 4;
    const g = [];
    for (let i = 0; i < c; i++) {
      g.push(`<rect x="${x}" y="6" width="20" height="40" rx="3"/><line x1="${x}" x2="${x + 20}" y1="26" y2="26"/>`);
      x += 27;
    }
    if (c && (d || u)) x += 12;
    for (let i = 0; i < d; i++) {
      g.push(`<line x1="${x + 3}" x2="${x + 3}" y1="6" y2="46"/><circle cx="${x + 3}" cy="26" r="4.5" class="bead"/>`);
      x += 15;
    }
    if (d && u) x += 12;
    for (let i = 0; i < u; i++) {
      g.push(`<line x1="${x + 3}" x2="${x + 3}" y1="6" y2="46"/>`);
      x += 12;
    }
    const w = Math.max(x, 20);
    return `<svg class="palillos" viewBox="0 0 ${w} 52" width="${w * 1.25}" height="65" role="img" aria-label="${c} centenas, ${d} decenas y ${u} unidades">${g.join('')}</svg>`;
  };

  /* Voz */
  U.canSpeak = 'speechSynthesis' in window;
  U.speechText = (s) =>
    s
      .replace(/−|-(?=\s*\d)/g, ' menos ')
      .replace(/\+/g, ' más ')
      .replace(/=/g, ' igual a ')
      .replace(/€/g, ' euros ')
      .replace(/→/g, ', ')
      .replace(/[✓✔✗✘★☆🔊]/g, ' ')
      .replace(/\s+/g, ' ');
  U.speak = (text) => {
    if (!U.canSpeak) return;
    try {
      speechSynthesis.cancel();
      const ut = new SpeechSynthesisUtterance(U.speechText(text));
      ut.lang = 'es-ES';
      ut.rate = 0.92;
      const vs = speechSynthesis.getVoices();
      const v = vs.find((v) => v.lang === 'es-ES') || vs.find((v) => v.lang && v.lang.startsWith('es'));
      if (v) ut.voice = v;
      speechSynthesis.speak(ut);
    } catch (e) {}
  };
  U.stopSpeak = () => {
    try { if (U.canSpeak) speechSynthesis.cancel(); } catch (e) {}
  };

  /* Guardado */
  U.store = {
    key: 'mates-abn-2p-v1',
    load() {
      try { return JSON.parse(localStorage.getItem(this.key)) || {}; } catch (e) { return {}; }
    },
    save(d) {
      try { localStorage.setItem(this.key, JSON.stringify(d)); } catch (e) {}
    },
  };

  /* Confeti */
  U.confetti = () => {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#ff6b5b', '#ffb703', '#2bb673', '#3a86ff', '#9b5de5', '#f15bb5'];
    const box = U.h('div', { class: 'confetti', 'aria-hidden': 'true' });
    for (let i = 0; i < 46; i++) {
      const p = U.h('i');
      p.style.left = Math.random() * 100 + '%';
      p.style.background = U.pick(colors);
      p.style.animationDelay = Math.random() * 0.35 + 's';
      p.style.setProperty('--dx', Math.random() * 160 - 80 + 'px');
      p.style.setProperty('--r', Math.random() * 720 - 360 + 'deg');
      box.append(p);
    }
    document.body.append(box);
    setTimeout(() => box.remove(), 2400);
  };

  window.U = U;
})();
