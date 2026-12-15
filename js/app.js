/* Navegación, práctica, examen final y progreso */
(function () {
  const { h } = U;
  const ACTS = window.ACTS;
  const SESSION = 5;
  const app = document.getElementById('app');

  let data = U.store.load();
  data.acts = data.acts || {};
  data.exams = data.exams || [];
  data.stars = data.stars || 0;
  data.name = data.name || 'Sofía';
  const save = () => U.store.save(data);

  const LEVEL = { NC: { txt: 'No conseguido', cls: 'nc' }, PC: { txt: 'Poco conseguido', cls: 'pc' }, C: { txt: 'Conseguido', cls: 'c' } };
  const PRAISE = ['¡Muy bien!', '¡Genial!', '¡Fenomenal!', '¡Perfecto!', '¡Eres una crack!', '¡Así se hace!', '¡Bravo!'];
  const OOPS = ['¡Casi! Mira esto:', 'Vamos a revisarlo:', 'Ups, fíjate bien:', 'No pasa nada, mira:'];

  const starsHTML = (n, max = 3) => `<span class="stars" aria-label="${n} de ${max} estrellas">${'★'.repeat(n)}<span class="off">${'★'.repeat(max - n)}</span></span>`;
  const fmtGrade = (g) => g.toFixed(1).replace('.', ',').replace(',0', '');

  function speakBtn(getText, label = 'Escuchar') {
    if (!U.canSpeak) return null;
    return h('button', { type: 'button', class: 'speak', 'aria-label': label, title: label, onclick: () => U.speak(getText()) }, '🔊');
  }
  function btn(text, onclick, cls = '') {
    return h('button', { type: 'button', class: 'btn ' + cls, onclick }, text);
  }
  function topbar(back) {
    return h('header', { class: 'topbar' },
      back ? h('a', { href: '#/', class: 'back' }, '← Inicio') : h('a', { href: '#/', class: 'brand' }, h('span', { class: 'logo' }, '123'), h('span', null, 'Mates ABN · 2º')),
      h('div', { class: 'star-count', title: 'Estrellas ganadas' }, '★ ', h('b', null, data.stars)));
  }

  /* ---------- INICIO ---------- */
  function renderHome() {
    app.innerHTML = '';
    const best = data.exams.length ? Math.max(...data.exams.map((e) => e.grade)) : null;
    const nameEl = h('button', { type: 'button', class: 'name-btn', title: 'Cambiar nombre', onclick: editName }, data.name);
    function editName() {
      const inp = h('input', { type: 'text', class: 'name-input', value: data.name, maxlength: 20, 'aria-label': 'nombre' });
      const done = () => { data.name = inp.value.trim() || 'Sofía'; save(); renderHome(); };
      inp.addEventListener('blur', done);
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') inp.blur(); });
      nameEl.replaceWith(inp);
      inp.focus(); inp.select();
    }
    const hero = h('section', { class: 'hero' },
      h('div', { class: 'hero-text' },
        h('h1', null, '¡Hola, ', nameEl, '!'),
        h('p', null, 'Vamos a preparar el examen de matemáticas. Cada actividad tiene ejercicios nuevos y te explica los fallos.'),
        h('div', { class: 'hero-actions' },
          h('a', { href: '#/examen', class: 'btn primary big' }, '📝 Hacer el examen final'),
          best != null ? h('span', { class: 'best' }, 'Mejor nota: ', h('b', null, fmtGrade(best))) : null)),
      h('div', { class: 'hero-art', 'aria-hidden': 'true', html: U.palillos(1, 2, 3) }));
    app.append(topbar(false), hero);

    const groups = [
      ['NC', 'Para reforzar', 'En el examen salieron como «No conseguido». ¡Empieza por aquí!'],
      ['PC', 'Casi lo tienes', 'Salieron «Poco conseguido»: un poco más de práctica.'],
      ['C', 'Ya lo sabes', 'Salieron bien. Repásalas para no olvidarlas.'],
    ];
    for (const [lv, title, sub] of groups) {
      const list = ACTS.filter((a) => a.exam === lv);
      const sec = h('section', { class: 'group ' + LEVEL[lv].cls },
        h('div', { class: 'group-head' }, h('h2', null, title), h('p', null, sub)),
        h('div', { class: 'cards' }, list.map(card)));
      app.append(sec);
    }
    app.append(h('footer', { class: 'foot' },
      h('p', null, 'El progreso se guarda en este dispositivo.'),
      resetBtn()));
  }
  function card(A) {
    const st = data.acts[A.id] || {};
    return h('a', { href: `#/act/${A.id}`, class: 'card act-card ' + LEVEL[A.exam].cls },
      h('div', { class: 'ac-top' }, h('span', { class: 'ac-num' }, A.id), h('span', { class: 'ac-ico', 'aria-hidden': 'true' }, A.icon)),
      h('h3', null, A.short),
      h('div', { class: 'ac-foot' },
        h('span', { class: 'badge ' + LEVEL[A.exam].cls }, A.exam),
        h('span', { html: starsHTML(st.best || 0) })));
  }
  function resetBtn() {
    let armed = false;
    const b = h('button', { type: 'button', class: 'btn small ghost' }, 'Borrar progreso');
    b.addEventListener('click', () => {
      if (!armed) { armed = true; b.textContent = '¿Seguro? Pulsa otra vez'; setTimeout(() => { armed = false; b.textContent = 'Borrar progreso'; }, 4000); return; }
      data = { acts: {}, exams: [], stars: 0, name: data.name }; save(); renderHome();
    });
    return b;
  }

  /* ---------- PRÁCTICA ---------- */
  function renderAct(id) {
    const A = ACTS.find((a) => a.id === id);
    if (!A) return renderHome();
    app.innerHTML = '';
    let i = 0, firstOk = 0;
    const results = [];
    const how = h('details', { class: 'how' },
      h('summary', null, '💡 ¿Cómo se hace?'),
      h('div', { class: 'how-body' },
        h('div', { html: A.how }),
        h('div', { class: 'exam-note ' + LEVEL[A.exam].cls }, h('b', null, `En el examen: ${LEVEL[A.exam].txt}. `), h('span', { html: A.examNote })),
        speakBtn(() => how.querySelector('.how-body').innerText, 'Escuchar explicación')));
    if (A.exam === 'NC') how.open = true;
    const dots = h('div', { class: 'dots', 'aria-hidden': 'true' });
    const card = h('section', { class: 'card ex' });
    const fb = h('div', { class: 'feedback', 'aria-live': 'polite' });
    const actions = h('div', { class: 'actions' });
    app.append(topbar(true),
      h('div', { class: 'act-head' }, h('span', { class: 'ac-ico big', 'aria-hidden': 'true' }, A.icon), h('div', null, h('p', { class: 'kicker' }, `Actividad ${A.id}`), h('h1', null, A.title))),
      how, dots, card, fb, actions);

    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); const p = actions.querySelector('.primary'); if (p) p.click(); }
    });

    function setActions(list) { actions.innerHTML = ''; actions.append(...list); }
    function showFb(kind, html) {
      fb.className = 'feedback show ' + kind;
      fb.innerHTML = '';
      const body = h('div', { class: 'fb-body', html });
      fb.append(body, speakBtn(() => body.innerText, 'Escuchar'));
      if (kind !== 'ok') fb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    function updDots() {
      dots.innerHTML = '';
      for (let k = 0; k < SESSION; k++) dots.append(h('span', { class: 'dot' + (k === i ? ' now' : '') + (results[k] === true ? ' ok' : results[k] === false ? ' bad' : '') }));
    }
    function next() {
      U.stopSpeak();
      if (i >= SESSION) return finish();
      const p = A.gen();
      card.innerHTML = '';
      fb.className = 'feedback'; fb.innerHTML = '';
      const body = h('div', { class: 'ex-body' });
      card.append(h('div', { class: 'ex-top' }, h('span', { class: 'ex-count' }, `Ejercicio ${i + 1} de ${SESSION}`), speakBtn(() => body.querySelector('.prompt').innerText + ' ' + (body.querySelector('.bignum,.stair-title')?.innerText || ''), 'Leer enunciado')), body);
      const ctl = A.render(p, body);
      let tries = 0;
      updDots();
      const goNext = () => { i++; next(); window.scrollTo({ top: 0, behavior: 'smooth' }); };
      const check = () => {
        const r = ctl.check(true);
        if (r.empty) { showFb('warn', `<strong>${r.msg}</strong>`); return; }
        tries++;
        if (r.ok) {
          if (tries === 1) { firstOk++; results[i] = true; } else if (results[i] == null) results[i] = false;
          U.confetti();
          showFb('ok', `<strong>${U.pick(PRAISE)}</strong><div>${r.msg || ''}</div>`);
          card.classList.add('done');
          setActions([btn(i + 1 < SESSION ? 'Siguiente →' : 'Ver resultado', goNext, 'primary')]);
        } else {
          results[i] = false;
          showFb('bad', `<strong>${U.pick(OOPS)}</strong>${r.msg}`);
          setActions([
            btn('Ver solución', () => { showFb('info', `<strong>Solución</strong>${r.solution || r.msg}`); setActions([btn(i + 1 < SESSION ? 'Siguiente →' : 'Ver resultado', goNext, 'primary')]); }, 'ghost'),
            btn('Comprobar otra vez', check, 'primary'),
          ]);
        }
        updDots();
      };
      card.classList.remove('done');
      setActions([btn('Comprobar', check, 'primary')]);
      const first = body.querySelector('input:not([readonly])');
      if (first && window.matchMedia('(pointer:fine)').matches) first.focus({ preventScroll: true });
    }
    function finish() {
      const stars = firstOk === 5 ? 3 : firstOk === 4 ? 2 : firstOk === 3 ? 1 : 0;
      const st = (data.acts[A.id] = data.acts[A.id] || { best: 0, sessions: 0 });
      st.best = Math.max(st.best || 0, stars);
      st.sessions = (st.sessions || 0) + 1;
      data.stars += stars;
      save();
      if (stars >= 2) U.confetti();
      const msg = stars === 3 ? '¡Perfecto! Todo bien a la primera.' : stars === 2 ? '¡Muy bien! Casi perfecto.' : stars === 1 ? 'Vas por buen camino. ¡Repite para conseguir más estrellas!' : 'Hay que practicar un poco más. ¡Tú puedes!';
      const idx = ACTS.indexOf(A);
      const nextA = ACTS[(idx + 1) % ACTS.length];
      app.innerHTML = '';
      app.append(topbar(true), h('section', { class: 'card summary' },
        h('p', { class: 'kicker' }, A.title),
        h('div', { class: 'big-stars', html: starsHTML(stars) }),
        h('h2', null, `${firstOk} de ${SESSION} a la primera`),
        h('p', null, msg),
        h('div', { class: 'actions' },
          btn('🔁 Repetir', () => renderAct(A.id), 'primary'),
          h('a', { class: 'btn ghost', href: `#/act/${nextA.id}` }, `Siguiente: ${nextA.short} →`),
          h('a', { class: 'btn ghost', href: '#/' }, 'Inicio'))));
      window.scrollTo(0, 0);
    }
    next();
  }

  /* ---------- EXAMEN FINAL ---------- */
  function renderExam() {
    app.innerHTML = '';
    app.append(topbar(true), h('section', { class: 'card summary' },
      h('div', { class: 'exam-ico', 'aria-hidden': 'true' }, '📝'),
      h('h1', null, 'Examen final'),
      h('p', null, `Son ${ACTS.length} preguntas, una de cada actividad, como en el examen de clase.`),
      h('p', null, 'No verás si están bien hasta el final. Tómate tu tiempo y repasa antes de terminar.'),
      h('div', { class: 'actions' }, btn('¡Empezar!', startExam, 'primary big'))));
  }
  function startExam() {
    U.stopSpeak();
    const items = ACTS.map((A) => {
      const p = A.gen();
      const body = h('div', { class: 'ex-body' });
      const ctl = A.render(p, body);
      return { A, body, ctl };
    });
    let k = 0;
    app.innerHTML = '';
    const prog = h('div', { class: 'progress' }, h('span'));
    const head = h('div', { class: 'act-head' });
    const card = h('section', { class: 'card ex' });
    const note = h('div', { class: 'feedback' });
    const actions = h('div', { class: 'actions' });
    app.append(topbar(true), prog, head, card, note, actions);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); actions.querySelector('.primary')?.click(); }
    });
    function show() {
      U.stopSpeak();
      const it = items[k];
      prog.firstChild.style.width = ((k + 1) / items.length) * 100 + '%';
      head.innerHTML = '';
      head.append(h('span', { class: 'ac-ico big', 'aria-hidden': 'true' }, it.A.icon), h('div', null, h('p', { class: 'kicker' }, `Pregunta ${k + 1} de ${items.length}`), h('h1', null, it.A.title)));
      card.innerHTML = '';
      card.append(h('div', { class: 'ex-top' }, h('span', { class: 'ex-count' }, `${k + 1}/${items.length}`), speakBtn(() => it.body.querySelector('.prompt').innerText, 'Leer enunciado')), it.body);
      note.className = 'feedback'; note.innerHTML = '';
      const list = [];
      if (k > 0) list.push(btn('← Anterior', () => { k--; show(); }, 'ghost'));
      if (k < items.length - 1) list.push(btn('Siguiente →', () => { k++; show(); window.scrollTo(0, 0); }, 'primary'));
      else list.push(btn('Terminar y corregir', tryFinish, 'primary'));
      actions.innerHTML = ''; actions.append(...list);
    }
    function tryFinish() {
      const blank = items.map((it, i) => [it.ctl.check(false), i]).filter(([r]) => r.empty).map(([, i]) => i + 1);
      if (blank.length) {
        note.className = 'feedback show warn';
        note.innerHTML = '';
        note.append(h('div', { class: 'fb-body' },
          h('p', null, h('strong', null, `Te faltan preguntas por contestar: ${blank.join(', ')}.`)),
          h('div', { class: 'actions inline' },
            btn(`Ir a la ${blank[0]}`, () => { k = blank[0] - 1; show(); }, 'ghost'),
            btn('Terminar igualmente', finishExam, 'primary'))));
        return;
      }
      finishExam();
    }
    function finishExam() {
      U.stopSpeak();
      const res = items.map((it) => ({ ...it, r: it.ctl.check(true) }));
      const good = res.filter((x) => x.r.ok).length;
      const grade = Math.round((good / items.length) * 100) / 10;
      data.exams.push({ date: new Date().toISOString(), grade, good, total: items.length, fails: res.filter((x) => !x.r.ok).map((x) => x.A.id) });
      const stars = grade >= 9 ? 3 : grade >= 7 ? 2 : grade >= 5 ? 1 : 0;
      data.stars += stars;
      save();
      if (grade >= 5) U.confetti();
      const title = grade >= 9 ? '¡Sobresaliente!' : grade >= 7 ? '¡Notable!' : grade >= 6 ? '¡Bien!' : grade >= 5 ? '¡Aprobado!' : '¡Sigue practicando!';
      app.innerHTML = '';
      const list = h('div', { class: 'review' });
      res.forEach((x) => {
        const det = h('details', { class: 'rv ' + (x.r.ok ? 'ok' : 'bad') },
          h('summary', null, h('span', { class: 'rv-mark' }, x.r.ok ? '✓' : '✗'), h('span', null, `${x.A.id}. ${x.A.short}`)),
          h('div', { class: 'rv-body' },
            h('div', { class: 'card ex inert' }, x.body),
            h('div', { class: 'feedback show ' + (x.r.ok ? 'ok' : 'bad') }, h('div', { class: 'fb-body', html: x.r.empty ? '<p><strong>Sin contestar.</strong></p>' + (x.r.solution || '') : x.r.msg })),
            !x.r.ok ? h('a', { href: `#/act/${x.A.id}`, class: 'btn small primary' }, 'Practicar esta actividad') : null));
        x.body.querySelectorAll('input,button').forEach((e) => { e.disabled = true; });
        list.append(det);
      });
      const hist = data.exams.slice(-5).map((e) => fmtGrade(e.grade)).join(' · ');
      app.append(topbar(true),
        h('section', { class: 'card summary' },
          h('p', { class: 'kicker' }, 'Examen final'),
          h('div', { class: 'grade ' + (grade >= 5 ? 'pass' : 'fail') }, fmtGrade(grade), h('small', null, '/10')),
          h('h2', null, title),
          h('div', { class: 'big-stars', html: starsHTML(stars) }),
          h('p', null, `${good} de ${items.length} preguntas bien.`),
          data.exams.length > 1 ? h('p', { class: 'muted' }, `Últimas notas: ${hist}`) : null,
          h('div', { class: 'actions' }, btn('🔁 Otro examen', startExam, 'primary'), h('a', { href: '#/', class: 'btn ghost' }, 'Inicio'))),
        h('h2', { class: 'section-title' }, 'Revisa cada pregunta'),
        list);
      list.querySelectorAll('details.bad').forEach((d) => (d.open = true));
      window.scrollTo(0, 0);
    }
    show();
  }

  /* ---------- RUTAS ---------- */
  function route() {
    U.stopSpeak();
    const hs = location.hash.slice(1) || '/';
    window.scrollTo(0, 0);
    if (hs.startsWith('/act/')) renderAct(parseInt(hs.split('/')[2], 10));
    else if (hs === '/examen') renderExam();
    else renderHome();
  }
  window.addEventListener('hashchange', route);
  if (U.canSpeak) speechSynthesis.getVoices();
  route();
})();
