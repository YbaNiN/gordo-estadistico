// Interfaz del programa. Usa createEngine (engine.js) y DATA (generado desde /data).
{
const E = createEngine(DATA);
const $ = id => document.getElementById(id);
const pad = (x, n = 5) => String(x).padStart(n, '0');
const fi = x => String(Math.round(x)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const fd = (x, d = 1) => x.toFixed(d).replace('.', ',');
const pc = (x, d = 1) => fd(x * 100, d) + ' %';
const fp = p => p < 0.001 ? '< 0,001' : fd(p, 3);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const POSN = ['unidades', 'decenas', 'centenas', 'millares', 'decenas de millar'];
const AJ = E.ajuste, HALF = AJ ? AJ.half : 10;
const st = { v: 50, src: 'todo', avoid: false, expert: true };
let C = null;
let M = null, cur = 0, spinning = false, revealed = false;

function compute() { M = E.model(st.v, { src: st.src, avoid: st.avoid, expert: st.expert && st.v === 50, half: st.expert && st.v === 50 ? HALF : 0 }); C = null; }

// ---------- bolas ----------
$('balls').innerHTML = [0, 1, 2, 3, 4].map(i => `<div class="ball" id="b${i}"><div class="sph"><b>0</b></div><div class="meter" title="La raya blanca es el 10 % del azar"><i></i><u></u></div><span class="pct num">10,0 %</span><small>${POSN[4 - i]}</small></div>`).join('');
const balls = [0, 1, 2, 3, 4].map(i => $('b' + i));
function paintBall(i, ch) { balls[i].querySelector('b').textContent = ch; }
function paintMeters(x) {
  const s = pad(x);
  balls.forEach((b, i) => { const p = M.p[4 - i][+s[i]]; b.querySelector('.meter i').style.width = Math.min(100, p / 0.2 * 100) + '%'; b.querySelector('.pct').textContent = pc(p); });
}
function show(x) {
  cur = x; [...pad(x)].forEach((ch, i) => paintBall(i, ch)); paintMeters(x);
  $('odds').textContent = '1 entre ' + fi(1 / M.prob[x]);
  why(x);
}
function spinTo(x) {
  if (reduced || spinning) { show(x); return; }
  spinning = true; const s = pad(x), done = [false, false, false, false, false];
  balls.forEach(b => b.classList.add('spin'));
  const iv = setInterval(() => balls.forEach((b, i) => { if (!done[i]) paintBall(i, Math.floor(Math.random() * 10)); }), 70);
  s.split('').forEach((ch, i) => setTimeout(() => {
    done[i] = true; paintBall(i, ch); const b = balls[i]; b.classList.remove('spin');
    const sph = b.querySelector('.sph'); sph.classList.remove('land'); void sph.offsetWidth; sph.classList.add('land');
    if (i === 4) { clearInterval(iv); spinning = false; show(x); }
  }, 650 + i * 330));
}
function pickBest() { compute(); return st.v === 0 ? M.sample(Math.random) : M.best; }

// ---------- por qué ----------
function why(x) {
  const d0 = x % 10, t2 = x % 100, t3 = x % 1000, d4 = Math.floor(x / 10000), prob = M.prob[x];
  $('whyTitle').textContent = 'Por qué el ' + pad(x);
  let cards;
  if (st.v === 0) {
    $('whyLead').textContent = 'Con el estilo "Azar puro" el historial no cuenta: todos los números tienen 1 entre 100.000 y este ha salido de un bombo virtual sin trucos.';
    cards = [{ big: '1 / 100.000', h: 'Sorteo limpio', p: 'Así funciona el bombo de verdad: cada número tiene exactamente la misma probabilidad.' }];
  } else {
    $('whyLead').textContent = (st.expert && st.v === 50
      ? `Es el favorito del modelo experto, pero por un pelo: 1 entre ${fi(1 / prob)}, casi lo mismo que cualquier número. Con 4.000 números analizados, el experto da más de un 99 % de probabilidad a que el bombo sea justo y casi no se separa del azar. Estos son los datos que lo inclinan:`
      : `Según el modelo tiene 1 posibilidad entre ${fi(1 / prob)}, ${fd(prob * 1e5, 2)} veces la del azar. Es una ventaja pequeña, y en la pestaña "¿Funciona de verdad?" veréis que no se confirma al probarla.`) + (E.popular(x) ? ` Ojo: ${E.popular(x)}, de los que suelen agotarse pronto.` : '');
    const y3 = E.gordos.filter(d => d.x % 1000 === t3).map(d => d.y), y2 = E.gordos.filter(d => d.x % 100 === t2).map(d => d.y);
    const P4 = M.F.POS[4];
    cards = [
      { big: String(E.GPOS[0].n[d0]), h: `veces ha acabado el Gordo en ${d0}`, p: `El modelo le da a esa terminación un ${pc(M.p[0][d0])}, frente al 10 % que tocaría por azar.` },
      y3.length >= 2 ? { big: String(y3.length), h: `Gordos han acabado en ${pad(t3, 3)}`, p: 'En ' + y3.join(', ') + '. Muy pocas terminaciones de tres cifras han salido tanto.' }
        : y2.length >= 3 ? { big: String(y2.length), h: `Gordos han acabado en ${pad(t2, 2)}`, p: 'El último, en ' + y2[y2.length - 1] + '. Lo normal serían unos 2.' }
          : { big: pad(t3, 3), h: 'terminación de tres cifras', p: `El modelo le da ${pc(M.P3[t3], 3)}, frente al 0,100 % del azar.` },
      { big: String(P4.n[d4]), h: `premios entre el ${fi(d4 * 1e4)} y el ${fi(d4 * 1e4 + 9999)}`, p: `Contando Gordos y premios grandes con emisión oficial. Por azar se esperaban ${fd(P4.E[d4], 1)}, según cuántos números había en juego cada año.` }];
  }
  $('why').innerHTML = cards.map(c => `<div class="card"><div class="big num">${esc(c.big)}</div><h3>${esc(c.h)}</h3><p>${esc(c.p)}</p></div>`).join('');
  const T = [['Reintegro', M.term1[0], 1], ['Dos cifras', M.term2[0], 2], ['Tres cifras', M.term3[0], 3]];
  $('terms').innerHTML = T.map(([n, [i, p], k]) => `<div class="chip"><span>${n}</span><b class="num">${pad(i, k)}</b><span>${pc(p, k)} · azar ${pc(10 ** -k, k)}</span></div>`).join('');
}

// ---------- para cobrar algo ----------
function cobrarTab() {
  if (!C) C = E.cobrar(M);
  $('pAnyTxt').textContent = pc(E.P_ANY_UNIFORM);
  const mx = Math.max(...E.CATS.map(c => c[1]));
  $('cats').innerHTML = E.CATS.map(([n, p, e], i) => `<div class="cat"><span>${n}</span><b class="num">${p < 0.001 ? pc(p, 3) : pc(p, 1)}</b><em class="num">${i >= 4 ? 'desde ' : ''}${fi(e)} €</em><div class="tr"><i style="width:${Math.max(0.6, p / mx * 100)}%"></i></div></div>`).join('');
  const x = C.best;
  $('cbBalls').innerHTML = [...pad(x)].map(ch => `<span>${ch}</span>`).join('');
  $('cbTxt').textContent = `Según el modelo, ${pc(C.pAny(x), 2)} de cobrar algo, frente al ${pc(E.P_ANY_UNIFORM, 2)} de cualquier número. La diferencia es mínima: el historial apenas distingue unos números de otros.`;
  const L = [`Termina en ${x % 10}: el modelo le da ${pc(M.p[0][x % 10], 2)} de ser el reintegro (azar: 10 %).`, `Acaba en ${pad(x % 100, 2)}: ${pc(M.P2[x % 100], 2)} de coincidir con cada uno de los tres primeros premios (azar: 1 %).`, `Probabilidad de salir directamente del bombo, en la pedrea o un premio mayor: ${pc(C.pExtract(x), 2)} (azar: 1,81 %).`];
  $('cbWhy').innerHTML = L.map(t => `<li>${esc(t)}</li>`).join('');
}
$('cbShow').addEventListener('click', () => { if (!C) C = E.cobrar(M); scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' }); setTimeout(() => spinTo(C.best), reduced ? 0 : 350); });
function pedreaStatic() {
  const [a, b] = E.pedDigits, sc = v => (v - 0.08) / 0.04 * 100;
  if (a && b) $('pedDd').innerHTML = a.c.map((c, d) => { const x = c / a.n, y = b.c[d] / b.n, l = Math.min(x, y), r = Math.max(x, y); return `<div class="dd"><b class="num">${d}</b><div class="dtrack"><s style="left:${sc(l)}%;width:${sc(r) - sc(l)}%"></s><i class="a" style="left:${sc(x)}%"></i><i class="b" style="left:${sc(y)}%"></i></div><span class="num mut" style="text-align:right">${c} → ${b.c[d]}</span></div>`; }).join('');
  $('pedChi').innerHTML = E.pedPos.map((P, k) => `<div class="rr"><span>${POSN[k][0].toUpperCase() + POSN[k].slice(1)}</span><div class="track"><div class="bar" style="width:${P.p * 100}%;background:var(--ok)"></div><div class="exp" style="left:5%;background:var(--hot)"></div></div><span class="num" style="text-align:right">p = ${fp(P.p)}</span></div>`).join('') + '<p class="mut" style="font-size:13px;margin:4px 0 0">La raya roja marca p = 0,05: por debajo habría sospecha de sesgo.</p>';
}
function pedreaBacktest() {
  const R = E.backtestPedrea({ expert: true, half: HALF });
  $('pedBt').innerHTML = R.map(r => { const sd = Math.sqrt(r.n * r.pTop * (1 - r.pTop)), mx = r.exp * 1.5, lo = r.exp - 1.96 * sd, hi = r.exp + 1.96 * sd;
    return `<div class="rr"><span>Pedrea ${r.y}: ${fi(r.n)} números</span><div class="track"><div class="band95" style="left:${lo / mx * 100}%;width:${(hi - lo) / mx * 100}%"></div><div class="bar" style="width:${r.hits / mx * 100}%"></div><div class="exp" style="left:${r.exp / mx * 100}%"></div></div><span class="num" style="text-align:right">${r.hits} / ${fi(r.exp)}</span></div>`; }).join('') +
    `<p class="mut" style="font-size:14px;margin:6px 0 0">Barra: números extraídos que estaban entre los favoritos del modelo; raya: lo que daría elegir al azar; franja verde: lo normal por suerte. ${R.every(r => r.hits <= r.exp + 1.96 * Math.sqrt(r.n * 0.09)) ? 'Los dos años, el modelo acierta lo mismo que el azar.' : ''}</p>`;
}

// ---------- sacarle partido ----------
function partido() {
  const F = E.getFit('todo', HALF), w0 = Math.min(...F.POS.map(P => P.w0)), O = E.overlap, MO = E.money;
  const res = AJ ? AJ.resultados : [], ex = res.find(r => r.id === (AJ && AJ.elegido)) || res[0];
  const ed = E.edge(cur, { half: HALF });
  $('exTitle').textContent = `Lo que dice el experto: el bombo es justo (${pc(w0, 1)})`;
  $('exLead').textContent = `Ningún modelo gana al azar cuando se prueba con sorteos que no ha visto. El mejor es el que mejor sabe cuándo no fiarse de las rachas, y por eso el programa usa ese. Que el ${pad(cur)} tenga una ventaja real tiene una probabilidad del ${pc(ed.pBetter, 1)}. Lo que sí está en vuestra mano es cómo jugáis:`;
  $('exKpis').innerHTML = [
    [pc(w0, 1), 'de probabilidad de que el bombo sea justo, con 4.000 números'],
    O ? [`${O.k} / ${fd(O.exp, 1)}`, `números que salieron en ${O.years[0]} y en ${O.years[1]}, frente a los esperados: no hay bolas "pesadas"`] : null,
    ex ? [`${ex.lift >= 1 ? '+' : '−'}${fd(Math.abs(ex.lift - 1) * 100, 2)} %`, 'ventaja del mejor modelo en sorteos que no había visto'] : null,
    [`+${fi((MO.breakEven - 1) * 100)} %`, 'de ventaja haría falta para no perder dinero de media']].filter(Boolean).map(([b, t]) => `<div class="kpi"><b class="num">${b}</b><span>${t}</span></div>`).join('');
  const tips = [
    ['100 %', 'Repartid las terminaciones', 'Con 10 décimos que acaben en cifras distintas, el reintegro está asegurado. Con 10 del mismo número, solo se cobra un 14 % de las veces.'],
    [pc(MO.ret, 1), 'Comprad a 20 €', `Es lo que vuelve de media de cada décimo, ya descontado Hacienda. Con 2 € de recargo, en peñas o participaciones, baja al ${pc(MO.recargo(2), 1)}.`],
    [`${fi(MO.netP1)} €`, 'Contad con Hacienda', `Es lo que queda del Gordo: los premios pagan un 20 % de lo que pase de 40.000 € por décimo. Por eso el valor medio real de un décimo es ${fd(MO.net, 2)} €, no 14 €.`],
    ['0 €', 'El presupuesto "óptimo"', 'El criterio de Kelly dice cuánto apostar para hacer crecer el dinero, y con valor esperado negativo la respuesta es nada. Jugad lo que valga la ilusión, no más.'],
    [ex ? `−${fi((1 - (res.find(r => r.id === 'rachas') || ex).lift) * 100)} %` : '—', 'No persigáis rachas', 'Es lo que pierde el estilo "Rachas" en la validación: de tanto fiarse del pasado, descarta números que luego salen.'],
    ['1 / 10', 'Jugad en grupo', 'Si diez personas compran un décimo cada una, con terminaciones distintas, y lo comparten todo, el reintegro está asegurado y nadie se queda fuera si toca.']];
  $('tips').innerHTML = tips.map(([n, h, p]) => `<div class="tip"><b class="n num">${n}</b><h3>${h}</h3><p>${p}</p></div>`).join('');
  const srcs = [['gordos', 'Solo los 215 Gordos'], ['mayores', '+ 180 premios grandes'], ['todo', '+ 3.587 de la pedrea']];
  $('sure').innerHTML = srcs.map(([k, t]) => { const G = E.getFit(k), m = Math.min(...G.POS.map(P => P.w0)); return `<div class="sure"><span>${t}</span><div class="tr"><i style="width:${m * 100}%"></i></div><b class="num" style="text-align:right">${pc(m, 1)}</b></div>`; }).join('');
  if (res.length) {
    const rows = res.concat([{ id: 'azar', label: 'Azar puro', lift: 1, z: 0 }]).sort((a, b) => b.lift - a.lift);
    $('cvTxt').textContent = `Cada año de 2011 a 2025 se predijo solo con los anteriores: ${fi(res[0].n)} números en total. Ventaja real: cuánto más probable hizo el modelo, de media, lo que luego salió.`;
    $('cv').tBodies[0].innerHTML = rows.map(r => `<tr class="${r.id === AJ.elegido ? 'me' : ''}"><td data-l="Modelo">${esc(r.label)}${r.id === AJ.elegido ? ' · el que usa el programa' : ''}</td><td class="r num" data-l="Ventaja real">${r.lift >= 1 ? '+' : '−'}${fd(Math.abs(r.lift - 1) * 100, 2)} %</td><td class="r num" data-l="z">${fd(r.z, 1)}</td></tr>`).join('');
  }
}

// ---------- comprobar ----------
function check(x) {
  const R = M.rankOf(x), prob = M.prob[x], pop = E.popular(x);
  const g = E.gordos.filter(d => d.x === x).map(d => d.y), mj = E.mayores.filter(d => d.x === x).map(d => `${d.prize}.º premio en ${d.y}`);
  const t3 = E.gordos.filter(d => d.x % 1000 === x % 1000).map(d => d.y), t2 = E.gn2[x % 100], r1 = E.GPOS[0].n[x % 10];
  const facts = [];
  if (g.length) facts.push(`Fue el Gordo en ${g.join(' y ')}.`);
  if (mj.length) facts.push(`Salió como ${mj.join(', ')}.`);
  facts.push(t3.length ? `Su terminación ${pad(x % 1000, 3)} ha dado el Gordo ${t3.length} ${t3.length > 1 ? 'veces' : 'vez'} (${t3.join(', ')}).` : `Ningún Gordo ha acabado en ${pad(x % 1000, 3)}.`);
  facts.push(`Acabados en ${pad(x % 100, 2)}: ${t2} Gordos (lo normal, unos 2). Acabados en ${x % 10}: ${r1} (lo normal, 21,5).`);
  Object.keys(E.pedreaSet).forEach(y => { if (E.pedreaSet[y].has(x)) facts.push(`Salió en la pedrea de ${y} (100 € por décimo).`); });
  if (prob > 0) { if (!C) C = E.cobrar(M); facts.push(`Opciones de cobrar algo este año: ${pc(C.pAny(x), 2)} según el modelo (cualquier número: ${pc(E.P_ANY_UNIFORM, 2)}).`); }
  if (pop) facts.push(`Es un número muy pedido: ${pop}.`);
  if (st.avoid && prob === 0) facts.unshift('Con el filtro de números muy pedidos activado, el modelo lo descarta.');
  const H = E.history(x), won = H.reduce((s, h) => s + h.eur, 0), spent = H.length * 20, wins = H.filter(h => h.eur > 0);
  $('checkOut').innerHTML = `<div>
      <h3>Puesto <span class="num">${fi(R)}</span> de 100.000</h3>
      <div class="rankbar" aria-hidden="true"><i style="left:${R / 1000}%"></i></div>
      <div class="rl"><span>Favorito del modelo</span><span>Menos favorito</span></div>
      <p>${prob > 0 ? `El modelo le da 1 entre ${fi(1 / prob)}. En el bombo real, como todos: 1 entre 100.000.` : ''}</p>
      <ul style="padding-left:1.1em;margin:0;display:grid;gap:6px">${facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>
    </div><div>
      <h3>Si lo hubierais jugado cada año desde 2011</h3>
      <div class="kpis" style="margin-top:12px"><div class="kpi"><b class="num">${fi(spent)} €</b><span>jugados (un décimo al año)</span></div><div class="kpi"><b class="num">${fi(won)} €</b><span>ganados con los premios conocidos</span></div></div>
      <div class="yrs">${wins.length ? wins.map(h => `<div class="yr"><span class="num">${h.y}</span><span>${esc(h.prizes.map(p => p[0]).join(' + '))}</span><span class="e num">${fi(h.eur)} €</span></div>`).join('') : '<div class="yr zero"><span></span><span>Ningún premio en esos años</span><span></span></div>'}</div>
      <p class="mut" style="font-size:14px">La pedrea solo la tenemos de 2024 y 2025; los años anteriores no cuentan la pedrea, que da 100 € a un 1,8 % de los números. ${wins.length ? `Los otros ${H.length - wins.length} años, nada.` : ''}</p>
    </div>`;
}
$('fCheck').addEventListener('submit', e => {
  e.preventDefault(); const v = $('inNum').value.trim();
  if (!/^\d{1,5}$/.test(v)) { $('err').textContent = 'Escribid un número de 1 a 5 cifras (del 00000 al 99999).'; return; }
  $('err').textContent = ''; $('inNum').value = pad(+v); check(+v);
});

// ---------- varios décimos ----------
let K = 10;
function setK(k) { K = Math.max(1, Math.min(20, k)); $('kOut').textContent = K; }
$('kMinus').addEventListener('click', () => setK(K - 1));
$('kPlus').addEventListener('click', () => setK(K + 1));
function randomSet(k, seed) { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647, out = new Set(); while (out.size < k) out.add(Math.floor(r() * 100000)); return [...out]; }
function portfolio() {
  const pf = E.portfolio(K, M, st.v);
  $('minis').innerHTML = pf.map(x => `<span class="mini num">${pad(x)}</span>`).join('');
  $('cmp').innerHTML = '<p class="mut">Simulando el sorteo…</p>';
  setTimeout(() => {
    const S = 12000, a = E.evaluate(pf, S, 22), b = E.evaluate(Array(K).fill(pf[0]), S, 22), c = E.evaluate(randomSet(K, 4242 + K), S, 22);
    const row = (t, r, me) => `<div class="cmpr${me ? ' me' : ''}"><h3>${t}</h3><div class="bars">
      <div class="hb"><span>Cobrar algo</span><div class="tr"><i style="width:${r.pAny * 100}%"></i></div><b class="num">${pc(r.pAny, 0)}</b></div>
      <div class="hb b"><span>Recuperar lo jugado</span><div class="tr"><i style="width:${r.pBack * 100}%"></i></div><b class="num">${pc(r.pBack, 0)}</b></div></div></div>`;
    $('cmp').innerHTML = row(`Repartidos así`, a, true) + row(`Los ${K} del ${pad(pf[0])}`, b) + row(`${K} números al azar`, c);
    $('pfNote').textContent = `Jugáis ${fi(K * 20)} €. De media volverán unos ${fi(K * 14)} € en los tres casos: repartir no cambia la media, cambia el riesgo. ` + (K >= 10 ? 'Con 10 décimos de terminaciones distintas, el reintegro está asegurado. ' : '') + (a.pAny - c.pAny > 0.04 ? `Repartirlos a propósito gana a elegirlos al azar (${pc(a.pAny, 0)} frente a ${pc(c.pAny, 0)}) porque nunca se repite terminación. ` : 'Con pocos décimos, los números al azar casi nunca repiten terminación, así que dan casi lo mismo: lo que cuenta es no repetirla. ') + 'Con el mismo número, o se cobra con todos o con ninguno.';
  }, 30);
}
$('bPf').addEventListener('click', portfolio);

// ---------- ¿funciona? ----------
let btDone = false;
function runBacktest() {
  const bt = E.backtest({ from: 1900, src: 'todo', expert: true, half: HALF });
  const tick = () => { const f = bt.step(4); $('btProg').firstElementChild.style.width = f * 100 + '%'; if (f < 1) setTimeout(tick, 0); else { btDone = true; renderBacktest(bt.summary(), bt.items); setTimeout(pedreaBacktest, 30); } };
  tick();
}
function renderBacktest(S, items) {
  $('btProg').style.display = 'none';
  $('btTitle').textContent = S.p < 0.05 ? `Probado en ${S.n} sorteos reales: el modelo gana al azar` : `Probado en ${S.n} sorteos reales: el modelo no acierta más que el azar`;
  $('btLead').textContent = `Desde ${S.from}: ${S.nG} Gordos y ${S.n - S.nG} premios grandes. Para cada año, el modelo solo conocía los sorteos anteriores y tenía que puntuar lo que salió después.`;
  $('btKpis').innerHTML = [[`${S.hitsR} de ${S.n}`, `reintegros acertados; el azar acertaría unos ${fi(S.expR)}`], [`${fd(S.gm, 2)} ×`, 'puntuación media del número que salió (el azar puntúa 1 ×)'], [`${S.top10}`, `veces salió un número del 10 % favorito del modelo; azar: ${fi(S.n / 10)}`], [`p = ${fp(S.p)}`, 'probabilidad de algo así o mejor por pura suerte']].map(([b, s]) => `<div class="kpi"><b class="num">${b}</b><span>${s}</span></div>`).join('');
  const svg = $('btSvg');
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const m = { l: 44, r: 12, t: 12, b: 28 }, n = S.cum.length, band = S.cum.map((_, i) => 1.96 * S.sd * Math.sqrt(i + 1));
    const ymax = Math.max(...band, ...S.cum.map(Math.abs)) * 1.05;
    const X = i => m.l + (W - m.l - m.r) * i / (n - 1), Y = v => m.t + (H - m.t - m.b) * (1 - (v + ymax) / (2 * ymax));
    const up = band.map((b, i) => `${X(i)},${Y(b)}`).join(' '), dn = band.map((b, i) => `${X(i)},${Y(-b)}`).reverse().join(' ');
    const line = S.cum.map((v, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join('');
    const want = W < 520 ? [1900, 1950, 2011, 2025] : [1900, 1925, 1950, 1975, 2000, 2011, 2025], ticks = []; let i11 = -1;
    want.forEach(y => { const i = items.findIndex(it => it.y === y); if (i >= 0) ticks.push(`<text x="${X(i)}" y="${H - 8}" text-anchor="middle">${y}</text>`); if (y === 2011) i11 = i; });
    if (i11 > 0) ticks.push(`<line x1="${X(i11)}" x2="${X(i11)}" y1="${m.t}" y2="${H - m.b}" stroke="var(--line)"/><text x="${X(i11) + 6}" y="${m.t + 14}">desde 2011, 13 premios por año</text>`);
    svg.innerHTML = `<polygon points="${up} ${dn}" fill="color-mix(in srgb, var(--ok) 16%, transparent)"/>
      <line x1="${m.l}" x2="${W - m.r}" y1="${Y(0)}" y2="${Y(0)}" stroke="var(--ok)" stroke-dasharray="4 4"/>
      <path d="${line}" fill="none" stroke="var(--red)" stroke-width="2.5"/>
      <text x="${m.l - 6}" y="${Y(ymax * .8)}" text-anchor="end">gana</text><text x="${m.l - 6}" y="${Y(-ymax * .8)}" text-anchor="end">pierde</text>${ticks.join('')}`;
  };
  new ResizeObserver(draw).observe(svg); draw();
  const R = E.rep, row = (t, k, p0) => { const e = R.n * p0, sd = Math.sqrt(R.n * p0 * (1 - p0)), mx = Math.max(k, e + 2.5 * sd) * 1.1, lo = Math.max(0, e - 1.96 * sd), hi = e + 1.96 * sd;
    return `<div class="rr"><span>${t}</span><div class="track"><div class="band95" style="left:${lo / mx * 100}%;width:${(hi - lo) / mx * 100}%"></div><div class="bar" style="width:${k / mx * 100}%"></div><div class="exp" style="left:${e / mx * 100}%"></div></div><span class="num" style="text-align:right">${k} / ${fd(e, 1)}</span></div>`; };
  $('repTxt').textContent = `En los Gordos parecía que el 5 sale mucho, el 1 poco y que los números del 70.000 están de racha. Lo comprobamos en los ${R.n} premios grandes de ${R.years[0]} a ${R.years[1]} que no son el Gordo. Barra: lo que salió; raya: lo esperado; franja verde: lo normal por azar.`;
  $('rep').innerHTML = row('Acaban en 5', R.five.k, .1) + row('Acaban en 1', R.one.k, .1) + row('Entre 70.000 y 79.999', R.seventy.k, .1) + row('Acaban en 85', R.t85.k, .01);
  $('btNote').textContent = 'Conclusión para la familia: el bombo no tiene memoria. Las rachas existen en los datos del pasado, pero no anticipan el futuro: ni el modelo gana al azar cuando lo probamos ni las rachas se repiten en otros premios. Donde la estadística sí ayuda es en repartir los décimos.';
}

// ---------- para curiosos ----------
function binQ(n, p, q) { let c = 0, lgn = 0; const lg = k => { let s = 0; for (let i = 2; i <= k; i++) s += Math.log(i); return s; }; lgn = lg(n); for (let k = 0; k <= n; k++) { c += Math.exp(lgn - lg(k) - lg(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p)); if (c >= q) return k; } return n; }
function curiosos() {
  const P = E.GPOS[0], T = P.used, mx = 40, lo = binQ(T, .1, .025), hi = binQ(T, .1, .975), pm = E.model(50).p[0];
  $('digits').innerHTML = P.n.map((c, d) => `<div class="dr"><b class="num">${d}</b><div class="track"><div class="band95" style="left:${lo / mx * 100}%;width:${(hi - lo) / mx * 100}%"></div><div class="bar${c < lo || c > hi ? ' out' : ''}" style="width:${c / mx * 100}%"></div><div class="exp" style="left:${T / 10 / mx * 100}%"></div></div><span class="num" style="text-align:right">${c}</span><span class="num mut" style="text-align:right">${pc(pm[d])}</span></div>`).join('');
  const B = E.GPOS[4], bm = Math.max(...B.n, ...B.E) * 1.1;
  $('brTxt').textContent = `${B.used} Gordos (1832 y de 1926 a 2025). Barra: Gordos reales; raya: lo esperado según la emisión de cada año.`;
  $('brackets').innerHTML = B.n.map((c, d) => `<div class="rr"><span class="num">${d ? fi(d * 1e4) : '0'}–${fi(d * 1e4 + 9999)}</span><div class="track"><div class="bar${c > B.E[d] * 2 && c - B.E[d] > 4 ? ' out' : ''}" style="width:${c / bm * 100}%"></div><div class="exp" style="left:${B.E[d] / bm * 100}%"></div></div><span class="num" style="text-align:right">${c} / ${fd(B.E[d], 1)}</span></div>`).join('');
  $('gordos').innerHTML = E.gordos.map(d => `<span class="num">${d.y} <b>${pad(d.x)}</b></span>`).join('');
  setTimeout(() => {
    const mc = E.monteCarlo(20000, 2026), t = E.tests, G = E.GPOS;
    const rows = [
      ['Reintegro uniforme (χ²)', '¿Sale cada última cifra un 10 %?', `χ² = ${fd(G[0].chi)}`, G[0].p],
      ['Decenas (χ²)', 'Penúltima cifra', `χ² = ${fd(G[1].chi)}`, G[1].p],
      ['Centenas (χ²)', 'Antepenúltima cifra', `χ² = ${fd(G[2].chi)}`, G[2].p],
      ['Millares (χ², emisión oficial)', 'Segunda cifra, ajustada a la emisión', `χ² = ${fd(G[3].chi)}`, G[3].p],
      ['Decenas de millar (χ², emisión oficial)', 'Primera cifra, ajustada a la emisión', `χ² = ${fd(G[4].chi)}`, G[4].p],
      ['Posición en la emisión (KS)', '¿Se reparten entre el 0 y el último número?', `D = ${fd(t.ks.D, 3)}, n = ${t.ks.n}`, t.ks.p],
      ['Autocorrelación', '¿El reintegro de un año anticipa el siguiente?', `r = ${fd(t.autocorr.r, 3)}`, t.autocorr.p],
      ['Rachas (Wald-Wolfowitz)', 'Alternancia de reintegros altos y bajos', `${t.runs.runs} / ${fi(t.runs.mu)} esperadas`, t.runs.p],
      ['Reintegro repetido', 'Mismo reintegro dos años seguidos', `${t.repeatDigit.c} / ${fd(t.repeatDigit.exp)}`, t.repeatDigit.p],
      ['Números repetidos (Monte Carlo)', 'Gordos que han tocado dos veces', `${E.repeats} números`, mc.p.rep],
      ['Terminación favorita (Monte Carlo)', '¿Es raro que el 85 saliera 7 veces?', `máximo ${E.max2}`, mc.p.max2],
      ['Terminaciones ausentes (Monte Carlo)', 'De dos cifras, nunca salidas', `${E.zeros2} de 100`, mc.p.zeros2],
      ['Pocos reintegros en 1 (Monte Carlo)', 'Elegida a posteriori: por eso se corrige', `solo ${Math.min(...G[0].n)}`, mc.p.min],
      ['Replicación entre mitades (Monte Carlo)', '¿Lo que destaca antes destaca después?', `r = ${fd(t.halves.r, 2)}`, mc.p.r]]
      .concat(E.pedPos.map((P, k) => [`Pedrea: ${POSN[k]} (χ²)`, `${fi(P.used)} números de la pedrea 2024–2025`, `χ² = ${fd(P.chi)}`, P.p]));
    const idx = rows.map((r, i) => [r[3], i]).sort((a, b) => a[0] - b[0]), adj = []; let run = 0;
    idx.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, (rows.length - k) * p)); adj[i] = run; });
    $('tests').tBodies[0].innerHTML = rows.map((r, i) => `<tr><td data-l="Prueba"><b>${r[0]}</b></td><td data-l="Qué mira">${r[1]}</td><td class="r num" data-l="Resultado">${r[2]}</td><td class="r num" data-l="p">${fp(r[3])}</td><td class="r num" data-l="p corregida">${fp(adj[i])}</td><td data-l="Veredicto">${adj[i] < 0.05 ? '<span class="tag hot">Sesgo probable</span>' : r[3] < 0.05 ? '<span class="tag hot" style="opacity:.75">Rareza, no sobrevive</span>' : '<span class="tag ok">Compatible con azar</span>'}</td></tr>`).join('');
    const surv = adj.filter(p => p < 0.05).length, raw = rows.filter(r => r[3] < 0.05).length;
    $('finding').textContent = surv ? `${surv} patrón${surv > 1 ? 'es' : ''} resiste${surv > 1 ? 'n' : ''} todas las pruebas` : `El historial tiene ${raw} rarezas, pero ninguna resiste la corrección estadística`;
    $('findingTxt').textContent = 'El 5 lidera los reintegros del Gordo y el 1 casi no aparece. Son desviaciones reales, pero con 19 pruebas a la vez es normal encontrar alguna por casualidad, no se repiten entre las dos mitades de la historia ni en los otros premios grandes, y los 3.587 números de la pedrea salen tal como daría un bombo justo.';
    $('mcTitle').textContent = `Reescribiendo la historia ${fi(mc.S)} veces`;
    $('mcTxt').textContent = `Simulamos ${fi(mc.S)} historias de ${E.gordos.length} sorteos limpios con la emisión de cada año. Cada barra es cuántas veces cada cifra acabó siendo el reintegro "más afortunado": todas rondan el 10 %, así que tener un favorito no significa nada. Que una cifra salga 32 veces o más pasa en el ${pc(mc.p.max, 0)} de las historias.`;
    const mx2 = Math.max(...mc.lead); $('lead').innerHTML = mc.lead.map((c, d) => `<div style="height:${c / mx2 * 100}%" title="${pc(c / mc.S)}"><span>${d}</span></div>`).join('');
  }, 60);
}

// ---------- ajustes ----------
function wLabel() { const v = st.v; $('wl').textContent = st.expert && v === 50 ? 'modelo experto' : v === 0 ? 'nada' : v < 40 ? 'poco' : v <= 60 ? 'lo justo según los datos' : v < 90 ? 'mucho' : 'todo'; }
function syncSeg() { document.querySelectorAll('input[name=sty]').forEach(r => { r.checked = +r.value === st.v; }); }
function refresh(spin) { const x = pickBest(); spin ? spinTo(x) : show(x); wLabel(); if (pfShown) portfolio(); cobrarTab(); partido(); }
document.querySelectorAll('input[name=sty]').forEach(r => r.addEventListener('change', () => { st.v = +r.value; st.expert = st.v === 50; $('w').value = st.v; revealed = false; refresh(true); revealed = true; }));
$('w').addEventListener('input', () => { st.v = +$('w').value; wLabel(); });
$('w').addEventListener('change', () => { st.v = +$('w').value; st.expert = false; syncSeg(); refresh(false); });
$('src').addEventListener('change', () => { st.src = $('src').value; refresh(false); });
$('pop').addEventListener('change', () => { st.avoid = $('pop').checked; refresh(false); });
$('bGo').addEventListener('click', () => {
  compute(); let x;
  if (!revealed && st.v !== 0) x = M.best; else x = M.sample(Math.random);
  revealed = true;
  $('bGo').textContent = 'Otro número'; spinTo(x);
});
$('fs').addEventListener('click', () => {
  try { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else { const p = d.documentElement.requestFullscreen(); if (p && p.catch) p.catch(() => {}); } } catch (e) {}
});
document.addEventListener('fullscreenchange', () => { $('fs').textContent = document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'; });

// ---------- pestañas ----------
const TABS = ['porque', 'cobrar', 'comprobar', 'decimos', 'partido', 'funciona', 'curiosos'];
let pfShown = false;
function select(id, focus) {
  if (!TABS.includes(id)) id = 'porque';
  TABS.forEach(t => { const on = t === id; $('t-' + t).setAttribute('aria-selected', on); $('t-' + t).tabIndex = on ? 0 : -1; $(t).hidden = !on; });
  if (focus) $('t-' + id).focus();
  if (id === 'decimos' && !pfShown) { pfShown = true; portfolio(); }
}
TABS.forEach((t, i) => {
  const b = $('t-' + t);
  b.addEventListener('click', () => { if (location.hash !== '#' + t) history.replaceState(null, '', '#' + t); select(t); });
  b.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const j = (i + (e.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length; history.replaceState(null, '', '#' + TABS[j]); select(TABS[j], true); } });
});
addEventListener('hashchange', () => { select(location.hash.slice(1)); if (TABS.includes(location.hash.slice(1))) document.querySelector('.tabs').scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); });

// ---------- arranque ----------
{
  const now = new Date(), y = now.getFullYear(), days = Math.round((new Date(y, 11, 22) - new Date(y, now.getMonth(), now.getDate())) / 864e5);
  const base = '215 Gordos, 195 premios grandes y 3.587 números de la pedrea, analizados';
  $('sub').textContent = days > 1 ? `Sorteo del 22 de diciembre: faltan ${days} días · ${base}` : days === 1 ? `¡El sorteo es mañana! · ${base}` : days === 0 ? `¡Hoy es el sorteo! · ${base}` : base;
}
wLabel(); compute(); show(M.best); check(15640); select(location.hash.slice(1));
curiosos(); cobrarTab(); pedreaStatic(); partido();
setTimeout(runBacktest, 120);
}
