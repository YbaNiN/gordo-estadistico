#!/usr/bin/env python3
"""Genera index.html (una sola página, sin dependencias) a partir de src/ y data/.
Uso: python3 scripts/build.py"""
import csv, json, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
rows = lambda f: list(csv.DictReader(open(ROOT / 'data' / f, encoding='utf-8')))

data = {
    'gordos': [[int(r['anio']), int(r['numero'])] for r in rows('gordos_1812_2025.csv')],
    'mayores': [[int(r['anio']), int(r['premio']), int(r['numero'])] for r in rows('premios_mayores_2011_2025.csv')],
    'pedrea': [[int(r['anio']), int(r['numero'])] for r in rows('pedrea_2024_2025.csv')],
    'emision': {r['anio']: [int(n) for n in r['numeros'].split('|')] for r in rows('emision_oficial.csv')},
}
ajuste = ROOT / 'data' / 'ajuste.json'
if ajuste.exists():
    data['ajuste'] = json.loads(ajuste.read_text(encoding='utf-8'))
tpl = (ROOT / 'src' / 'index.html').read_text(encoding='utf-8')
out = (tpl.replace('/*DATA*/', 'const DATA = ' + json.dumps(data, separators=(',', ':')) + ';')
          .replace('/*ENGINE*/', (ROOT / 'src' / 'engine.js').read_text(encoding='utf-8'))
          .replace('/*APP*/', (ROOT / 'src' / 'app.js').read_text(encoding='utf-8')))
(ROOT / 'index.html').write_text(out, encoding='utf-8')
print(f'index.html generado ({len(out) // 1024} KB)')
