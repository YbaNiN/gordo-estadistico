// Lee los CSV de /data y devuelve el objeto DATA que espera el motor.
const fs = require('fs');
const path = require('path');
const dir = path.join(__dirname, '..', 'data');
const rows = f => fs.readFileSync(path.join(dir, f), 'utf8').trim().split(/\r?\n/).slice(1).map(l => l.split(','));
module.exports = function loadData() {
  const gordos = rows('gordos_1812_2025.csv').map(([y, n]) => [+y, +n]);
  const mayores = rows('premios_mayores_2011_2025.csv').map(([y, p, n]) => [+y, +p, +n]);
  const pedrea = rows('pedrea_2024_2025.csv').map(([y, n]) => [+y, +n]);
  const emision = {};
  rows('emision_oficial.csv').forEach(([y, n]) => { emision[+y] = n.split('|').map(Number); });
  const aj = path.join(dir, 'ajuste.json');
  const ajuste = fs.existsSync(aj) ? JSON.parse(fs.readFileSync(aj, 'utf8')) : null;
  return { gordos, mayores, pedrea, emision, ajuste };
};
