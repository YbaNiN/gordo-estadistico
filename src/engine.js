/* Motor estadístico del Gordo de Navidad.
   Funciona en el navegador y en Node (module.exports). Sin dependencias.
   DATA = { gordos: [[anio, numero], ...], mayores: [[anio, premio, numero], ...], emision: { anio: [numeros, ...] } } */
function createEngine(DATA) {
  // ---------------- utilidades numéricas ----------------
  const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  function lgamma(z) { if (z < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * z)) - lgamma(1 - z); z -= 1; let a = 0.99999999999980993; const t = z + 7.5; for (let i = 0; i < 8; i++) a += LG[i] / (z + i + 1); return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(a); }
  function gammaQ(a, x) {
    if (x <= 0) return 1;
    if (x < a + 1) { let s = 1 / a, d = s, ap = a; for (let n = 0; n < 500; n++) { ap++; d *= x / ap; s += d; if (Math.abs(d) < Math.abs(s) * 1e-14) break; } return 1 - s * Math.exp(-x + a * Math.log(x) - lgamma(a)); }
    let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
    for (let i = 1; i < 500; i++) { const an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; const del = d * c; h *= del; if (Math.abs(del - 1) < 1e-14) break; }
    return Math.exp(-x + a * Math.log(x) - lgamma(a)) * h;
  }
  const chi2p = (x, df) => gammaQ(df / 2, x / 2);
  function normCdf(z) { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989422804014327 * Math.exp(-z * z / 2); const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z > 0 ? 1 - p : p; }
  const twoSided = z => 2 * (1 - normCdf(Math.abs(z)));
  function ksP(D, n) { const en = Math.sqrt(n), l = (en + 0.12 + 0.11 / en) * D; let s = 0; for (let j = 1; j < 100; j++) { const term = 2 * (j % 2 ? 1 : -1) * Math.exp(-2 * j * j * l * l); s += term; if (Math.abs(term) < 1e-12) break; } return Math.min(1, Math.max(0, s)); }
  const binPmf = (i, n, p) => Math.exp(lgamma(n + 1) - lgamma(i + 1) - lgamma(n - i + 1) + i * Math.log(p) + (n - i) * Math.log(1 - p));
  function binomTwoSided(k, n, p) { const pk = binPmf(k, n, p); let s = 0; for (let i = 0; i <= n; i++) { const q = binPmf(i, n, p); if (q <= pk * (1 + 1e-9)) s += q; } return Math.min(1, s); }
  function binomUpper(k, n, p) { let s = 0; for (let i = k; i <= n; i++) s += binPmf(i, n, p); return Math.min(1, s); }
  function binomLower(k, n, p) { let s = 0; for (let i = 0; i <= k; i++) s += binPmf(i, n, p); return Math.min(1, s); }
  function pearson(a, b) { const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let sab = 0, saa = 0, sbb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); saa += (a[i] - ma) ** 2; sbb += (b[i] - mb) ** 2; } return saa && sbb ? sab / Math.sqrt(saa * sbb) : 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function maximize(f, lo, hi) {
    const G = 80; let best = lo, bv = -Infinity;
    for (let i = 0; i <= G; i++) { const x = lo + (hi - lo) * i / G, v = f(x); if (v > bv) { bv = v; best = x; } }
    let a = Math.max(lo, best - (hi - lo) / G), b = Math.min(hi, best + (hi - lo) / G); const g = 0.6180339887;
    for (let i = 0; i < 40; i++) { const c = b - g * (b - a), d = a + g * (b - a); if (f(c) > f(d)) b = d; else a = c; }
    return (a + b) / 2;
  }
  const digit = (x, k) => Math.floor(x / 10 ** k) % 10;
  function countWithDigit(n, k, d) { const p = 10 ** k, full = Math.floor(n / (10 * p)), rem = n % (10 * p); return full * p + Math.min(p, Math.max(0, rem - d * p)); }

  // ---------------- sorteos con su rango ----------------
  const GY = DATA.gordos.map(r => r[0]), GX = DATA.gordos.map(r => r[1]);
  function estimateN(y) { let m = 0; for (let i = 0; i < GX.length; i++) if (Math.abs(GY[i] - y) <= 12) m = Math.max(m, GX[i]); return Math.ceil((m + 1) / 1000) * 1000; }
  const seenYear = {};
  const gordos = DATA.gordos.map(([y, x]) => {
    const i = seenYear[y] = (seenYear[y] ?? -1) + 1, em = DATA.emision[y];
    const N = em ? em[Math.min(i, em.length - 1)] : estimateN(y);
    return { y, x, N, off: !!em, kind: 'gordo', prize: 1 };
  });
  const mayores = DATA.mayores.filter(r => r[1] !== 1).map(([y, prize, x]) => ({ y, x, N: DATA.emision[y] ? DATA.emision[y][0] : 100000, off: true, kind: 'mayor', prize }));
  const pedrea = (DATA.pedrea || []).map(([y, x]) => ({ y, x, N: 100000, off: true, kind: 'pedrea', prize: 0 }));
  const pedreaSet = {}; pedrea.forEach(d => { (pedreaSet[d.y] = pedreaSet[d.y] || new Set()).add(d.x); });
  const results = {}; // resultados completos por año (2011+)
  DATA.mayores.forEach(([y, p, x]) => { const r = results[y] = results[y] || { y, p4: [], p5: [] }; if (p === 1) r.p1 = x; else if (p === 2) r.p2 = x; else if (p === 3) r.p3 = x; else if (p === 4) r.p4.push(x); else r.p5.push(x); });

  // ---------------- ajuste del modelo ----------------
  const LO = Math.log(0.5), HI = Math.log(1e7), CAP = Math.log(1e6);
  const lerp = (la, v) => { la = Math.min(la, CAP); return v <= 50 ? la + (HI - la) * (50 - v) / 50 : la + (LO - la) * (v - 50) / 50; };
  function dirML(n, m, la) { const A = Math.exp(la), Nn = n.reduce((s, v) => s + v, 0); let s = lgamma(A) - lgamma(A + Nn); for (let i = 0; i < n.length; i++) if (n[i] > 0) s += lgamma(A * m[i] + n[i]) - lgamma(A * m[i]); return s; }
  const logMeanExp = a => { const m = Math.max(...a); return m + Math.log(a.reduce((s, v) => s + Math.exp(v - m), 0) / a.length); };
  const BF_GRID = Array.from({ length: 41 }, (_, i) => Math.log(1) + (Math.log(100) - Math.log(1)) * i / 40); // H1 = sesgo de tamaño práctico: desviación típica relativa entre el 10 % y el 100 % (concentración log-uniforme en [1, 100])
  function posStats(ds, k, wf) {
    const n = Array(10).fill(0), E = Array(10).fill(0); let used = 0;
    for (const d of ds) { if (k >= 3 && !d.off) continue; const w = wf ? wf(d) : 1; used += w; n[digit(d.x, k)] += w; for (let j = 0; j < 10; j++) E[j] += w * countWithDigit(d.N, k, j) / d.N; }
    const chi = n.reduce((s, v, j) => s + (E[j] > 0 ? (v - E[j]) ** 2 / E[j] : 0), 0);
    const ml = la => { const a = Math.exp(la); let s = 0; for (let j = 0; j < 10; j++) { if (E[j] <= 0) continue; s += lgamma(a + n[j]) - lgamma(a) - lgamma(n[j] + 1) + a * Math.log(a / (a + E[j])) + n[j] * Math.log(E[j] / (a + E[j])); } return s; };
    const m0 = (() => { let s = 0; for (let j = 0; j < 10; j++) if (E[j] > 0) s += n[j] * Math.log(E[j]) - E[j] - lgamma(n[j] + 1); return s; })();
    const la = used ? maximize(ml, Math.log(0.05), CAP) : CAP;
    const lbf = used ? logMeanExp(BF_GRID.map(l => ml(l) - m0)) : 0; // log factor de Bayes sesgo/justo
    return { k, n, E, used, chi, p: chi2p(chi, 9), la, lbf, w0: 1 / (1 + Math.exp(lbf)) };
  }
  function digitProbs(P, v) { const a = Math.exp(lerp(P.la, v)); const th = P.n.map((c, j) => P.E[j] > 0 ? (a + c) / (a + P.E[j]) : 1); const s = th.reduce((x, y) => x + y, 0); return th.map(t => t / s); }
  function termProbs(n, m, la, v) { const A = Math.exp(lerp(la, v)), Nn = n.reduce((s, x) => s + x, 0); return n.map((c, i) => (A * m[i] + c) / (A + Nn)); }
  function fit(ds, opts = {}) {
    const ref = opts.ref ?? Math.max(...ds.map(d => d.y)), half = opts.half;
    const wf = half ? d => 0.5 ** ((ref - d.y) / half) : null;
    const POS = [0, 1, 2, 3, 4].map(k => posStats(ds, k, wf));
    const n2 = Array(100).fill(0), n3 = Array(1000).fill(0);
    ds.forEach(d => { const w = wf ? wf(d) : 1; n2[d.x % 100] += w; n3[d.x % 1000] += w; });
    const F = { POS, n2, n3, T: ds.length, half: half || 0 };
    const mult = (n, m) => n.reduce((s, c, i) => s + (c > 0 ? c * Math.log(m[i]) : 0), 0);
    const b2 = base2(F, 50);
    F.la2 = maximize(l => dirML(n2, b2, l), Math.log(0.5), CAP);
    F.lbf2 = logMeanExp(BF_GRID.map(l => dirML(n2, b2, l))) - mult(n2, b2); F.w02 = 1 / (1 + Math.exp(F.lbf2));
    const b3 = base3(F, 50, termProbs(n2, b2, F.la2, 50));
    F.la3 = maximize(l => dirML(n3, b3, l), Math.log(0.5), CAP);
    F.lbf3 = logMeanExp(BF_GRID.map(l => dirML(n3, b3, l))) - mult(n3, b3); F.w03 = 1 / (1 + Math.exp(F.lbf3));
    return F;
  }
  function base2(F, v) { const p0 = digitProbs(F.POS[0], v), p1 = digitProbs(F.POS[1], v); return F.n2.map((_, i) => p0[i % 10] * p1[Math.floor(i / 10)]); }
  function base3(F, v, P2) { const p2 = digitProbs(F.POS[2], v); return F.n3.map((_, i) => P2[i % 100] * p2[Math.floor(i / 100)]); }
  function predict(F, v, expert) {
    if (!expert) {
      const p = F.POS.map(P => digitProbs(P, v));
      const P2 = termProbs(F.n2, base2(F, v), F.la2, v);
      const P3 = termProbs(F.n3, base3(F, v, P2), F.la3, v);
      return { p, P2, P3 };
    }
    // Promedio bayesiano: cada pieza mezcla "bombo justo" y "bombo sesgado" según su probabilidad a posteriori
    const p = F.POS.map(P => digitProbs(P, 50).map(q => P.w0 * 0.1 + (1 - P.w0) * q));
    const b2 = F.n2.map((_, i) => p[0][i % 10] * p[1][Math.floor(i / 10)]);
    const P2 = termProbs(F.n2, b2, F.la2, 50).map((q, i) => F.w02 * b2[i] + (1 - F.w02) * q);
    const b3 = F.n3.map((_, i) => P2[i % 100] * p[2][Math.floor(i / 100)]);
    const P3 = termProbs(F.n3, b3, F.la3, 50).map((q, i) => F.w03 * b3[i] + (1 - F.w03) * q);
    return { p, P2, P3 };
  }
  // probabilidad de cada número 0..N-1 (normalizada)
  function fullProbs(pr, N, avoid) {
    const prob = new Float64Array(N); let tot = 0;
    for (let x = 0; x < N; x++) { let q = pr.P3[x % 1000] * pr.p[3][digit(x, 3)] * pr.p[4][digit(x, 4)]; if (avoid && popular(x)) q = 0; prob[x] = q; tot += q; }
    for (let x = 0; x < N; x++) prob[x] /= tot;
    return prob;
  }

  // ---------------- números muy demandados ----------------
  const pastSet = new Set(GX);
  function popular(x) {
    const s = String(x).padStart(5, '0');
    if (s === [...s].reverse().join('')) return 'es capicúa';
    const c = {}; for (const ch of s) c[ch] = (c[ch] || 0) + 1; if (Math.max(...Object.values(c)) >= 4) return 'repite mucho una cifra';
    const dd = +s.slice(0, 2), mm = +s.slice(2, 4); if (dd >= 1 && dd <= 31 && mm >= 1 && mm <= 12) return 'parece una fecha';
    if (x % 1000 === 0) return 'acaba en 000';
    if (pastSet.has(x)) return 'ya fue Gordo';
    return '';
  }

  // ---------------- modelo de uso ----------------
  const POOLS = { todo: gordos.concat(mayores, pedrea), mayores: gordos.concat(mayores), gordos };
  const fits = {};
  const getFit = (src, half = 0) => { const key = src + '|' + half; return fits[key] || (fits[key] = fit(POOLS[src], { half, ref: 2026 })); };
  function model(v, opts = {}) {
    const F = getFit(opts.src || 'todo', opts.half || 0), pr = predict(F, v, opts.expert), prob = fullProbs(pr, 100000, opts.avoid);
    const top = [];
    for (let x = 0; x < 100000; x++) { if (top.length < 10 || prob[x] > prob[top[top.length - 1]]) { top.push(x); top.sort((a, b) => prob[b] - prob[a] || a - b); if (top.length > 10) top.pop(); } }
    const rank = a => a.map((q, i) => [i, q]).sort((a, b) => b[1] - a[1]);
    let cdf = null, order = null;
    return {
      F, p: pr.p, P2: pr.P2, P3: pr.P3, prob, top, best: top[0], term1: rank(pr.p[0]), term2: rank(pr.P2), term3: rank(pr.P3),
      sample(r) { if (!cdf) { cdf = new Float64Array(100000); let s = 0; for (let x = 0; x < 100000; x++) { s += prob[x]; cdf[x] = s; } } const u = r() * cdf[99999]; let lo = 0, hi = 99999; while (lo < hi) { const m = (lo + hi) >> 1; if (cdf[m] < u) lo = m + 1; else hi = m; } return lo; },
      rankOf(x) { let c = 0; const q = prob[x]; for (let y = 0; y < 100000; y++) if (prob[y] > q) c++; return c + 1; },
      order() { if (!order) { order = Array.from({ length: 100000 }, (_, i) => i).sort((a, b) => prob[b] - prob[a] || a - b); } return order; }
    };
  }

  // ---------------- premios reales de un décimo ----------------
  const PREMIOS = { p1: 400000, p2: 125000, p3: 50000, p4: 20000, p5: 6000, pedrea: 100, ap1: 2000, ap2: 1250, ap3: 960, centena: 100, term: 100, reintegro: 20 };
  function prizesFor(x, r, pedrea) {
    const L = [], M = 100000, add = (n, e) => L.push([n, e]);
    if (x === r.p1) add('Gordo', PREMIOS.p1);
    if (x === r.p2) add('Segundo premio', PREMIOS.p2);
    if (x === r.p3) add('Tercer premio', PREMIOS.p3);
    if (r.p4.includes(x)) add('Cuarto premio', PREMIOS.p4);
    if (r.p5.includes(x)) add('Quinto premio', PREMIOS.p5);
    if (pedrea) add('Pedrea', PREMIOS.pedrea);
    [[r.p1, PREMIOS.ap1, 'Gordo'], [r.p2, PREMIOS.ap2, 'segundo'], [r.p3, PREMIOS.ap3, 'tercero']].forEach(([w, e, n]) => { if (x === (w + 1) % M || x === (w + M - 1) % M) add('Aproximación al ' + n, e); });
    [[r.p1, 'Gordo'], [r.p2, 'segundo'], [r.p3, 'tercero'], [r.p4[0], 'cuarto'], [r.p4[1], 'cuarto']].forEach(([w, n]) => { if (w != null && x !== w && Math.floor(x / 100) === Math.floor(w / 100)) add('Centena del ' + n, PREMIOS.centena); });
    [[r.p1, 'Gordo'], [r.p2, 'segundo'], [r.p3, 'tercero']].forEach(([w, n]) => { if (x !== w && x % 100 === w % 100) add('Dos últimas cifras del ' + n, PREMIOS.term); });
    if (x !== r.p1 && x % 10 === r.p1 % 10) add('Reintegro', PREMIOS.reintegro);
    return L;
  }
  function randomDraw(r) {
    const s = new Set(); while (s.size < 13) s.add(Math.floor(r() * 100000));
    const a = [...s]; return { p1: a[0], p2: a[1], p3: a[2], p4: [a[3], a[4]], p5: a.slice(5), majors: s };
  }
  const PPED = 1794 / (100000 - 13);
  // Monte Carlo de una cartera: lista de números (puede repetir)
  function evaluate(nums, S = 40000, seed = 22) {
    const r = rng(seed), cnt = new Map(); nums.forEach(x => cnt.set(x, (cnt.get(x) || 0) + 1));
    const cost = nums.length * 20; let any = 0, back = 0, big = 0, sum = 0;
    for (let s = 0; s < S; s++) {
      const d = randomDraw(r); let tot = 0;
      for (const [x, c] of cnt) { const ped = !d.majors.has(x) && r() < PPED; let e = 0; for (const [, v] of prizesFor(x, d, ped)) e += v; tot += e * c; }
      if (tot > 0) any++; if (tot >= cost) back++; if (tot >= 1000) big++; sum += tot;
    }
    return { S, cost, pAny: any / S, pBack: back / S, pBig: big / S, mean: sum / S };
  }
  // cartera: varios décimos repartidos para cubrir más premios
  function portfolio(k, M, v, seed = 7) {
    let cand;
    if (v === 0) { const r = rng(seed); cand = Array.from({ length: 100000 }, (_, i) => i); for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; } }
    else cand = M.order();
    const pick = [], u1 = new Set(), u2 = new Set(), uh = new Set();
    for (const x of cand) {
      if (pick.length >= k) break;
      if (M.prob[x] === 0) continue;
      if (u1.size < 10 && u1.has(x % 10)) continue;
      if (u2.has(x % 100) || uh.has(Math.floor(x / 100))) continue;
      if (pick.some(y => Math.abs(y - x) <= 1)) continue;
      pick.push(x); u1.add(x % 10); u2.add(x % 100); uh.add(Math.floor(x / 100));
    }
    return pick;
  }
  // tu número jugado cada año desde 2011 (sin pedrea: no hay datos)
  function history(x) {
    return Object.values(results).sort((a, b) => a.y - b.y).map(r => { const known = !!pedreaSet[r.y], L = prizesFor(x, r, known && pedreaSet[r.y].has(x)); return { y: r.y, prizes: L, eur: L.reduce((s, p) => s + p[1], 0), pedreaKnown: known }; });
  }

  // ---------------- cobrar algo: premios pequeños ----------------
  // Probabilidad exacta, con el bombo justo, de que un décimo cobre algo (cualquier premio)
  const P_ANY_UNIFORM = (() => {
    const r = { p1: 12345, p2: 50000, p3: 77777, p4: [1, 99999], p5: [2, 3, 4, 5, 6, 7, 8, 9] }; let w = 0;
    for (let x = 0; x < 100000; x++) if (prizesFor(x, r, false).length) w++;
    const f = w / 100000; return f + (1 - f) * PPED;
  })();
  const CATS = [ // probabilidad de cada tipo de premio para un décimo (bombo justo)
    ['Reintegro', 9999 / 1e5, 20], ['Dos últimas cifras de 1.º, 2.º o 3.º', 2997 / 1e5, 100], ['Pedrea', 1794 / 1e5, 100],
    ['Centenas de 1.º, 2.º, 3.º y cuartos', 495 / 1e5, 100], ['Del Gordo a los quintos', 13 / 1e5, 6000], ['Aproximaciones', 6 / 1e5, 960]];
  // Índice relativo de "cobrar algo" según el modelo: combina extracción directa, centena, terminación y reintegro
  function cobrar(M) {
    const prob = M.prob, hund = new Float64Array(1000);
    for (let x = 0; x < 100000; x++) hund[Math.floor(x / 100)] += prob[x];
    const p0 = M.p[0], P2 = M.P2;
    const A = x => { const ph = hund[Math.floor(x / 100)] - prob[x], ap = prob[(x + 1) % 100000] + prob[(x + 99999) % 100000];
      return 1 - (1 - p0[x % 10]) * (1 - P2[x % 100]) ** 2 * (1 - 5 * ph) * (1 - 1807 * prob[x]) * (1 - 3 * ap); };
    const base = 1 - 0.9 * 0.99 ** 2 * (1 - 5 * 99e-5) * (1 - 1807e-5) * (1 - 6e-5);
    let best = 0, bv = -1; for (let x = 0; x < 100000; x++) { if (prob[x] === 0) continue; const v = A(x); if (v > bv) { bv = v; best = x; } }
    return { best, pAny: x => P_ANY_UNIFORM * A(x) / base, pExtract: x => 1807 * prob[x] };
  }
  // ¿La pedrea de un año predice la del siguiente? Entrena con todo lo anterior y mira los ~1.806 números extraídos
  function backtestPedrea(opts = {}) {
    const pool = POOLS.todo, years = Object.keys(pedreaSet).map(Number).sort();
    return years.map(t => {
      const F = fit(pool.filter(d => d.y < t), { half: opts.half || 0, ref: t }), pr = predict(F, 50, opts.expert), q = fullProbs(pr, 100000, false);
      const sorted = Float64Array.from(q).sort(), thr = sorted[Math.floor(0.9 * 100000)];
      const ext = pool.filter(d => d.y === t).map(d => d.x); let hits = 0, ll = 0;
      ext.forEach(x => { if (q[x] > thr) hits++; ll += Math.log(q[x] * 100000); });
      let above = 0; for (let x = 0; x < 100000; x++) if (q[x] > thr) above++;
      const pTop = above / 100000, n = ext.length;
      return { y: t, n, hits, exp: n * pTop, pTop, p: binomUpper(hits, n, pTop), gm: Math.exp(ll / n), trainedOn: F.T };
    });
  }
  const pedPos = pedrea.length ? [0, 1, 2, 3, 4].map(k => posStats(pedrea, k)) : [];
  const pedDigits = Object.keys(pedreaSet).map(Number).sort().map(y => { const c = Array(10).fill(0); pedreaSet[y].forEach(x => c[x % 10]++); return { y, c, n: pedreaSet[y].size }; });

  // ---------------- análisis experto ----------------
  // Validación cruzada temporal: cada año 2011-2025 se predice solo con lo anterior. Puntuación logarítmica frente al azar.
  const CANDIDATES = [
    { id: 'experto', label: 'Experto (promedio bayesiano)', v: 50, expert: true, half: 0 },
    { id: 'experto25', label: 'Experto, memoria de 25 años', v: 50, expert: true, half: 25 },
    { id: 'experto10', label: 'Experto, memoria de 10 años', v: 50, expert: true, half: 10 },
    { id: 'eb', label: 'Bayes empírico (versión anterior)', v: 50, expert: false, half: 0 },
    { id: 'eb10', label: 'Bayes empírico, memoria de 10 años', v: 50, expert: false, half: 10 },
    { id: 'rachas', label: 'Rachas', v: 85, expert: false, half: 0 }];
  function tune(onProgress) {
    const pool = POOLS.todo, years = Object.keys(results).map(Number).sort((a, b) => a - b), halves = [...new Set(CANDIDATES.map(c => c.half))];
    const acc = CANDIDATES.map(c => ({ ...c, n: 0, s: 0, s2: 0, nP: 0, sP: 0, nM: 0, sM: 0 }));
    years.forEach((t, yi) => {
      const ext = pool.filter(d => d.y === t);
      halves.forEach(h => {
        const F = fit(pool.filter(d => d.y < t), { half: h, ref: t });
        acc.filter(a => a.half === h).forEach(a => {
          const pr = predict(F, a.v, a.expert); let Z = 0; const q = new Float64Array(100000);
          for (let x = 0; x < 100000; x++) { q[x] = pr.P3[x % 1000] * pr.p[3][digit(x, 3)] * pr.p[4][digit(x, 4)]; Z += q[x]; }
          ext.forEach(d => { const l = Math.log(q[d.x] / Z * 1e5); a.n++; a.s += l; a.s2 += l * l; if (d.kind === 'pedrea') { a.nP++; a.sP += l; } else { a.nM++; a.sM += l; } });
        });
      });
      if (onProgress) onProgress((yi + 1) / years.length);
    });
    return acc.map(a => { const m = a.s / a.n, sd = Math.sqrt(Math.max(0, a.s2 / a.n - m * m)), se = sd / Math.sqrt(a.n);
      return { id: a.id, label: a.label, v: a.v, expert: a.expert, half: a.half, n: a.n, mean: m, se, z: m / se, lift: Math.exp(m), liftP: a.nP ? Math.exp(a.sP / a.nP) : null, liftM: Math.exp(a.sM / a.nM) }; });
  }
  // Muestreador Gamma (Marsaglia-Tsang)
  function rgamma(a, r) { if (a < 1) return rgamma(a + 1, r) * Math.pow(r(), 1 / a); const d = a - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { let x, v; do { const u1 = r(), u2 = r(); x = Math.sqrt(-2 * Math.log(u1 || 1e-12)) * Math.cos(2 * Math.PI * u2); v = 1 + c * x; } while (v <= 0); v = v * v * v; const u = r(); if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v; } }
  // Ventaja creíble de un número dentro del promedio bayesiano: cada cifra es justa con probabilidad w0;
  // si no, su sesgo sale de la posterior con prior de sesgo práctico (concentración 10). Devuelve intervalo del 95 %.
  function edge(x, opts = {}) {
    const F = getFit(opts.src || 'todo', opts.half || 0), r = rng(99), S = opts.S || 4000, lx = [], A0 = 10;
    for (let s = 0; s < S; s++) {
      let L = 1;
      F.POS.forEach((P, k) => { if (r() < P.w0) return; const th = P.n.map((c, j) => P.E[j] > 0 ? rgamma(A0 + c, r) / (A0 + P.E[j]) : 0), sum = th.reduce((a, b) => a + b, 0); L *= 10 * th[digit(x, k)] / sum; });
      lx.push(L);
    }
    const b = lx.sort((u, v) => u - v), q = f => b[Math.min(S - 1, Math.floor(f * S))];
    return { lo: q(0.025), med: q(0.5), hi: q(0.975), mean: lx.reduce((a, v) => a + v, 0) / S, pBetter: lx.filter(v => v > 1.0001).length / S, pSame: lx.filter(v => Math.abs(v - 1) <= 1e-4).length / S };
  }
  // ¿Bolas "pesadas"? Si algunas bolas salieran más, los mismos números repetirían entre años
  const overlap = (() => {
    const ys = Object.keys(pedreaSet).map(Number).sort(); if (ys.length < 2) return null;
    const ext = y => { const s = new Set(pedreaSet[y]); const r = results[y]; if (r) [r.p1, r.p2, r.p3, ...r.p4, ...r.p5].forEach(x => s.add(x)); return s; };
    const a = ext(ys[0]), b = ext(ys[1]), both = [...a].filter(x => b.has(x)), e = a.size * b.size / 100000;
    let cdf = 0; for (let i = 0; i <= both.length; i++) cdf += Math.exp(-e + i * Math.log(e) - lgamma(i + 1));
    let lo = 0, hi = 200; for (let it = 0; it < 80; it++) { const m = (lo + hi) / 2; let c = 0; for (let i = 0; i <= both.length; i++) c += Math.exp(-m + i * Math.log(m) - lgamma(i + 1)); if (c > 0.05) lo = m; else hi = m; }
    const cv2 = Math.max(0, lo / e - 1), alpha = cv2 > 0 ? 1 / cv2 : Infinity, eTwo = 2 * 1807 / 100000;
    return { years: ys, n1: a.size, n2: b.size, k: both.length, exp: e, pHigh: 1 - cdf + Math.exp(-e + both.length * Math.log(e) - lgamma(both.length + 1)), both, cv2Up: cv2, liftTwiceUp: isFinite(alpha) ? (alpha + 2) / (alpha + eTwo) : 1 };
  })();
  // Dinero: valor esperado de un décimo, con impuestos (20 % de lo que pase de 40.000 € por décimo)
  const money = (() => {
    const tax = e => Math.max(0, e - 40000) * 0.2, gross = 14;
    const taxEV = (tax(PREMIOS.p1) + tax(PREMIOS.p2) + tax(PREMIOS.p3) + 2 * tax(PREMIOS.p4) + 8 * tax(PREMIOS.p5)) / 100000;
    const net = gross - taxEV;
    return { gross, net, taxEV, ret: net / 20, breakEven: 20 / net, netP1: PREMIOS.p1 - tax(PREMIOS.p1), recargo: r => net / (20 + r) };
  })();

  // ---------------- pruebas clásicas sobre los Gordos ----------------
  const X = GX, T = X.length;
  const GPOS = getFit('gordos').POS;
  const tests = {};
  const D0 = X.map(x => x % 10);
  { const m = D0.reduce((s, u) => s + u, 0) / T; let num = 0, den = 0; for (let i = 0; i < T; i++) { den += (D0[i] - m) ** 2; if (i) num += (D0[i] - m) * (D0[i - 1] - m); } const r1 = num / den; tests.autocorr = { r: r1, p: twoSided(r1 * Math.sqrt(T)) }; }
  { const b = D0.map(u => u >= 5 ? 1 : 0), n1 = b.reduce((s, v) => s + v, 0), n0 = T - n1; let runs = 1; for (let i = 1; i < T; i++) if (b[i] !== b[i - 1]) runs++; const mu = 2 * n1 * n0 / T + 1, va = (mu - 1) * (mu - 2) / (T - 1); tests.runs = { runs, mu, p: twoSided((runs - mu) / Math.sqrt(va)) }; }
  { let c = 0; for (let i = 1; i < T; i++) if (D0[i] === D0[i - 1]) c++; tests.repeatDigit = { c, n: T - 1, exp: (T - 1) / 10, p: binomTwoSided(c, T - 1, 0.1) }; }
  { const U = gordos.filter(d => d.off).map(d => (d.x + 0.5) / d.N).sort((a, b) => a - b), n = U.length; let D = 0; U.forEach((u, i) => { D = Math.max(D, (i + 1) / n - u, u - i / n); }); tests.ks = { D, n, p: ksP(D, n) }; }
  const half = Math.floor(T / 2);
  const cntU = (a, b) => { const c = Array(10).fill(0); for (let i = a; i < b; i++) c[X[i] % 10]++; return c; };
  const H1 = cntU(0, half), H2 = cntU(half, T);
  tests.halves = { y1: [GY[0], GY[half - 1]], y2: [GY[half], GY[T - 1]], H1, H2, r: pearson(H1, H2) };
  const nFull = new Map(); X.forEach(x => nFull.set(x, (nFull.get(x) || 0) + 1));
  const repeats = [...nFull.values()].filter(c => c > 1).length;
  const gn2 = Array(100).fill(0), gn3 = Array(1000).fill(0); X.forEach(x => { gn2[x % 100]++; gn3[x % 1000]++; });
  const zeros2 = gn2.filter(c => c === 0).length, max2 = Math.max(...gn2);

  // réplica: hipótesis sacadas de los Gordos, comprobadas en los otros premios grandes
  const O = mayores.map(d => d.x), nO = O.length;
  const rep = {
    n: nO, years: [Math.min(...mayores.map(d => d.y)), Math.max(...mayores.map(d => d.y))],
    five: { k: O.filter(x => x % 10 === 5).length, p: binomUpper(O.filter(x => x % 10 === 5).length, nO, 0.1) },
    one: { k: O.filter(x => x % 10 === 1).length, p: binomLower(O.filter(x => x % 10 === 1).length, nO, 0.1) },
    seventy: { k: O.filter(x => Math.floor(x / 10000) === 7).length, p: binomUpper(O.filter(x => Math.floor(x / 10000) === 7).length, nO, 0.1) },
    t85: { k: O.filter(x => x % 100 === 85).length, p: binomUpper(O.filter(x => x % 100 === 85).length, nO, 0.01) }
  };

  // Monte Carlo sobre la historia de los Gordos
  function monteCarlo(S, seed) {
    const r = rng(seed), cu = new Int32Array(10), c2 = new Int32Array(100), seen = new Uint8Array(100000), touched = new Int32Array(T), h1 = new Int32Array(10), h2 = new Int32Array(10);
    const obs = { chi: GPOS[0].chi, max: Math.max(...GPOS[0].n), min: Math.min(...GPOS[0].n), rep: repeats, max2, zeros2, r: tests.halves.r };
    const hit = { chi: 0, max: 0, min: 0, rep: 0, max2: 0, zeros2: 0, r: 0 }; const lead = Array(10).fill(0); const e = T / 10;
    for (let s = 0; s < S; s++) {
      cu.fill(0); c2.fill(0); h1.fill(0); h2.fill(0); let rp = 0;
      for (let i = 0; i < T; i++) { const x = Math.floor(r() * gordos[i].N); cu[x % 10]++; c2[x % 100]++; if (i < half) h1[x % 10]++; else h2[x % 10]++; if (seen[x] === 1) rp++; if (seen[x] < 2) seen[x]++; touched[i] = x; }
      for (let i = 0; i < T; i++) seen[touched[i]] = 0;
      let chi = 0, mx = 0, mn = 1e9, arg = 0; for (let d = 0; d < 10; d++) { chi += (cu[d] - e) ** 2 / e; if (cu[d] > mx) { mx = cu[d]; arg = d; } if (cu[d] < mn) mn = cu[d]; }
      let m2 = 0, z2 = 0; for (let i = 0; i < 100; i++) { if (c2[i] > m2) m2 = c2[i]; if (!c2[i]) z2++; }
      const rr = pearson(Array.from(h1), Array.from(h2)); lead[arg]++;
      if (chi >= obs.chi) hit.chi++; if (mx >= obs.max) hit.max++; if (mn <= obs.min) hit.min++; if (rp >= obs.rep) hit.rep++; if (m2 >= obs.max2) hit.max2++; if (z2 >= obs.zeros2) hit.zeros2++; if (rr >= obs.r) hit.r++;
    }
    const p = {}; for (const k in hit) p[k] = (hit[k] + 1) / (S + 1);
    return { S, obs, p, lead };
  }

  // ---------------- backtesting: predecir cada año con lo anterior ----------------
  function backtest(opts = {}) {
    const from = opts.from || 1900, src = opts.src || 'todo', pool = POOLS[src];
    const years = [...new Set(pool.filter(d => d.y >= from && d.kind !== 'pedrea').map(d => d.y))].sort((a, b) => a - b);
    const items = []; let yi = 0;
    function step(nYears) {
      for (let s = 0; s < nYears && yi < years.length; s++, yi++) {
        const t = years[yi], F = fit(pool.filter(d => d.y < t), { half: opts.half || 0, ref: t }), pr = predict(F, 50, opts.expert);
        const tests = pool.filter(d => d.y === t && d.kind !== 'pedrea'), Ns = [...new Set(tests.map(d => d.N))];
        const cache = {};
        for (const N of Ns) { const q = new Float64Array(N); let Z = 0; for (let x = 0; x < N; x++) { q[x] = pr.P3[x % 1000] * pr.p[3][digit(x, 3)] * pr.p[4][digit(x, 4)]; Z += q[x]; } cache[N] = { q, Z }; }
        const top1 = pr.p[0].indexOf(Math.max(...pr.p[0]));
        for (const d of tests) {
          const { q, Z } = cache[d.N], px = q[d.x] / Z; let above = 0; for (let x = 0; x < d.N; x++) if (q[x] > q[d.x]) above++;
          items.push({ y: t, x: d.x, kind: d.kind, lift: px * d.N, ll: Math.log(px * d.N), pct: above / d.N, hitR: d.x % 10 === top1, top1 });
        }
      }
      return yi / years.length;
    }
    function summary() {
      const n = items.length, ll = items.map(i => i.ll), m = ll.reduce((s, v) => s + v, 0) / n, sd = Math.sqrt(ll.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1));
      const z = m / (sd / Math.sqrt(n)), hitsR = items.filter(i => i.hitR).length, top10 = items.filter(i => i.pct < 0.1).length, top50 = items.filter(i => i.pct < 0.5).length;
      let c = 0; const cum = items.map(i => (c += i.ll));
      const g = items.filter(i => i.kind === 'gordo');
      return { n, nG: g.length, gm: Math.exp(m), m, sd, z, p: 1 - normCdf(z), hitsR, expR: n / 10, pR: binomUpper(hitsR, n, 0.1), top10, pTop10: binomUpper(top10, n, 0.1), top50, pTop50: binomUpper(top50, n, 0.5), cum, from: items[0] && items[0].y };
    }
    return { step, summary, items, years };
  }

  return {
    CANDIDATES, tune, edge, overlap, money, ajuste: DATA.ajuste || null, predict, fit,
    gordos, mayores, pedrea, pedreaSet, pedPos, pedDigits, CATS, P_ANY_UNIFORM, cobrar, backtestPedrea, results, PREMIOS, GPOS, tests, repeats, zeros2, max2, gn2, gn3, rep,
    model, evaluate, portfolio, history, prizesFor, popular, monteCarlo, backtest, getFit,
    never2: gn2.map((c, i) => c ? -1 : i).filter(i => i >= 0), chi2p
  };
}
if (typeof module !== 'undefined') module.exports = { createEngine };
