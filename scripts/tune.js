// Validación cruzada temporal de los modelos candidatos. Guarda el resultado en data/ajuste.json
// Uso: node scripts/tune.js
const fs = require('fs'), path = require('path');
const { createEngine } = require('../src/engine.js');
const E = createEngine(require('./load-data.js')());
const t0 = Date.now();
const res = E.tune(f => process.stdout.write(`\r${Math.round(f * 100)} %`));
const bestExpert = res.filter(r => r.expert).sort((a, b) => b.mean - a.mean)[0];
const out = { generado: new Date().toISOString().slice(0, 10), validacion: '2011-2025, cada año con lo anterior', resultados: res, elegido: bestExpert.id, half: bestExpert.half };
fs.writeFileSync(path.join(__dirname, '..', 'data', 'ajuste.json'), JSON.stringify(out, null, 1));
console.log(`\n${((Date.now() - t0) / 1000).toFixed(1)} s`);
res.forEach(r => console.log(r.label.padEnd(40), 'n', r.n, 'ventaja', r.lift.toFixed(5), 'z', r.z.toFixed(2), 'pedrea', r.liftP && r.liftP.toFixed(5), 'premios', r.liftM.toFixed(4)));
console.log('elegido', out.elegido);
