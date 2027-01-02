'use strict';
// Prikaz svih načina odgovaranja. draft je ono što igrač slaže, value() ono što se šalje serveru.
const Pitanja = (() => {
  const e = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const dis = can => (can ? '' : 'disabled');
  const img = q => (q.img ? `<div class="pic">${q.img}</div>` : ''); // crtež pravi server, ne igrači
  const choice = {
    start: () => null, ready: () => false, value: d => d,
    html: (q, d, can, spy) => `${img(q)}<div class="opts">${q.options.map((o, i) => { const gone = spy && spy.hide.includes(i); return `<button class="opt ${d === i ? 'mine' : ''} ${gone ? 'gone' : ''}" data-opt="${i}" ${dis(can && !gone)}>${e(o)}</button>`; }).join('')}</div>`,
    after: (q, v) => `${img(q)}<div class="opts tight">${q.options.map((o, i) => `<div class="opt ${i === q.answer ? 'right' : i === v ? 'wrong' : ''}">${e(o)}</div>`).join('')}</div>`,
  };
  const V = {
    choice,
    clues: { ...choice, html: (q, d, can, spy) => `<ol class="clues">${Array.from({ length: q.total }, (_, i) => `<li class="${q.clues[i] ? '' : 'off'}">${q.clues[i] ? e(q.clues[i]) : 'Sljedeći trag stiže…'}</li>`).join('')}</ol>${choice.html(q, d, can, spy)}`, after: (q, v) => `<ol class="clues">${q.clues.map(x => `<li>${e(x)}</li>`).join('')}</ol>${choice.after(q, v)}` },
    tf: {
      start: (q, spy) => q.items.map((_, i) => (spy && spy.i === i ? spy.v : null)), ready: (q, d) => d.every(x => x !== null), value: d => d.map(x => x === true),
      html: (q, d, can, spy) => `<div class="rows">${q.items.map((t, i) => `<div class="rowq"><span>${e(t)}${spy && spy.i === i ? ' <em class="spy">dron javlja</em>' : ''}</span><span class="two">${[[true, 'Tačno'], [false, 'Netačno']].map(([v, n]) => `<button class="btn" data-set="${i}" data-val="${v ? 1 : 0}" aria-pressed="${d[i] === v}" ${dis(can)}>${n}</button>`).join('')}</span></div>`).join('')}</div>`,
      after: (q, v) => `<div class="rows">${q.items.map((t, i) => `<div class="rowq ${v ? (v[i] === q.answer[i] ? 'ok' : 'no') : ''}"><span>${e(t)}${q.why[i] ? `<small>${e(q.why[i])}</small>` : ''}</span><b>${q.answer[i] ? 'Tačno' : 'Netačno'}</b></div>`).join('')}</div>`,
    },
    number: {
      start: (q, spy) => Math.round(((spy || q).min + (spy || q).max) / 2), ready: () => true, value: d => d,
      html: (q, d, can, spy) => { const { min, max } = spy || q, r = max - min, steps = r > 1000 ? [-50, -5, 5, 50] : r > 60 ? [-10, -1, 1, 10] : [-1, 1]; return `<div class="num-pick"><span id="num">${d}</span> <small>${e(q.unit)}</small></div><input type="range" id="slide" min="${min}" max="${max}" value="${d}" aria-label="Tvoja procjena" ${dis(can)}><div class="row">${steps.map(s => `<button class="btn" data-step="${s}" ${dis(can)}>${s > 0 ? '+' : '−'}${Math.abs(s)}</button>`).join('')}</div>`; },
      look: q => `<p class="hint">Između ${q.min} i ${q.max} ${e(q.unit)}. Najbliži dobija najviše.</p>`,
      after: q => `<div class="num-pick">${q.answer} <small>${e(q.unit)}</small></div>`,
    },
    map: { start: () => null, ready: (q, d) => !!d, value: d => d, html: () => '<p class="hint">Dodirni kartu što bliže tom mjestu. Kartu možeš uvećati prstima ili točkićem.</p>', look: () => '<p class="hint">Igrači traže mjesto na karti.</p>', after: q => `<h2 class="place">${e(q.place)}</h2>` },
    order: {
      start: (q, spy) => (spy ? [spy.first] : []), ready: (q, d) => d.length === 4, value: d => [...d, ...[0, 1, 2, 3].filter(i => !d.includes(i))],
      html: (q, d, can) => `<p class="hint">Dodiruj odgovore redom, od prvog do posljednjeg.</p><div class="opts">${q.options.map((o, i) => `<button class="opt ${d.includes(i) ? 'mine' : ''}" data-ord="${i}" ${dis(can)}><span>${e(o)}</span><span class="num">${d.includes(i) ? d.indexOf(i) + 1 : ''}</span></button>`).join('')}</div>`,
      after: q => `<div class="orders">${q.answer.map((i, n) => `<div><span>${n + 1}. ${e(q.options[i])}</span><b>${e(q.notes[i])}</b></div>`).join('')}</div>`,
    },
    match: {
      start: (q, spy) => { const m = [null, null, null, null]; if (spy) m[spy.i] = spy.v; return { m, sel: m.indexOf(null) }; }, ready: (q, d) => d.m.every(x => x !== null),
      value: d => { const left = [0, 1, 2, 3].filter(i => !d.m.includes(i)); return d.m.map(x => (x === null ? left.shift() : x)); },
      html: (q, d, can) => `<p class="hint">Dodirni ono što pripada označenom redu.</p><div class="match">${q.left.map((l, i) => `<button class="${d.sel === i ? 'sel' : ''}" data-left="${i}" ${dis(can)}><b>${e(l)}</b><span>${d.m[i] === null ? '…' : e(q.right[d.m[i]])}</span></button>`).join('')}</div><div class="chips">${q.right.map((r, i) => `<button class="chip" data-right="${i}" aria-pressed="${d.m.includes(i)}" ${dis(can)}>${e(r)}</button>`).join('')}</div>`,
      after: (q, v) => `<div class="orders">${q.left.map((l, i) => `<div class="${v ? (v[i] === q.answer[i] ? 'ok' : 'no') : ''}"><span>${e(l)}</span><b>${e(q.right[q.answer[i]])}</b></div>`).join('')}</div>`,
    },
    multi: {
      start: (q, spy) => (spy ? [spy.one] : []), ready: (q, d) => d.length > 0, value: d => d,
      html: (q, d, can, spy) => `<p class="hint">${spy ? `Tačnih je ${spy.count}.` : 'Može ih biti više. Pogrešno označen odgovor oduzima.'}</p><div class="opts duo">${q.options.map((o, i) => `<button class="opt ${d.includes(i) ? 'mine' : ''}" data-many="${i}" aria-pressed="${d.includes(i)}" ${dis(can)}><span>${e(o)}</span><span class="num">${d.includes(i) ? '✓' : ''}</span></button>`).join('')}</div>`,
      after: (q, v) => `<div class="opts duo tight">${q.options.map((o, i) => `<div class="opt ${q.answer.includes(i) ? 'right' : v && v.includes(i) ? 'wrong' : ''}">${e(o)}</div>`).join('')}</div>`,
    },
    sort: {
      start: (q, spy) => { const d = Array(6).fill(null); if (spy) spy.known.forEach(([i, v]) => { d[i] = v; }); return d; }, ready: (q, d) => d.every(x => x !== null), value: d => d.map(x => x || 0),
      html: (q, d, can) => `<div class="rows">${q.items.map((t, i) => `<div class="rowq"><span>${e(t)}</span><span class="two">${q.bins.map((b, v) => `<button class="btn" data-set="${i}" data-val="${v}" aria-pressed="${d[i] === v}" ${dis(can)}>${e(b)}</button>`).join('')}</span></div>`).join('')}</div>`,
      after: (q, v) => `<div class="bins">${q.bins.map((b, n) => `<div><b>${e(b)}</b>${q.items.map((t, i) => (q.answer[i] === n ? `<span class="${v ? (v[i] === n ? 'ok' : 'no') : ''}">${e(t)}</span>` : '')).join('')}</div>`).join('')}</div>`,
    },
    type: {
      start: () => '', ready: (q, d) => !!d.trim(), value: d => d.trim(),
      html: (q, d, can, spy) => `${img(q)}${spy ? `<p class="spy">${e(spy.hint)}</p>` : ''}<input id="write" class="write" maxlength="40" ${q.numeric ? 'inputmode="numeric"' : ''} autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${q.numeric ? 'Upiši broj' : 'Upiši odgovor'}" aria-label="Tvoj odgovor" value="${e(d)}" ${dis(can)}><p class="hint">${q.numeric ? 'Mora biti tačan broj.' : 'Kvačice i velika slova nisu važni.'}</p>`,
      after: q => `<div class="num-pick word">${e(q.answer)}</div>`,
    },
    anagram: {
      start: (q, spy) => (spy ? [...spy.start] : []), ready: (q, d) => d.length === q.letters.length, value: d => d,
      html: (q, d, can) => `<div class="slots" aria-live="polite">${q.letters.map((_, i) => `<span>${d[i] === undefined ? '' : e(q.letters[d[i]])}</span>`).join('')}</div><div class="letters">${q.letters.map((l, i) => `<button data-letter="${i}" ${dis(can && !d.includes(i))}>${e(l)}</button>`).join('')}</div><button class="btn" data-back="1" ${dis(can && d.length)}>Vrati slovo</button>`,
      after: q => `<div class="num-pick word">${e(q.answer)}</div>`,
    },
  };
  /** Mijenja draft na dodir; vraća { draft, lock } ili null ako dodir nije za pitanje. */
  function tap(q, d, x) {
    if (x.opt) return { draft: Number(x.opt), lock: true };
    if (x.set) { const n = [...d]; n[x.set] = q.type === 'tf' ? x.val === '1' : Number(x.val); return { draft: n }; }
    if (x.ord) { const i = Number(x.ord), n = d.includes(i) ? d.filter(y => y !== i) : [...d, i]; if (n.length === 3 && !d.includes(i)) n.push([0, 1, 2, 3].find(y => !n.includes(y))); return { draft: n }; }
    if (x.many) { const i = Number(x.many); return { draft: d.includes(i) ? d.filter(y => y !== i) : [...d, i] }; }
    if (x.left) return { draft: { ...d, sel: Number(x.left) } };
    if (x.right) { const r = Number(x.right), m = d.m.map(y => (y === r ? null : y)), s = d.sel < 0 ? m.indexOf(null) : d.sel; if (s >= 0) m[s] = r; const free = m.flatMap((y, i) => (y === null ? [i] : [])); if (free.length === 1) m[free[0]] = [0, 1, 2, 3].find(y => !m.includes(y)); return { draft: { m, sel: m.indexOf(null) } }; }
    if (x.letter) return { draft: [...d, Number(x.letter)] };
    if (x.back) return { draft: d.slice(0, -1) };
    return null;
  }
  /** Može li se nedovršen odgovor poslati kad istekne vrijeme. */
  const partial = (q, d) => ({ tf: () => d.some(x => x !== null), sort: () => d.some(x => x !== null), match: () => d.m.some(x => x !== null), order: () => d.length > 1, multi: () => d.length, type: () => d.trim(), number: () => true, map: () => d, anagram: () => d.length === q.letters.length })[q.type]?.();
  return { V, tap, partial };
})();
