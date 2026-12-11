// Pruebas del motor: node scripts/test.js
const assert = require('assert');
const { createEngine } = require('../src/engine.js');
const E = createEngine(require('./load-data.js')());
const t0 = Date.now();

// 1. Datos coherentes con las cifras oficiales de SELAE
const n0 = E.GPOS[0].n;
assert.strictEqual(E.gordos.length, 215, '215 Gordos');
assert.strictEqual(n0[5], 32, 'el 5 es reintegro del Gordo 32 veces');
assert.strictEqual(n0[4], 27, 'el 4, 27 veces');
assert.strictEqual(E.gn2[85], 7, 'terminación 85, siete veces');
assert.strictEqual(E.gn2[25], 0, 'nunca ha terminado en 25');
assert.strictEqual(E.repeats, 2, 'solo 15640 y 20297 se repiten');
assert.strictEqual(E.mayores.length, 180, '12 premios grandes x 15 años');
E.gordos.forEach(d => assert(d.x < d.N, `Gordo ${d.y} dentro de su rango`));

// 2. La tabla de premios reparte 14 € por décimo de media (70 % de 20 €)
const r = { p1: 12345, p2: 50000, p3: 77777, p4: [1, 99999], p5: [2, 3, 4, 5, 6, 7, 8, 9] };
let tot = 0; for (let x = 0; x < 100000; x++) for (const [, e] of E.prizesFor(x, r, false)) tot += e;
const ev = tot / 100000 + 1794 * 100 / 100000;
assert(Math.abs(ev - 14) < 0.01, 'valor esperado 14 €, sale ' + ev);
let withPrize = 0; for (let x = 0; x < 100000; x++) if (E.prizesFor(x, r, false).length) withPrize++;
const f = withPrize / 100000, exact = f + (1 - f) * 1794 / 99987;
const one = E.evaluate([12345], 100000, 1);
assert(Math.abs(one.pAny - exact) < 0.004, 'P(cobrar algo) Monte Carlo ' + one.pAny + ' vs exacta ' + exact);
console.log('P(cobrar algo) con un décimo: exacta', exact.toFixed(4), 'simulada', one.pAny);

// 3. Modelo
const M = E.model(50);
let s = 0; for (const q of M.prob) s += q; assert(Math.abs(s - 1) < 1e-9, 'probabilidades suman 1');
const U = E.model(0); assert(Math.abs(U.prob[U.best] * 1e5 - 1) < 0.01, 'azar puro = uniforme');
assert.strictEqual(M.rankOf(M.best), 1);

// 4. Cartera: reintegros distintos
const pf = E.portfolio(10, M, 50);
assert.strictEqual(new Set(pf.map(x => x % 10)).size, 10, '10 décimos cubren las 10 terminaciones');
const ev10 = E.evaluate(pf, 20000, 3), same = E.evaluate(Array(10).fill(M.best), 20000, 3);
assert(ev10.pAny > 0.99 && same.pAny < 0.2, 'cartera repartida cobra casi siempre');

// 5. Historia y backtest
const h = E.history(79432); assert.strictEqual(h.find(y => y.y === 2025).eur, 400000);
const bt = E.backtest({ from: 1900 }); while (bt.step(20) < 1); const S = bt.summary();

console.log('OK en', Date.now() - t0, 'ms');
console.log('mejor número', String(M.best).padStart(5, '0'), 'lift', (M.prob[M.best] * 1e5).toFixed(2));
console.log('cartera 10', pf.map(x => String(x).padStart(5, '0')).join(' '), ev10, same);
console.log('backtest', JSON.stringify({ ...S, cum: undefined }));
console.log('réplica', JSON.stringify(E.rep));
console.log('pos', E.getFit('todo').POS.map(P => [P.k, P.used, P.p.toFixed(3), Math.exp(P.la).toFixed(0)].join(':')).join(' '));

// 6. Pedrea y "cobrar algo"
assert.strictEqual(E.pedrea.length, 3587, 'pedrea 2024 (1794) + 2025 (1793)');
assert(Math.abs(E.P_ANY_UNIFORM - exact) < 1e-9);
const CU = E.cobrar(E.model(0)); assert(Math.abs(CU.pAny(12345) - E.P_ANY_UNIFORM) < 0.002, 'cobrar algo uniforme ≈ exacta: ' + CU.pAny(12345));
const C = E.cobrar(M), bp = E.backtestPedrea();
console.log('cobrar: mejor', String(C.best).padStart(5, '0'), (C.pAny(C.best) * 100).toFixed(3) + '%', 'base', (E.P_ANY_UNIFORM * 100).toFixed(3) + '%');
console.log('backtest pedrea', JSON.stringify(bp));
console.log('pedrea chi', E.pedPos.map(P => P.p.toFixed(3)).join(' '));

// 7. Modelo experto
const FT = E.getFit('todo', 10);
assert(FT.POS.every(P => P.w0 > 0.99), 'con todos los datos, cada cifra justa con > 99 %');
assert(E.getFit('gordos').POS[0].w0 < 0.5, 'solo con Gordos el reintegro parece sesgado');
assert(E.ajuste && E.ajuste.resultados.length === E.CANDIDATES.length, 'ajuste.json generado (node scripts/tune.js)');
const ex = E.ajuste.resultados.find(r => r.id === E.ajuste.elegido);
assert(Math.abs(ex.z) < 2, 'el modelo elegido no se distingue del azar fuera de muestra');
assert(Math.abs(E.money.net - 13.09) < 0.005 && E.money.netP1 === 328000, 'impuestos: 13,09 € netos por décimo');
const MX = E.model(50, { expert: true, half: 10 }); assert(Math.abs(MX.prob[MX.best] * 1e5 - 1) < 0.01, 'experto ≈ azar');
console.log('experto: P(justo) por cifra', FT.POS.map(P => (P.w0 * 100).toFixed(2)).join(' '), '| validación', ex.label, ex.lift.toFixed(5), 'z', ex.z.toFixed(2));
