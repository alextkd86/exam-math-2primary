/* Las 13 actividades del examen: generador, interfaz, corrección y explicación */
(function () {
  const { h, rnd, pick, chance, shuffle } = U;
  const N = U.numInput;
  const P = U.p;
  const empty = (msg) => ({ ok: false, empty: true, msg });
  const pl = (n, one, many) => `${n} ${n === 1 ? one : many}`;

  /* ---------- 1. Números con letra ---------- */
  function normW(s) {
    return s.toLowerCase().replace(/[.,;:!¡¿?"'()]/g, ' ').replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function loose(s) {
    return U.noAcc(s).replace(/\by\b/g, ' ').replace(/[szc\s]/g, '');
  }
  let LOOSE = null;
  function looseMap() {
    if (!LOOSE) {
      LOOSE = new Map();
      for (let i = 0; i <= 1000; i++) {
        const k = loose(U.numWords(i));
        if (!LOOSE.has(k)) LOOSE.set(k, i);
      }
    }
    return LOOSE;
  }
  function lev(a, b) {
    const m = a.length, n = b.length;
    const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
    for (let j = 1; j <= n; j++) d[0][j] = j;
    for (let i = 1; i <= m; i++)
      for (let j = 1; j <= n; j++)
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  }
  function wordHint(w, e) {
    const we = U.noAcc(w), ee = U.noAcc(e);
    if (ee === 'ciento') return '<b>ciento</b> se escribe con <b>C</b>. «Siento» con S es otra palabra (la de «lo siento»).';
    if (ee === 'cien') return '<b>cien</b> se escribe con <b>C</b>.';
    if (ee.endsWith('cientos')) {
      const pre = e.slice(0, -7);
      let t = /s$/.test(pre)
        ? `<b>${e}</b> = ${pre} + cientos: lleva <b>S</b> y <b>C</b> seguidas (${pre}-cientos).`
        : `<b>${e}</b> = ${pre} + cientos, con <b>C</b>.`;
      if (!we.endsWith('s')) t += ' Y termina en <b>S</b>, porque son varios cientos.';
      return t;
    }
    if (/[sz]/.test(we) && ee.includes('c')) return `<b>${e}</b> se escribe con <b>C</b>.`;
    return `Se escribe <b>${e}</b>, no «${w}».`;
  }
  function placeHint(n) {
    const { c, d, u } = U.digits(n);
    return `${n} tiene ${pl(c, 'centena', 'centenas')}, ${pl(d, 'decena', 'decenas')} y ${pl(u, 'unidad', 'unidades')}.`;
  }
  function checkWords(raw, n) {
    const exp = U.numWords(n);
    const user = normW(raw || '');
    const sol = `${n} se escribe: <b>${exp}</b>`;
    if (!user) return empty('Escribe el número con letras.');
    if (user === exp) return { ok: true, msg: `${n} se escribe <b>${exp}</b>.` };
    if (U.noAcc(user) === U.noAcc(exp)) return { ok: true, msg: `¡Bien escrito! Un detalle: lleva tilde → <b>${exp}</b>.` };
    const hints = [];
    if (/^\d+$/.test(user.replace(/\s/g, ''))) hints.push('Tienes que escribirlo con <b>letras</b>, no con cifras.');
    const E = exp.split(' '), W = user.split(' ');
    const ua = U.noAcc(user);
    if (!hints.length && loose(user) === loose(exp)) {
      if (E.includes('y') && !W.includes('y')) hints.push(`Entre las decenas y las unidades va la palabra <b>y</b>: ${E.slice(-3).join(' ')}.`);
      const used = new Set();
      for (const e of E) {
        if (e === 'y') continue;
        const idx = W.findIndex((w, i) => !used.has(i) && loose(w) === loose(e));
        if (idx < 0) continue;
        used.add(idx);
        if (U.noAcc(W[idx]) !== U.noAcc(e)) hints.push(wordHint(W[idx], e));
      }
      if (!hints.length) hints.push('Fíjate en qué palabras van juntas y cuáles separadas.');
    } else if (!hints.length) {
      const m = looseMap().get(loose(user));
      if (m != null && m !== n) {
        hints.push(`Lo que has escrito es el número <b>${m}</b>, pero aquí pone <b>${n}</b>.`);
        hints.push(placeHint(n));
      } else {
        if (/siete ?[cs]ien/.test(ua)) hints.push('700 es especial: se dice <b>setecientos</b> (no «sietecientos»).');
        if (/cinco ?[cs]ien|sinco ?[cs]ien/.test(ua)) hints.push('500 es especial: se dice <b>quinientos</b>.');
        if (/nueve ?[cs]ien/.test(ua)) hints.push('900 es especial: se dice <b>novecientos</b>.');
        if (/\b[cs]ien\b/.test(ua) && n > 100 && n < 200) hints.push('Si después del 100 vienen más números se dice <b>ciento</b>: ciento uno, ciento veinte…');
        if (/\b[cs]iento\b/.test(ua) && n === 100) hints.push('El 100 solo se dice <b>cien</b>.');
        if (/(die[sz]|veinte) y /.test(ua)) hints.push('Del 16 al 29 se escribe en una sola palabra: dieciséis, veinticinco…');
        if (E.includes('y') && !W.includes('y')) hints.push(`Entre las decenas y las unidades va la palabra <b>y</b>: ${E.slice(-3).join(' ')}.`);
        const used = new Set();
        for (const e of E) {
          if (W.some((w, i) => !used.has(i) && U.noAcc(w) === U.noAcc(e) && used.add(i))) continue;
          if (e === 'y') continue;
          const idx = W.findIndex((w, i) => !used.has(i) && (loose(w) === loose(e) || lev(U.noAcc(w), U.noAcc(e)) <= 2));
          if (idx >= 0) {
            used.add(idx);
            if (!/(siete|cinco|nueve)/.test(W[idx])) hints.push(wordHint(W[idx], e));
          } else if (!hints.length) hints.push(`Falta la palabra <b>${e}</b>.`);
        }
        if (!hints.length) hints.push(placeHint(n));
      }
    }
    return { ok: false, msg: P([...new Set(hints), sol]), solution: P([sol]) };
  }

  const A1 = {
    id: 1, title: 'Escribe el número con letra', short: 'Números con letra', icon: '✍️', exam: 'NC',
    examNote: 'Escribió «siento», «dosiento», «catorse», «tressientos», «veintisinco»… Las cuentas estaban bien, pero falló la <b>C</b>: ciento, doscientos, trescientos, catorce, cinco y veinticinco van con C.',
    how: `<p>Lee el número por partes: primero las <b>centenas</b>, después el resto.</p>
      <ul><li>100 → <b>cien</b>. De 101 a 199 → <b>ciento</b>… (¡con C!): ciento uno, ciento diecisiete.</li>
      <li>200 <b>doscientos</b> · 300 <b>trescientos</b> · 400 cuatrocientos · 500 <b>quinientos</b> · 600 seiscientos · 700 <b>setecientos</b> · 800 ochocientos · 900 <b>novecientos</b></li>
      <li>Con C también: catorce, quince, cinco, cincuenta, veinticinco.</li>
      <li>Del 16 al 29 va todo junto: dieciséis, veintitrés. Desde el 31 se pone «y»: cincuenta <b>y</b> siete.</li></ul>`,
    gen() {
      const f = pick([
        () => rnd(101, 199),
        () => rnd(2, 9) * 100 + rnd(0, 99),
        () => rnd(1, 9) * 100 + pick([5, 13, 14, 15, 25, 50, 55, 57, 45, 15]),
        () => rnd(2, 9) * 100,
        () => rnd(2, 9) * 100 + rnd(1, 9),
      ]);
      return { n: f() };
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, 'Escribe con letras este número:'), h('div', { class: 'bignum' }, p.n));
      const inp = h('input', { type: 'text', class: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder: 'Escribe aquí…', 'aria-label': 'número con letras', enterkeyhint: 'done' });
      box.append(inp);
      return { check(mark) { const r = checkWords(inp.value, p.n); if (mark && !r.empty) U.mark(inp, r.ok); return r; } };
    },
  };

  /* ---------- 2. ¿Qué número es? ---------- */
  const A2 = {
    id: 2, title: '¿Qué número es?', short: '¿Qué número es?', icon: '🔍', exam: 'PC',
    examNote: 'En «2 cuadrados, 2 bolitas y 2 palitos» puso 242 en vez de <b>222</b>, y con «2 bolitas y 4 palitos» se lió (es <b>24</b>, sin centenas).',
    how: `<p>Cuenta cada tipo de dibujo por separado:</p>
      <ul><li><b>Cuadrado</b> con raya = 1 centena = 100</li><li><b>Palito con bolita</b> = 1 decena = 10</li><li><b>Palito</b> solo = 1 unidad = 1</li></ul>
      <p>Si no hay cuadrados, el número tiene solo 2 cifras. Si no hay palitos con bolita pero sí cuadrados, en las decenas va un <b>0</b> (305).</p>`,
    gen() {
      let c, d, u;
      do { c = pick([0, 1, 1, 2, 2, 3, 3, 4]); d = pick([0, 0, 1, 2, 3, 4, 5]); u = rnd(0, 9); } while (c * 100 + d * 10 + u < 10);
      return { c, d, u, n: c * 100 + d * 10 + u };
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, '¿Qué número es? Cuenta los palillos.'), h('div', { class: 'draw', html: U.palillos(p.c, p.d, p.u) }));
      const inp = N({ label: 'número' });
      box.append(h('div', { class: 'row-center' }, h('span', { class: 'big' }, 'Es el'), inp));
      return {
        check(mark) {
          const v = U.val(inp);
          if (v == null) return empty('Escribe el número.');
          const br = `${p.c} centenas → ${p.c * 100} · ${p.d} decenas → ${p.d * 10} · ${p.u} unidades → ${p.u}. Total: <b>${p.n}</b>`;
          const ok = v === p.n;
          if (mark) U.mark(inp, ok);
          if (ok) return { ok, msg: br };
          const hints = [];
          if (isNaN(v)) hints.push('Escribe solo cifras.');
          else if (p.c === 0 && v >= 100) hints.push('No hay ningún <b>cuadrado</b> (centena), así que el número solo tiene 2 cifras.');
          else if (p.d === 0 && p.c > 0 && v === p.c * 10 + p.u) hints.push(`¡Cuidado con el 0! No hay palitos con bolita (decenas), así que en las decenas va un <b>0</b>: ${p.n}.`);
          else {
            const g = U.digits(v);
            if (g.c !== p.c) hints.push(`Cuenta los <b>cuadrados</b> (centenas): hay ${p.c}.`);
            if (g.d !== p.d) hints.push(`Cuenta los <b>palitos con bolita</b> (decenas): hay ${p.d}.`);
            if (g.u !== p.u) hints.push(`Cuenta los <b>palitos sueltos</b> (unidades): hay ${p.u}.`);
          }
          hints.push(br);
          return { ok, msg: P(hints), solution: P([br]) };
        },
      };
    },
  };

  /* ---------- 3. Dibuja los palillos ---------- */
  const A3 = {
    id: 3, title: 'Dibuja los palillos', short: 'Dibuja los palillos', icon: '🥢', exam: 'C',
    examNote: '¡Lo hizo bien! Aquí solo repasamos.',
    how: `<p>Mira las cifras del número: la primera dice cuántos <b>cuadrados</b> (centenas), la segunda cuántos <b>palitos con bolita</b> (decenas) y la última cuántos <b>palitos</b> (unidades).</p><p>Ejemplo: 207 → 2 cuadrados, 0 palitos con bolita y 7 palitos.</p>`,
    gen() {
      return { n: pick([rnd(100, 499), rnd(100, 499), rnd(1, 4) * 100 + rnd(0, 9), rnd(10, 99)]) };
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, `Dibuja con palillos el número ${p.n}`), h('div', { class: 'bignum' }, p.n));
      const st = { c: 0, d: 0, u: 0 };
      const prev = h('div', { class: 'draw' });
      const defs = [['c', 'Centenas', 1, 0, 0], ['d', 'Decenas', 0, 1, 0], ['u', 'Unidades', 0, 0, 1]];
      const rows = defs.map(([k, label, c, d, u]) => {
        const out = h('span', { class: 'cnt-val', 'aria-live': 'polite' }, '0');
        const row = h('div', { class: 'counter' },
          h('span', { class: 'cnt-label' }, h('span', { class: 'cnt-ico', html: U.palillos(c, d, u) }), label),
          h('div', { class: 'cnt-ctrl' },
            h('button', { class: 'cnt-btn', type: 'button', 'aria-label': 'quitar ' + label, onclick: () => { if (st[k] > 0) { st[k]--; upd(); } } }, '−'),
            out,
            h('button', { class: 'cnt-btn', type: 'button', 'aria-label': 'añadir ' + label, onclick: () => { if (st[k] < 9) { st[k]++; upd(); } } }, '+')));
        row._out = out; row._k = k;
        return row;
      });
      function upd() {
        rows.forEach((r) => (r._out.textContent = st[r._k]));
        prev.innerHTML = st.c + st.d + st.u ? U.palillos(st.c, st.d, st.u) : '<span class="muted">Pulsa + para dibujar</span>';
      }
      upd();
      box.append(h('div', { class: 'counters' }, rows), prev);
      return {
        check(mark) {
          if (st.c + st.d + st.u === 0) return empty('Pulsa los botones + para dibujar los palillos.');
          const t = U.digits(p.n);
          const ok = st.c === t.c && st.d === t.d && st.u === t.u;
          if (mark) rows.forEach((r) => U.mark(r, st[r._k] === t[r._k]));
          const br = `${p.n} = ${t.c} centenas (${t.c} cuadrados) + ${t.d} decenas (${t.d} palitos con bolita) + ${t.u} unidades (${t.u} palitos).`;
          if (ok) return { ok, msg: br };
          const hints = [];
          const names = { c: 'cuadrados (centenas)', d: 'palitos con bolita (decenas)', u: 'palitos (unidades)' };
          for (const k of ['c', 'd', 'u']) if (st[k] !== t[k]) hints.push(`Necesitas <b>${t[k]}</b> ${names[k]} y has puesto ${st[k]}.`);
          hints.push(br);
          return { ok, msg: P(hints), solution: P([br]) + `<div class="draw">${U.palillos(t.c, t.d, t.u)}</div>` };
        },
      };
    },
  };

  /* ---------- 4. Series ---------- */
  const A4 = {
    id: 4, title: 'Sigue las series', short: 'Series', icon: '🪜', exam: 'PC',
    examNote: 'Dejó casillas vacías al final: en 100, 110… faltaba el <b>200</b>; en 299, 289… faltaban <b>209 y 199</b>; en 190, 170… faltaba el <b>90</b>. Le cuesta cuando cambia la centena.',
    how: `<p>Mira los dos primeros números: ¿cuánto sube o baja? Esa cantidad se repite siempre.</p>
      <p>¡Ojo al cambiar de centena! 190 + 10 = <b>200</b> (19 decenas + 1 = 20 decenas). 209 − 10 = <b>199</b>.</p>
      <p>Rellena <b>todas</b> las casillas, hasta la última.</p>`,
    gen() {
      const types = [[10, 1], [10, -1], [10, -1], [20, 1], [20, -1], [30, 1], [5, 1], [100, 1], [50, 1], [10, 1]];
      for (;;) {
        const [step, dir] = pick(types);
        let start;
        if (step === 100) start = pick([0, 10, 20, 50, 100, 25, 110]);
        else if (step === 30 && chance(0.4)) start = 0;
        else {
          const H = rnd(1, 8) * 100, k = rnd(2, 4);
          const off = step === 10 || step === 20 ? pick([0, 0, 9, 5, 1]) : 0;
          start = dir > 0 ? H - step * k + off : H + step * k + off - (off ? step : 0);
        }
        const seq = Array.from({ length: 8 }, (_, i) => start + dir * step * i);
        if (seq.every((v) => v >= 0 && v <= 999)) return { step, dir, seq };
      }
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, 'Sigue la serie hasta la última casilla.'));
      const inputs = [];
      const cells = p.seq.map((v, i) => {
        if (i < 2) return h('div', { class: 'cell given' }, v);
        const inp = N({ label: 'casilla ' + (i + 1) });
        inputs.push(inp);
        return h('div', { class: 'cell' }, inp);
      });
      box.append(h('div', { class: 'series' }, cells));
      return {
        check(mark) {
          const vals = inputs.map(U.val);
          if (vals.every((v) => v == null)) return empty('Completa la serie.');
          let ok = true, firstBad = -1, empties = 0;
          vals.forEach((v, j) => {
            const i = j + 2, good = v === p.seq[i];
            if (!good) { ok = false; if (v == null) empties++; else if (firstBad < 0) firstBad = i; }
            if (mark) U.mark(inputs[j], good);
          });
          const s = p.step, sign = p.dir > 0 ? '+' : '−';
          const rule = p.dir > 0 ? `La serie va <b>sumando ${s}</b>: ${p.seq[0]} + ${s} = ${p.seq[1]}.` : `La serie va <b>restando ${s}</b>: ${p.seq[0]} − ${s} = ${p.seq[1]}.`;
          const sol = `La serie completa es: <b>${p.seq.join(', ')}</b>.`;
          if (ok) return { ok, msg: rule };
          const hints = [rule];
          if (firstBad >= 0) {
            const a = p.seq[firstBad - 1], b = p.seq[firstBad];
            hints.push(`Casilla ${firstBad + 1}: ${a} ${sign} ${s} = <b>${b}</b>.`);
            if (Math.floor(a / 100) !== Math.floor(b / 100)) hints.push(`¡Aquí cambia la centena! Del ${Math.floor(a / 100) * 100} y pico pasamos al <b>${Math.floor(b / 100) * 100}</b> y pico.`);
          }
          if (empties) hints.push(`Has dejado ${empties} casilla${empties > 1 ? 's' : ''} vacía${empties > 1 ? 's' : ''}: la serie sigue hasta el final.`);
          hints.push(sol);
          return { ok, msg: P(hints), solution: P([sol]) };
        },
      };
    },
  };

  /* ---------- 5. Suma y resta mental ---------- */
  function explainOp(p, v) {
    const [a, b] = p.terms, res = p.res;
    const L = [];
    if (p.op === '+') {
      if (p.terms.length === 3) {
        const [x, y, z] = p.terms;
        L.push(`Suma de dos en dos: ${x} + ${y} = ${x + y}, y ${x + y} + ${z} = <b>${res}</b>.`);
        if ([x, y, z].every((t) => t % 100 === 0)) L.push(`O con centenas: ${x / 100} + ${y / 100} + ${z / 100} = ${res / 100} centenas = ${res}.`);
      } else if (a % 10 === 0 && b % 10 === 0) {
        L.push(`Piensa en decenas: ${a} son ${a / 10} decenas y ${b} son ${b / 10} decenas. ${a / 10} + ${b / 10} = ${res / 10} decenas = <b>${res}</b>.`);
      } else {
        L.push(`Suma por partes: ${U.sumSteps(a, b).join(' → ')}.`);
      }
      if (v != null && !isNaN(v) && v > 999 && v > res * 3) L.push('Te ha salido un número enorme: ¿has puesto las cifras una detrás de otra? Sumar es juntar las cantidades.');
      if (p.terms.length === 2) L.push(`Comprueba: ${res} − ${b} = ${a} ✓`);
    } else {
      if (b < 10 && a % 10 < b) {
        if (a % 10 === 0) L.push(`Rompe el ${a} en ${a - 10} y 10. Al 10 le quitas ${b}: 10 − ${b} = ${10 - b} (son amigos del 10). Juntas: ${a - 10} + ${10 - b} = <b>${res}</b>.`);
        else L.push(`Resta en dos pasos: ${U.subSteps(a, b).join(' → ')}.`);
        if (v === a - 10 + b && a % 10 === 0) L.push(`Has puesto un ${b} en las unidades, pero estás <b>quitando</b> ${b}. Lo que queda en las unidades es su amigo del 10: ${10 - b}.`);
      } else if (a % 10 === 0 && b % 10 === 0 && b > 0) {
        L.push(`Piensa en decenas: ${a / 10} decenas − ${b / 10} decenas = ${res / 10} decenas = <b>${res}</b>.`);
      } else {
        L.push(`Resta por partes: ${U.subSteps(a, b).join(' → ')}.`);
      }
      if (v != null && !isNaN(v) && v > a) L.push(`Al restar, el resultado tiene que ser <b>más pequeño</b> que ${a}.`);
      L.push(`Comprueba sumando: ${res} + ${b} = ${a} ✓` + (v != null && !isNaN(v) && v !== res ? ` (con tu número: ${v} + ${b} = ${v + b}, no da ${a}).` : ''));
    }
    return L;
  }
  const A5 = {
    id: 5, title: 'Suma y resta', short: 'Suma y resta', icon: '➕', exam: 'PC',
    examNote: 'Falló <b>120 + 80</b> (es 200), <b>90 − 6</b> (puso 86, es 84) y <b>30 − 4</b> (puso 24, es 26). Lo que más cuesta: restar unidades a un número redondo.',
    how: `<p><b>Restar a un número redondo</b> (90 − 6): rompe el 90 en 80 + 10. Al 10 le quitas 6 → quedan 4. Juntas 80 + 4 = <b>84</b>.</p>
      <p><b>Sumar decenas</b> (120 + 80): 12 decenas + 8 decenas = 20 decenas = <b>200</b>.</p>
      <p>Para comprobar una resta, suma: 84 + 6 = 90 ✓</p>`,
    gen() {
      const t = pick(['s10', 's10', 'sH', 's3', 's2', 'r1', 'r1', 'r1', 'r10', 'rS']);
      let terms, op;
      if (t === 's10') {
        let a, b;
        do {
          a = rnd(1, 8) * 100 + rnd(1, 9) * 10;
          b = chance(0.5) ? 100 - (a % 100) + (chance(0.3) ? 100 : 0) : (chance(0.3) ? 100 : 0) + rnd(1, 9) * 10;
        } while (a + b > 990);
        terms = [a, b]; op = '+';
      } else if (t === 'sH') {
        let a, b;
        do { a = rnd(1, 8) * 100 + rnd(0, 9) * 10 + rnd(0, 5); b = rnd(1, 4) * 10 + rnd(0, 4); } while ((a % 10) + (b % 10) >= 10 || a + b > 999);
        terms = [a, b]; op = '+';
      } else if (t === 's3') {
        let x;
        do { x = [rnd(1, 4), rnd(1, 4), rnd(1, 3)].map((v) => v * 100); } while (x[0] + x[1] + x[2] > 900);
        terms = x; op = '+';
      } else if (t === 's2') {
        terms = [rnd(11, 49), rnd(11, 49)]; op = '+';
      } else if (t === 'r1') {
        const a = (chance(0.3) ? rnd(1, 4) * 100 : 0) + rnd(2, 9) * 10;
        terms = [a, rnd(2, 9)]; op = '-';
      } else if (t === 'r10') {
        const a = rnd(1, 9) * 100 + rnd(1, 9) * 10;
        terms = [a, rnd(1, (a % 100) / 10) * 10]; op = '-';
      } else {
        const a = rnd(5, 59);
        terms = [a, chance(0.4) ? Math.floor(a / 10) * 10 || a : rnd(1, Math.min(a, 9))]; op = '-';
      }
      const res = op === '+' ? terms.reduce((s, x) => s + x, 0) : terms[0] - terms[1];
      return { terms, op, res };
    },
    render(p, box) {
      const sym = p.op === '+' ? ' + ' : ' − ';
      const inp = N({ label: 'resultado' });
      box.append(h('p', { class: 'prompt' }, p.op === '+' ? 'Calcula la suma:' : 'Calcula la resta:'),
        h('div', { class: 'equation' }, h('span', null, p.terms.join(sym) + ' ='), inp));
      return {
        check(mark) {
          const v = U.val(inp);
          if (v == null) return empty('Escribe el resultado.');
          const ok = v === p.res;
          if (mark) U.mark(inp, ok);
          const L = explainOp(p, v);
          if (ok) return { ok, msg: `${p.terms.join(sym)} = <b>${p.res}</b>` };
          return { ok, msg: P(L), solution: P([`${p.terms.join(sym)} = <b>${p.res}</b>`, L[0]]) };
        },
      };
    },
  };

  /* ---------- 6. Amigos del 100 y del 1000 ---------- */
  function bar(a, t) {
    const seg = t / 10, full = Math.floor(a / seg), half = a % seg ? (a % seg) / seg : 0;
    let s = '';
    for (let i = 0; i < 10; i++) {
      const w = i < full ? 100 : i === full ? half * 100 : 0;
      s += `<span class="seg"><span style="width:${w}%"></span></span>`;
    }
    return `<div class="bar" aria-hidden="true">${s}</div><div class="bar-leg"><span>0</span><span>${t}</span></div>`;
  }
  const A6 = {
    id: 6, title: 'Amigos del 100 y del 1000', short: 'Amigos del 100 y 1000', icon: '🤝', exam: 'PC',
    examNote: 'Se equivocó en los casos con 0: el amigo de <b>100</b> para llegar a 1000 es <b>900</b> (puso 0) y el de <b>0</b> es <b>1000</b> (puso 100).',
    how: `<p>Dos números son <b>amigos del 100</b> si juntos suman 100 (70 y 30). Son <b>amigos del 1000</b> si suman 1000 (300 y 700).</p>
      <p>Truco: para el 100 piensa en decenas (70 son 7 decenas, faltan 3 → 30). Para el 1000 piensa en centenas (300 son 3 centenas, faltan 7 → 700).</p>
      <p>Si ya tienes todo, el amigo es 0. Si tienes 0, el amigo es el número entero.</p>`,
    gen() {
      const t = chance(0.5) ? 100 : 1000;
      let a;
      if (t === 100) a = chance(0.22) ? pick([0, 100]) : chance(0.3) ? rnd(1, 19) * 5 : rnd(1, 9) * 10;
      else a = chance(0.25) ? pick([0, 100, 1000]) : chance(0.25) ? rnd(1, 19) * 50 : rnd(1, 9) * 100;
      return { t, a, res: t - a };
    },
    render(p, box) {
      const inp = N({ label: 'amigo' });
      box.append(h('p', { class: 'prompt' }, `¿Cuál es el amigo del ${p.t}?`), h('div', { class: 'equation' }, h('span', null, `${p.a} +`), inp, h('span', null, `= ${p.t}`)));
      return {
        check(mark) {
          const v = U.val(inp);
          if (v == null) return empty('Escribe el número que falta.');
          const { t, a, res } = p;
          const ok = v === res;
          if (mark) U.mark(inp, ok);
          const L = [];
          const seg = t / 10, uname = t === 100 ? 'decenas' : 'centenas';
          if (a === t) L.push(`Si ya tienes ${t}, no te falta nada: el amigo es <b>0</b>.`);
          else if (a === 0) L.push(`Si tienes 0, te falta todo: el amigo es <b>${t}</b>.`);
          else if (a % seg === 0) { const one = uname.slice(0, -1); L.push(`${a} son ${pl(a / seg, one, uname)}. Para llegar a 10 ${uname} (${t}) faltan ${pl(10 - a / seg, one, uname)} = <b>${res}</b>.`); }
          else {
            const nx = Math.ceil(a / seg) * seg;
            L.push(`Ve a saltos: de ${a} a ${nx} hay ${nx - a}, y de ${nx} a ${t} hay ${t - nx}. Juntos: ${nx - a} + ${t - nx} = <b>${res}</b>.`);
          }
          if (!ok && !isNaN(v)) {
            if (v === a && a !== res) L.unshift('Has repetido el mismo número.');
            else if (t === 1000 && a > 0 && a < 100 && a + v === 100) L.unshift('Ese es el amigo del <b>100</b>, pero aquí buscamos el amigo del <b>1000</b>.');
            else if (Math.abs(a + v - t) <= seg && a + v !== t) L.unshift(`Casi: ${a} + ${v} = ${a + v}. Te ${a + v > t ? 'pasas' : 'quedas corta'} por ${Math.abs(a + v - t)}.`);
          }
          L.push(`Comprueba: ${a} + ${res} = ${t} ✓`);
          const viz = bar(a, t);
          if (ok) return { ok, msg: `${a} + ${res} = ${t}` };
          return { ok, msg: P(L) + viz, solution: P([`${a} + <b>${res}</b> = ${t}`]) + viz };
        },
      };
    },
  };

  /* ---------- 7. Rejilla (MUEVO / QUITO) ---------- */
  function gridSolution(p) {
    let x = p.a, y = p.b;
    const rows = [];
    for (const m of U.placeParts(p.b)) {
      x = p.op === '+' ? x + m : x - m; y -= m;
      rows.push(`<tr><td>${m}</td><td>${x}</td><td>${y}</td></tr>`);
    }
    return `<table class="mini"><thead><tr><th>${p.op === '+' ? 'MUEVO' : 'QUITO'}</th><th>${p.a}</th><th>${p.b}</th></tr></thead><tbody>${rows.join('')}</tbody></table><p>Resultado: <b>${p.res}</b></p>`;
  }
  const A7 = {
    id: 7, title: 'Suma y resta con rejilla', short: 'Rejilla', icon: '🧮', exam: 'NC',
    examNote: 'En 234 + 128 iba muy bien hasta la última fila: 359 + 3 lo hizo como 389 (sumó 3 <b>decenas</b> en vez de 3 unidades). El resultado era <b>362</b>. En la resta 232 − 124 el resultado es <b>108</b>.',
    how: `<p><b>Suma (MUEVO):</b> pasas cantidades del número de la derecha al del centro. En cada fila: escribe lo que mueves, <b>súmaselo</b> al del centro y <b>réstaselo</b> al de la derecha. Cuando la derecha llega a <b>0</b>, el del centro es el resultado.</p>
      <p><b>Resta (QUITO):</b> quitas <b>lo mismo</b> a los dos números. Cuando el de la derecha llega a 0, el del centro es el resultado.</p>
      <p>Truco: mueve primero las centenas, luego las decenas y al final las unidades. ¡Fíjate bien si mueves unidades o decenas!</p>
      <table class="mini"><thead><tr><th>MUEVO</th><th>234</th><th>128</th></tr></thead><tbody><tr><td>100</td><td>334</td><td>28</td></tr><tr><td>20</td><td>354</td><td>8</td></tr><tr><td>8</td><td>362</td><td>0</td></tr></tbody></table>`,
    gen() {
      if (chance(0.5)) {
        let a, b;
        do { a = rnd(110, 499); b = rnd(102, 399); } while (a + b > 999 || (a % 10) + (b % 10) < 10);
        return { op: '+', a, b, res: a + b };
      }
      let a, b;
      do { a = rnd(200, 699); b = rnd(101, a - 40); } while (a % 10 >= b % 10);
      return { op: '-', a, b, res: a - b };
    },
    render(p, box) {
      const suma = p.op === '+';
      box.append(h('p', { class: 'prompt' }, suma ? `Suma con rejilla: ${p.a} + ${p.b}` : `Resta con rejilla: ${p.a} − ${p.b}`));
      const grid = h('div', { class: 'grid3' },
        h('div', { class: 'gh' }, suma ? 'MUEVO' : 'QUITO'), h('div', { class: 'gh' }, p.a), h('div', { class: 'gh' }, p.b));
      const rows = [];
      function addRow() {
        const r = [N({ label: suma ? 'muevo' : 'quito' }), N({ label: 'centro' }), N({ label: 'derecha' })];
        rows.push(r);
        grid.append(...r.map((i) => h('div', { class: 'gc' }, i)));
        if (rows.length >= 7) addBtn.disabled = true;
      }
      const addBtn = h('button', { type: 'button', class: 'btn small ghost', onclick: () => { addRow(); rows[rows.length - 1][0].focus(); } }, '+ Añadir fila');
      for (let i = 0; i < 4; i++) addRow();
      const res = N({ label: 'resultado', cls: 'wide' });
      box.append(h('div', { class: 'grid-wrap' }, grid), h('div', { class: 'row-center' }, addBtn), h('div', { class: 'row-center result-line' }, h('span', null, 'Resultado:'), res));
      return {
        check(mark) {
          const vals = rows.map((r) => r.map(U.val));
          const used = vals.map((r, i) => [r, i]).filter(([r]) => r.some((v) => v != null));
          const rv = U.val(res);
          if (!used.length && rv == null) return empty('Rellena la rejilla fila a fila.');
          if (mark) U.clearMarks(box);
          let x = p.a, y = p.b, err = null, badRow = -1;
          const opS = suma ? '+' : '−';
          for (const [[m, n1, n2], i] of used) {
            const R = i + 1;
            if (m == null || n1 == null || n2 == null || isNaN(m) || isNaN(n1) || isNaN(n2)) { err = `Completa la fila ${R}: lo que ${suma ? 'mueves' : 'quitas'} y los dos números.`; badRow = i; break; }
            if (m === 0) { err = `Fila ${R}: ${suma ? 'mover' : 'quitar'} 0 no sirve, escribe una cantidad.`; badRow = i; break; }
            if (m > y) { err = `Fila ${R}: quieres ${suma ? 'mover' : 'quitar'} ${m}, pero a la derecha solo quedan ${y}. No puedes ${suma ? 'mover' : 'quitar'} más de lo que hay.`; badRow = i; break; }
            const e1 = suma ? x + m : x - m, e2 = y - m;
            if (n1 !== e1) {
              const L = [`Fila ${R}, columna del centro: ${x} ${opS} ${m} = <b>${e1}</b>, no ${n1}.`];
              const diff = Math.abs(n1 - e1);
              if (diff === 9 * m) L.push(`¡Ojo! Has ${suma ? 'sumado' : 'quitado'} ${m * 10} en vez de ${m}. ${m < 10 ? `El ${m} son <b>unidades</b>, no decenas.` : ''}`);
              else if (m < 10 && (x % 10) + (suma ? m : -m) >= 10 && suma) L.push(`Al sumar las unidades pasas de decena: ${U.sumSteps(x, m).join(' → ')}.`);
              else if (!suma) L.push(`Resta por partes: ${U.subSteps(x, m).join(' → ')}.`);
              err = P(L); badRow = i;
              if (mark) { U.mark(rows[i][0], true); U.mark(rows[i][1], false); }
              break;
            }
            if (n2 !== e2) {
              err = `Fila ${R}, columna de la derecha: ${suma ? 'lo que mueves sale de aquí' : `al ${y} también le quitas ${m}`}: ${y} − ${m} = <b>${e2}</b>, no ${n2}.`; badRow = i;
              if (mark) { U.mark(rows[i][0], true); U.mark(rows[i][1], true); U.mark(rows[i][2], false); }
              break;
            }
            if (mark) rows[i].forEach((inp) => U.mark(inp, true));
            x = e1; y = e2;
          }
          const intro = suma ? '' : '<p>Recuerda: en la resta se quita <b>lo mismo</b> a los dos números.</p>';
          if (err) {
            if (mark && badRow >= 0 && !rows[badRow].some((i) => i.classList.contains('is-bad'))) rows[badRow].forEach((i) => U.mark(i, false));
            return { ok: false, msg: (err.startsWith('<p>') ? err : P([err])) + intro, solution: gridSolution(p) };
          }
          if (y !== 0) return { ok: false, msg: P([`Todavía quedan <b>${y}</b> a la derecha. Sigue añadiendo filas hasta que llegue a 0.`]), solution: gridSolution(p) };
          if (rv == null || rv !== p.res) {
            if (mark) U.mark(res, false);
            return { ok: false, msg: P([`La rejilla está bien. El resultado es el número que queda en el centro cuando la derecha llega a 0: <b>${x}</b>.`]), solution: gridSolution(p) };
          }
          if (mark) U.mark(res, true);
          return { ok: true, msg: `${p.a} ${opS} ${p.b} = <b>${p.res}</b>` };
        },
      };
    },
  };

  /* ---------- 8. Huchas ---------- */
  const MONEY = [
    { v: 100, t: 'b', name: 'billete de 100 €' }, { v: 50, t: 'b', name: 'billete de 50 €' }, { v: 20, t: 'b', name: 'billete de 20 €' },
    { v: 10, t: 'b', name: 'billete de 10 €' }, { v: 5, t: 'b', name: 'billete de 5 €' }, { v: 2, t: 'm', name: 'moneda de 2 €' }, { v: 1, t: 'm', name: 'moneda de 1 €' },
  ];
  const BANKS = ['🐷', '🐢', '🐱', '🍎', '🚗', '🐘', '🦉'];
  const A8 = {
    id: 8, title: '¿Cuánto dinero hay en la hucha?', short: 'Monedas y billetes', icon: '💶', exam: 'PC',
    examNote: 'En una hucha se le pasaron monedas: había <b>133 €</b> y puso 130. Hay que contar también las monedas.',
    how: `<p>Cuenta <b>de mayor a menor</b>: primero los billetes de 100, luego los de 50, 20, 10, 5 y por último las monedas.</p>
      <p>Ve sumando poco a poco: 100, 200… 210, 220… 221, 222. Tacha con el dedo lo que ya has contado.</p>`,
    gen() {
      for (;;) {
        const counts = { 100: rnd(0, 3), 50: chance(0.45) ? rnd(1, 2) : 0, 20: chance(0.3) ? rnd(1, 2) : 0, 10: rnd(0, 4), 5: chance(0.25) ? 1 : 0, 2: chance(0.3) ? rnd(1, 3) : 0, 1: chance(0.65) ? rnd(1, 5) : 0 };
        const total = Object.entries(counts).reduce((s, [v, c]) => s + v * c, 0);
        const items = Object.values(counts).reduce((s, c) => s + c, 0);
        if (total >= 30 && total <= 500 && items >= 3 && items <= 12) {
          const list = [];
          MONEY.forEach((m) => { for (let i = 0; i < counts[m.v]; i++) list.push(m.v); });
          return { counts, total, list: shuffle(list), bank: pick(BANKS) };
        }
      }
    },
    render(p, box) {
      const items = p.list.map((v) => {
        const m = MONEY.find((x) => x.v === v);
        return m.t === 'b' ? h('div', { class: `bill b${v}`, 'aria-label': m.name }, h('b', null, v), h('small', null, '€')) : h('div', { class: `coin c${v}`, 'aria-label': m.name }, h('b', null, v), h('small', null, '€'));
      });
      const inp = N({ label: 'euros' });
      box.append(h('p', { class: 'prompt' }, '¿Cuánto dinero hay en la hucha?'),
        h('div', { class: 'bank' }, h('span', { class: 'bank-ico', 'aria-hidden': 'true' }, p.bank), h('div', { class: 'money' }, items)),
        h('div', { class: 'row-center' }, h('span', { class: 'big' }, 'Hay'), inp, h('span', { class: 'big' }, '€')));
      return {
        check(mark) {
          const v = U.val(inp);
          if (v == null) return empty('Escribe cuántos euros hay.');
          const ok = v === p.total;
          if (mark) U.mark(inp, ok);
          const groups = MONEY.filter((m) => p.counts[m.v]).map((m) => {
            const c = p.counts[m.v];
            const nm = c > 1 ? m.name.replace('billete', 'billetes').replace('moneda', 'monedas') : m.name;
            return `${c} ${nm} = ${c * m.v} €`;
          });
          const sum = MONEY.filter((m) => p.counts[m.v]).map((m) => p.counts[m.v] * m.v).join(' + ') + ` = <b>${p.total} €</b>`;
          if (ok) return { ok, msg: sum };
          const L = [];
          if (!isNaN(v)) {
            const diff = p.total - v;
            const miss = MONEY.find((m) => p.counts[m.v] && m.v === Math.abs(diff));
            if (miss) L.push(diff > 0 ? `Te ha faltado contar un${miss.t === 'm' ? 'a' : ''} <b>${miss.name}</b>.` : `Has contado un${miss.t === 'm' ? 'a' : ''} <b>${miss.name}</b> de más.`);
          }
          L.push('Agrupa y cuenta: ' + groups.join(' · ') + '.');
          L.push(sum);
          return { ok, msg: P(L), solution: P([sum]) };
        },
      };
    },
  };

  /* ---------- 9. Crucinúmero ---------- */
  const A9 = {
    id: 9, title: 'Crucinúmero', short: 'Crucinúmero', icon: '🧩', exam: 'C',
    examNote: '¡Lo hizo bien! Aquí solo repasamos.',
    how: `<p>Es un trozo de la tabla de números:</p><ul><li>➡️ a la derecha: <b>+1</b></li><li>⬅️ a la izquierda: <b>−1</b></li><li>⬇️ abajo: <b>+10</b></li><li>⬆️ arriba: <b>−10</b></li></ul>`,
    gen() {
      const R = 5, C = 6;
      const k = rnd(10, 94), c0 = rnd(0, 4);
      const base = k * 10 + 1;
      const val = (r, c) => base + r * 10 + c0 + c;
      const key = (r, c) => r * C + c;
      const shape = new Map();
      const sr = rnd(1, 3), sc = rnd(1, 4);
      shape.set(key(sr, sc), [sr, sc]);
      const size = rnd(12, 15);
      while (shape.size < size) {
        const [r, c] = pick([...shape.values()]);
        const [dr, dc] = pick([[0, 1], [0, -1], [1, 0], [-1, 0]]);
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < R && nc >= 0 && nc < C) shape.set(key(nr, nc), [nr, nc]);
      }
      const cells = [...shape.values()].map(([r, c]) => ({ r, c, v: val(r, c) }));
      shuffle(cells).slice(0, 3).forEach((x) => (x.given = true));
      return { R, C, cells };
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, 'Completa el crucinúmero.'));
      const grid = h('div', { class: 'cruci', style: { gridTemplateColumns: `repeat(${p.C}, 1fr)` } });
      const byPos = new Map(p.cells.map((x) => [x.r * p.C + x.c, x]));
      for (let r = 0; r < p.R; r++)
        for (let c = 0; c < p.C; c++) {
          const x = byPos.get(r * p.C + c);
          if (!x) { grid.append(h('div', { class: 'cc void' })); continue; }
          if (x.given) grid.append(h('div', { class: 'cc given' }, x.v));
          else { x.inp = N({ label: 'casilla' }); grid.append(h('div', { class: 'cc' }, x.inp)); }
        }
      box.append(grid, h('p', { class: 'hint-line' }, '➡️ +1 · ⬅️ −1 · ⬇️ +10 · ⬆️ −10'));
      return {
        check(mark) {
          const ins = p.cells.filter((x) => x.inp);
          const vals = ins.map((x) => U.val(x.inp));
          if (vals.every((v) => v == null)) return empty('Rellena las casillas vacías.');
          let ok = true, first = null;
          ins.forEach((x, i) => { const g = vals[i] === x.v; if (!g) { ok = false; if (!first) first = x; } if (mark) U.mark(x.inp, g); });
          if (ok) return { ok, msg: 'Recuerda: derecha +1, abajo +10.' };
          const L = [];
          const nb = [[0, -1, '+ 1', 'a la derecha de'], [-1, 0, '+ 10', 'debajo de'], [0, 1, '− 1', 'a la izquierda de'], [1, 0, '− 10', 'encima de']];
          const known = (n) => n.given || U.val(n.inp) === n.v;
          let done = false;
          for (const pass of [true, false]) {
            for (const [dr, dc, op, txt] of nb) {
              if (done) break;
              const r = first.r + dr, c = first.c + dc;
              if (r < 0 || r >= p.R || c < 0 || c >= p.C) continue;
              const n = byPos.get(r * p.C + c);
              if (n && (!pass || known(n))) {
                L.push(`Hay una casilla ${txt} ${n.v}, así que es ${n.v} ${op} = <b>${first.v}</b>.`);
                done = true;
              }
            }
          }
          L.push('Derecha +1 · izquierda −1 · abajo +10 · arriba −10.');
          return { ok, msg: P(L), solution: P(['Mira la solución en las casillas: ' + ins.map((x) => x.v).join(', ') + '.']) };
        },
      };
    },
  };

  /* ---------- 10. Descomposición en araña ---------- */
  function exampleSplit(n) {
    if (n >= 100 && n % 100) { const a = Math.floor(n / 100) * 100; return [a, n - a]; }
    if (n >= 20) { const a = Math.floor(n / 20) * 10; return [a, n - a]; }
    const a = Math.floor(n / 2); return [a, n - a];
  }
  const A10 = {
    id: 10, title: 'Descomposición en araña', short: 'Descomposición (araña)', icon: '🕷️', exam: 'NC',
    examNote: 'El fallo clave: debajo del <b>100</b> puso 10 y 114, y debajo del 104 puso 123 y 1. ¡Estaba volviendo a romper el 124! Cada número se rompe en <b>dos que sumen ese mismo número</b>: 100 = 50 + 50.',
    how: `<p>El número del centro se rompe en <b>dos números que lo sumen</b>. Después, <b>cada uno</b> de esos dos se rompe otra vez en dos.</p>
      <p>Ejemplo con 124: 124 = <b>100 + 24</b>. Luego 100 = <b>50 + 50</b> y 24 = <b>20 + 4</b>.</p>
      <p>⚠️ Debajo del 100 tienen que ir dos números que sumen <b>100</b>, no 124.</p>`,
    gen() {
      const n = rnd(101, 499);
      let A = null;
      if (chance(0.5)) A = pick([Math.floor(n / 100) * 100, n - (n % 10), 100].filter((x) => x >= 2 && n - x >= 2));
      return { n, A };
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, `Rompe el ${p.n} en dos números, y luego rompe cada uno otra vez en dos.`));
      const inA = N({ label: 'parte 1' }), inB = N({ label: 'parte 2' });
      if (p.A != null) { inA.value = p.A; inA.readOnly = true; inA.classList.add('given'); }
      const leaves = [N({ label: 'parte 1 a' }), N({ label: 'parte 1 b' }), N({ label: 'parte 2 a' }), N({ label: 'parte 2 b' })];
      const lines1 = '<svg class="tree-lines" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><line x1="200" y1="0" x2="100" y2="30"/><line x1="200" y1="0" x2="300" y2="30"/></svg>';
      const lines2 = '<svg class="tree-lines" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><line x1="100" y1="0" x2="50" y2="30"/><line x1="100" y1="0" x2="150" y2="30"/><line x1="300" y1="0" x2="250" y2="30"/><line x1="300" y1="0" x2="350" y2="30"/></svg>';
      box.append(h('div', { class: 'tree' },
        h('div', { class: 'tr r1' }, h('div', { class: 'node root' }, p.n)),
        h('div', { class: 'tl', html: lines1 }),
        h('div', { class: 'tr r2' }, h('div', { class: 'node' }, inA), h('div', { class: 'node' }, inB)),
        h('div', { class: 'tl', html: lines2 }),
        h('div', { class: 'tr r3' }, leaves.map((l) => h('div', { class: 'node' }, l)))));
      return {
        check(mark) {
          const A = U.val(inA), B = U.val(inB), [a1, a2, b1, b2] = leaves.map(U.val);
          const all = [A, B, a1, a2, b1, b2];
          if (all.every((v, i) => v == null || (i === 0 && p.A != null))) return empty('Escribe los números de la araña.');
          const L = [];
          const sol = (() => {
            const [x, y] = p.A != null ? [p.A, p.n - p.A] : exampleSplit(p.n);
            const [x1, x2] = exampleSplit(x), [y1, y2] = exampleSplit(y);
            return `Una solución: ${p.n} = <b>${x} + ${y}</b> · ${x} = <b>${x1} + ${x2}</b> · ${y} = <b>${y1} + ${y2}</b>`;
          })();
          if (all.some((v) => v == null || isNaN(v))) {
            if (mark) [inA, inB, ...leaves].forEach((i, k) => { if (all[k] == null || isNaN(all[k])) U.mark(i, false); });
            return { ok: false, msg: P(['Rellena todos los círculos.']), solution: P([sol]) };
          }
          let okTop = A + B === p.n && A >= 2 && B >= 2;
          if (!okTop) {
            if (A + B === p.n && (A === 1 || B === 1)) L.push('El 1 no se puede romper en dos partes. Elige otra forma de romper el número de arriba (por ejemplo, con centenas).');
            else if (A === 0 || B === 0) L.push(`Poner 0 y ${p.n} no vale: rompe el ${p.n} en dos partes de verdad.`);
            else L.push(`Los dos números de la segunda fila tienen que sumar <b>${p.n}</b>: ${A} + ${B} = ${A + B}.${A < p.n ? ` Si uno es ${A}, el otro es ${p.n} − ${A} = <b>${p.n - A}</b>.` : ''}`);
          }
          const sub = (X, x1, x2, name) => {
            if (x1 + x2 === X && x1 > 0 && x2 > 0) return true;
            if ((x1 === 0 || x2 === 0) && x1 + x2 === X) { L.push(`Debajo del ${X}: poner ${X} y 0 no vale, rómpelo en dos partes de verdad.`); return false; }
            if (x1 + x2 === p.n && X !== p.n) L.push(`¡Ojo! ${x1} + ${x2} = ${p.n}: has vuelto a romper el número del centro. Debajo del <b>${X}</b> van dos números que sumen <b>${X}</b>, por ejemplo ${exampleSplit(X).join(' + ')}.`);
            else L.push(`Debajo del ${X}: ${x1} + ${x2} = ${x1 + x2}, pero tiene que dar <b>${X}</b>.`);
            return false;
          };
          const okA = sub(A, a1, a2), okB = sub(B, b1, b2);
          if (mark) {
            U.mark(inA, okTop); U.mark(inB, okTop);
            U.mark(leaves[0], okA); U.mark(leaves[1], okA); U.mark(leaves[2], okB); U.mark(leaves[3], okB);
          }
          const ok = okTop && okA && okB;
          if (ok) return { ok, msg: `${p.n} = ${A} + ${B} · ${A} = ${a1} + ${a2} · ${B} = ${b1} + ${b2}` };
          return { ok, msg: P([...L, sol]), solution: P([sol]) };
        },
      };
    },
  };

  /* ---------- 11. Pirámides ---------- */
  const A11 = {
    id: 11, title: 'Pirámides', short: 'Pirámides', icon: '🔺', exam: 'C',
    examNote: '¡Lo hizo bien! Aquí solo repasamos.',
    how: '<p>Cada ladrillo es la <b>suma de los dos de abajo</b>. Empieza por la fila de abajo y sube.</p>',
    gen() {
      const base = Array.from({ length: 4 }, () => rnd(1, 15));
      const r2 = [base[0] + base[1], base[1] + base[2], base[2] + base[3]];
      const r3 = [r2[0] + r2[1], r2[1] + r2[2]];
      return { rows: [base, r2, r3, [r3[0] + r3[1]]] };
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, 'Completa la pirámide: cada ladrillo es la suma de los dos de abajo.'));
      const ins = [];
      const pyr = h('div', { class: 'pyr' });
      for (let r = 3; r >= 0; r--) {
        const row = h('div', { class: 'prow' });
        p.rows[r].forEach((v, i) => {
          if (r === 0) row.append(h('div', { class: 'brick given' }, v));
          else { const inp = N({ label: 'ladrillo' }); ins.push({ inp, r, i, v }); row.append(h('div', { class: 'brick' }, inp)); }
        });
        pyr.append(row);
      }
      box.append(pyr);
      return {
        check(mark) {
          const vals = ins.map((x) => U.val(x.inp));
          if (vals.every((v) => v == null)) return empty('Rellena los ladrillos.');
          let ok = true, first = null;
          const order = ins.slice().sort((a, b) => a.r - b.r || a.i - b.i);
          order.forEach((x) => { const g = U.val(x.inp) === x.v; if (!g) { ok = false; if (!first) first = x; } if (mark) U.mark(x.inp, g); });
          if (ok) return { ok, msg: `Arriba del todo: <b>${p.rows[3][0]}</b>.` };
          const a = p.rows[first.r - 1][first.i], b = p.rows[first.r - 1][first.i + 1];
          return { ok, msg: P([`Mira este ladrillo: los dos de abajo son ${a} y ${b}, así que ${a} + ${b} = <b>${first.v}</b>.`, 'Cada ladrillo es la suma de los dos que tiene debajo.']), solution: P(['Pirámide: ' + p.rows.slice(1).map((r) => r.join(', ')).join(' / ')]) };
        },
      };
    },
  };

  /* ---------- 12. De… A… (escalera ascendente) ---------- */
  function jumpExplain(from, to) {
    const need = to - from;
    if (need <= 0) return `Para ir de ${from} a ${to} tienes que sumar un número mayor que 0.`;
    if (need >= 100) {
      const hh = Math.floor(need / 100) * 100, rest = need - hh;
      return `De ${from} a ${to}: de ${from} a ${from + hh} hay ${hh}${rest ? `, y de ${from + hh} a ${to} hay ${rest}` : ''}. En total <b>${need}</b>.`;
    }
    const nx = Math.ceil(from / 10) * 10;
    if (nx !== from && nx < to) return `De ${from} a ${to}: de ${from} a ${nx} hay ${nx - from}, y de ${nx} a ${to} hay ${to - nx}. En total <b>${need}</b>.`;
    return `De ${from} a ${to} hay <b>${need}</b>.`;
  }
  const A12 = {
    id: 12, title: 'De… a… (escalera)', short: 'De… A… (escalera)', icon: '🧗', exam: 'NC',
    examNote: 'Se equivoca en 10 al llegar a la centena: de 175 a 200 puso 35 (son <b>25</b>), de 136 a 200 puso 74 (son <b>64</b>). Y de 500 a 630 puso 30 (son <b>130</b>). Por eso el total salía mal.',
    how: `<p>Para ir de un número a otro, sube por escalones:</p>
      <ol><li>Llega a la <b>centena siguiente</b> (número redondo). De 175 a 200: de 175 a 180 hay 5, de 180 a 200 hay 20 → <b>25</b>. (75 y 25 son amigos del 100).</li>
      <li>Llega al número final. De 200 a 220 → <b>20</b>.</li>
      <li><b>Suma los saltos</b>: 25 + 20 = <b>45</b>.</li></ol>
      <p>Comprueba: 175 + 45 = 220 ✓</p>`,
    gen() {
      for (;;) {
        const X = rnd(1, 8) * 100 + pick([rnd(1, 9) * 10, rnd(11, 98), rnd(1, 9) * 10 + 5]);
        if (X % 100 === 0) continue;
        const next = Math.ceil(X / 100) * 100;
        const Y = next + pick([rnd(1, 9) * 10, rnd(1, 9) * 10, 100 + rnd(1, 9) * 10]);
        if (Y <= 990 && Y - X >= 30) return { X, Y, res: Y - X };
      }
    },
    render(p, box) {
      box.append(h('p', { class: 'prompt' }, `Ve de ${p.X} a ${p.Y} por escalones y suma los saltos.`), h('div', { class: 'stair-title' }, `De ${p.X} a ${p.Y}`));
      const grid = h('div', { class: 'grid2' }, h('div', { class: 'gh' }, 'Sumo'), h('div', { class: 'gh' }, 'Llego a'));
      const rows = [];
      const addRow = () => { const r = [N({ label: 'sumo' }), N({ label: 'llego a' })]; rows.push(r); grid.append(...r.map((i) => h('div', { class: 'gc' }, i))); if (rows.length >= 4) addBtn.disabled = true; };
      const addBtn = h('button', { type: 'button', class: 'btn small ghost', onclick: () => { addRow(); rows[rows.length - 1][0].focus(); } }, '+ Añadir escalón');
      addRow(); addRow();
      const tot = N({ label: 'total', cls: 'wide' });
      box.append(h('div', { class: 'grid-wrap narrow' }, grid), h('div', { class: 'row-center' }, addBtn), h('div', { class: 'row-center result-line' }, h('span', null, 'Total sumado:'), tot));
      return {
        check(mark) {
          const vals = rows.map((r) => r.map(U.val));
          const used = vals.map((r, i) => [r, i]).filter(([r]) => r.some((v) => v != null));
          const tv = U.val(tot);
          if (!used.length && tv == null) return empty('Rellena los escalones.');
          if (mark) U.clearMarks(box);
          const sol = `De ${p.X} a ${Math.ceil(p.X / 100) * 100} hay <b>${Math.ceil(p.X / 100) * 100 - p.X}</b>; de ${Math.ceil(p.X / 100) * 100} a ${p.Y} hay <b>${p.Y - Math.ceil(p.X / 100) * 100}</b>. Total: ${Math.ceil(p.X / 100) * 100 - p.X} + ${p.Y - Math.ceil(p.X / 100) * 100} = <b>${p.res}</b>.`;
          let cur = p.X, jumps = [];
          for (const [[j, r], i] of used) {
            if (j == null || r == null || isNaN(j) || isNaN(r)) { if (mark) rows[i].forEach((x) => U.mark(x, false)); return { ok: false, msg: P([`Completa el escalón ${i + 1}: cuánto sumas y a qué número llegas.`]), solution: P([sol]) }; }
            if (cur + j !== r) {
              if (mark) rows[i].forEach((x) => U.mark(x, false));
              const L = [`Escalón ${i + 1}: desde ${cur}, si sumas ${j} llegas a <b>${cur + j}</b>, no a ${r}.`];
              if ((cur + j) % 100 === 0 && r !== cur + j) L.push(`¡El salto de ${j} está bien! Con él llegas a ${cur + j}, la centena siguiente. Escribe <b>${cur + j}</b> en «Llego a».`);
              else if (r > cur) L.push(jumpExplain(cur, r));
              if (r % 100 === 0 && r > cur && r - cur < 100) L.push(`Truco: ${cur % 100} y ${r - cur} son amigos del 100.`);
              return { ok: false, msg: P(L), solution: P([sol]) };
            }
            if (mark) rows[i].forEach((x) => U.mark(x, true));
            jumps.push(j); cur = r;
          }
          if (cur < p.Y) return { ok: false, msg: P([`Todavía no has llegado a ${p.Y}: estás en ${cur}. Añade otro escalón.`, jumpExplain(cur, p.Y)]), solution: P([sol]) };
          if (cur > p.Y) return { ok: false, msg: P([`Te has pasado: has llegado a ${cur} y había que llegar a <b>${p.Y}</b>.`]), solution: P([sol]) };
          const sum = jumps.reduce((s, x) => s + x, 0);
          if (tv !== sum) {
            if (mark) U.mark(tot, false);
            return { ok: false, msg: P([`Los escalones están bien. Ahora suma los saltos: ${jumps.join(' + ')} = <b>${sum}</b>.`, `Comprueba: ${p.X} + ${sum} = ${p.Y} ✓`]), solution: P([sol]) };
          }
          if (mark) U.mark(tot, true);
          return { ok: true, msg: `${jumps.join(' + ')} = ${sum}. Comprueba: ${p.X} + ${sum} = ${p.Y} ✓` };
        },
      };
    },
  };

  /* ---------- 13. Problemas ---------- */
  const PROBS = [
    { op: '+', t: (a, b) => `En una estantería había una caja con ${a} latas de tomate. Metí ${b} latas más. ¿Cuántas latas de tomate hay ahora en la caja?`, d: ['En la caja había', 'latas', 'Metí', 'latas más'], s: ['En total en la caja hay', 'latas de tomate'], why: '«Metí más» → ahora hay más latas → <b>SUMA</b>.' },
    { op: '+', t: (a, b) => `Lucía tenía ${a} pegatinas y su abuela le regaló ${b}. ¿Cuántas pegatinas tiene ahora?`, d: ['Lucía tenía', 'pegatinas', 'Le regaló', 'pegatinas'], s: ['Ahora tiene', 'pegatinas'], why: 'A Lucía le dan más pegatinas → tiene más → <b>SUMA</b>.' },
    { op: '+', t: (a, b) => `En un autobús van ${a} personas. En la parada suben ${b} más. ¿Cuántas personas van ahora en el autobús?`, d: ['Iban', 'personas', 'Suben', 'personas'], s: ['Ahora van', 'personas'], why: '«Suben» → hay más personas → <b>SUMA</b>.' },
    { op: '+', t: (a, b) => `En la biblioteca hay ${a} libros de cuentos y ${b} libros de animales. ¿Cuántos libros hay en total?`, d: ['Libros de cuentos:', '', 'Libros de animales:', ''], s: ['En total hay', 'libros'], why: '«En total» → juntamos los dos grupos → <b>SUMA</b>.' },
    { op: '+', t: (a, b) => `Mario ahorró ${a} € en enero y ${b} € en febrero. ¿Cuánto dinero ha ahorrado entre los dos meses?`, d: ['En enero ahorró', '€', 'En febrero ahorró', '€'], s: ['Ha ahorrado', '€'], why: 'Juntamos lo de los dos meses → <b>SUMA</b>.' },
    { op: '-', t: (a, b) => `De los ${a} cromos de fútbol que tenía repetidos le regalé a mi hermano ${b}. ¿Con cuántos cromos me quedé?`, d: ['Al principio tenía', 'cromos', 'Regalé a mi hermano', 'cromos'], s: ['Me quedé con', 'cromos'], why: '«Regalé» → me quedan menos cromos → <b>RESTA</b>.' },
    { op: '-', t: (a, b) => `En el colegio había ${a} lápices y se han gastado ${b}. ¿Cuántos lápices quedan?`, d: ['Había', 'lápices', 'Se han gastado', 'lápices'], s: ['Quedan', 'lápices'], why: '«Se han gastado» y «quedan» → hay menos → <b>RESTA</b>.' },
    { op: '-', t: (a, b) => `Una granjera tenía ${a} huevos y se le rompieron ${b}. ¿Cuántos huevos le quedan sin romper?`, d: ['Tenía', 'huevos', 'Se rompieron', 'huevos'], s: ['Le quedan', 'huevos'], why: '«Se rompieron» → le quedan menos → <b>RESTA</b>.' },
    { op: '-', t: (a, b) => `Pablo tenía ${a} € y se gastó ${b} € en un juego. ¿Cuánto dinero le queda?`, d: ['Tenía', '€', 'Se gastó', '€'], s: ['Le quedan', '€'], why: '«Se gastó» → le queda menos dinero → <b>RESTA</b>.' },
    { op: '-', t: (a, b) => `En un árbol había ${a} pájaros y se fueron volando ${b}. ¿Cuántos pájaros quedan en el árbol?`, d: ['Había', 'pájaros', 'Se fueron', 'pájaros'], s: ['Quedan', 'pájaros'], why: '«Se fueron» → quedan menos → <b>RESTA</b>.' },
  ];
  const A13 = {
    id: 13, title: 'Problemas', short: 'Problemas', icon: '📖', exam: 'C',
    examNote: '¡Lo hizo bien! Aquí solo repasamos.',
    how: `<p>1. Lee el problema dos veces. <b>Rodea los datos</b> (los números) y <b>subraya la pregunta</b>.</p>
      <p>2. Decide la operación: si se junta, se añade o se mete más → <b>suma</b>. Si se regala, se gasta, se rompe o se va → <b>resta</b>.</p>
      <p>3. Haz la operación y escribe la solución con su palabra (latas, cromos, €…).</p>`,
    gen() {
      const T = pick(PROBS);
      let a, b;
      if (T.op === '+') { do { a = rnd(20, 400); b = rnd(10, 300); } while (a + b > 999); }
      else { a = rnd(40, 600); b = rnd(10, Math.min(a - 10, 400)); }
      return { T, a, b, res: T.op === '+' ? a + b : a - b };
    },
    render(p, box) {
      const { T } = p;
      const d1 = N({ label: 'dato 1' }), d2 = N({ label: 'dato 2' }), r = N({ label: 'solución', cls: 'wide' });
      let op = null;
      const bPlus = h('button', { type: 'button', class: 'op-btn', 'aria-pressed': 'false', onclick: () => setOp('+') }, '+ Sumar');
      const bMinus = h('button', { type: 'button', class: 'op-btn', 'aria-pressed': 'false', onclick: () => setOp('-') }, '− Restar');
      function setOp(o) { op = o; bPlus.setAttribute('aria-pressed', o === '+'); bMinus.setAttribute('aria-pressed', o === '-'); bPlus.classList.remove('is-ok', 'is-bad'); bMinus.classList.remove('is-ok', 'is-bad'); }
      box.append(
        h('p', { class: 'prompt problem' }, T.t(p.a, p.b)),
        h('div', { class: 'pstep' }, h('h4', null, 'Datos'), h('div', { class: 'fill' }, T.d[0], ' ', d1, ' ', T.d[1]), h('div', { class: 'fill' }, T.d[2], ' ', d2, ' ', T.d[3])),
        h('div', { class: 'pstep' }, h('h4', null, 'Operación'), h('div', { class: 'ops' }, bPlus, bMinus)),
        h('div', { class: 'pstep' }, h('h4', null, 'Solución'), h('div', { class: 'fill' }, T.s[0], ' ', r, ' ', T.s[1])));
      return {
        check(mark) {
          const v1 = U.val(d1), v2 = U.val(d2), vr = U.val(r);
          if (v1 == null && v2 == null && vr == null && !op) return empty('Escribe los datos, elige la operación y escribe la solución.');
          const sign = T.op === '+' ? '+' : '−';
          const steps = T.op === '+' ? U.sumSteps(p.a, p.b) : U.subSteps(p.a, p.b);
          const sol = `${p.a} ${sign} ${p.b} = <b>${p.res}</b>. ${T.s[0]} ${p.res} ${T.s[1]}.`;
          const L = [];
          const okD = v1 === p.a && v2 === p.b;
          if (!okD) L.push(`Los datos son los números del problema: <b>${p.a}</b> y <b>${p.b}</b>.`);
          const okO = op === T.op;
          if (!op) L.push('Elige si hay que sumar o restar.');
          else if (!okO) L.push(T.why);
          const okR = vr === p.res;
          if (!okR) L.push(`${okO || !op ? 'La cuenta' : 'Y la cuenta'}: ${p.a} ${sign} ${p.b} → ${steps.join(' → ')}. Resultado: <b>${p.res}</b>.`);
          if (mark) {
            U.mark(d1, v1 === p.a); U.mark(d2, v2 === p.b); U.mark(r, okR);
            if (op) U.mark(op === '+' ? bPlus : bMinus, okO);
          }
          const ok = okD && okO && okR;
          if (ok) return { ok, msg: `${T.why} ${p.a} ${sign} ${p.b} = ${p.res}.` };
          return { ok, msg: P([...L, sol]), solution: P([T.why, sol]) };
        },
      };
    },
  };

  window.ACTS = [A1, A2, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12, A13];
  window.ACTS_TEST = { checkWords, looseMap, loose };
})();
