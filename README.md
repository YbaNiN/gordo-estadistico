# El Gordo por estadística

Un juego serio: un programa que elige un número para la **Lotería de Navidad** usando estadística de verdad y que, a la vez, se pone a prueba a sí mismo para comprobar si sirve para algo.

Es una sola página web (`index.html`), sin servidor ni dependencias. Se abre con doble clic o se publica gratis con GitHub Pages.

## Qué hace

| Pestaña | Para qué sirve |
| --- | --- |
| **Sacar el número** | Cinco bolas de boj giran y se paran en el número que el modelo puntúa más alto. Tiene tres estilos: azar puro, equilibrado y rachas. |
| **Por qué este número** | Explica en lenguaje llano qué datos han pesado en la elección. |
| **Para cobrar algo** | Desglosa el 14,0 % de opciones de cobrar algo con un décimo (reintegro, terminaciones, pedrea, centenas…), propone el número con más opciones según el modelo y comprueba si la pedrea de un año predice la del siguiente. |
| **Comprobar mi número** | Dice qué puesto ocupa cualquier número entre los 100.000 y cuánto habría ganado jugándolo cada año desde 2011, con los premios reales. |
| **Sacarle partido** | El veredicto del modelo experto: la probabilidad de que el bombo sea justo, el modelo que mejor predice en validación cruzada y consejos con números (terminaciones, recargos, impuestos y criterio de Kelly). |
| **Varios décimos** | Reparte N décimos para cubrir más premios y lo compara, simulando el sorteo completo con la tabla oficial de 2026, con comprar N décimos del mismo número o números al azar. |
| **¿Funciona de verdad?** | Backtesting: para cada año desde 1900 el modelo solo ve los sorteos anteriores y tiene que puntuar lo que salió. También comprueba en otros premios las "rachas" que se ven en los Gordos. |
| **Para curiosos** | 14 pruebas estadísticas con corrección de Holm, simulación Monte Carlo, ajustes del modelo y todos los datos. |

## Resultado (spoiler)

**Modelo experto.** Para cada cifra, un factor de Bayes compara "bombo justo" con "sesgo de al menos un 10 %":

| Datos usados | Seguridad de que el bombo es justo (cifra más dudosa) |
| --- | --- |
| Solo los 215 Gordos | 21,8 % |
| Gordos y premios grandes | 57,7 % |
| Gordos, premios grandes y pedrea | 99,8 % |

En validación cruzada temporal (3.782 números de 2011 a 2025, cada año predicho solo con los anteriores), ningún modelo supera al azar. El experto con memoria de 10 años empata (−0,01 %, z = −0,4), el Bayes empírico simple pierde de forma significativa (−0,35 %, z = −3,3) y el estilo "Rachas" pierde un 66 %. Entre las pedreas de 2024 y 2025 se repiten 31 números, frente a 32,6 esperados, así que no hay bolas "pesadas".

**Dinero.** Contando Hacienda (20 % de lo que pase de 40.000 € por décimo), un décimo de 20 € devuelve de media 13,09 €, un 65,5 %. Para no perder dinero, un número necesitaría un 53 % de ventaja.

En 307 predicciones reales (127 Gordos desde 1900 y 180 premios grandes desde 2011), el modelo **no acierta más que el azar**: 34 reintegros acertados frente a ~31 esperados, con p = 0,90. Las rachas famosas, como que el 5 es el reintegro que más se repite o la racha reciente de los números del 70.000, tampoco se repiten en los otros premios. El bombo no tiene memoria.

Con la pedrea completa de 2024 y 2025 (3.587 números), el bombo pasa todas las pruebas de uniformidad (todas las p > 0,37). El 10 % de números favoritos del modelo recogió 177 y 174 de los números extraídos, cuando por azar se esperaban 181. El mejor número "para cobrar algo" tiene un 14,05 %, frente al 14,01 % de cualquier otro.

Donde la estadística sí ayuda es en **repartir los décimos**. Con 10 décimos de terminaciones distintas se cobra algo el 100 % de las veces, frente al 14 % si los 10 son del mismo número. La media es la misma en ambos casos, 14 € por décimo de 20 €.

## Cómo funciona el motor (`src/engine.js`)

1. **Datos** (`data/`): los 215 Gordos desde 1812, los 13 premios grandes de cada año entre 2011 y 2025, la pedrea completa de 2024 y 2025 (1.794 números por año) y la emisión oficial de números de cada año (de 12.000 en 1832 a 100.000 hoy). Todos los números salen del mismo bombo, así que todos informan sobre si alguna bola sale más.
2. **Exposición**: cada sorteo se pondera por cuántos números había en juego. Sin esto, las cifras altas parecen "gafadas" cuando simplemente no existían.
3. **Bayes empírico Gamma-Poisson** por cada posición de cifra: los propios datos deciden cuánto alejarse del 10 % uniforme.
4. **Dirichlet jerárquica** para las terminaciones de 2 y 3 cifras, centrada en el producto de las cifras sueltas.
5. **Promedio bayesiano de modelos**: un factor de Bayes por pieza (prior log-uniforme de la concentración en [1, 100], es decir, sesgos de entre el 10 % y el 100 %) mezcla "bombo justo" y "bombo sesgado" según su probabilidad a posteriori.
6. **Memoria elegida por validación cruzada** (`scripts/tune.js`): los años pesan con una semivida de 10 años, que es la opción con mejor puntuación logarítmica fuera de muestra.
7. **Probabilidad de los 100.000 números**, a partir de la cual se elige el máximo o se muestrea.
8. **Validación**: backtesting walk-forward, réplica fuera de muestra, pruebas χ², Kolmogorov-Smirnov, rachas de Wald-Wolfowitz, autocorrelación y 20.000 historias simuladas.
9. **Premios reales**: aplica la tabla oficial (pedrea, aproximaciones, centenas, terminaciones y reintegro), comprobada para que reparta exactamente 14 € de media por décimo.

## Uso

```bash
node scripts/tune.js       # validación cruzada de modelos -> data/ajuste.json
python3 scripts/build.py   # junta src/ y data/ en index.html
node scripts/test.js       # pruebas del motor (datos, premios, modelo, cartera, backtest)
```

Para actualizar después del sorteo, añade el nuevo Gordo a `data/gordos_1812_2025.csv`, los 13 premios a `data/premios_mayores_2011_2025.csv` y la pedrea a `data/pedrea_2024_2025.csv`, y vuelve a construir.

### Publicarlo en GitHub Pages

Settings → Pages → *Deploy from a branch* → rama `main`, carpeta `/ (root)`. La página quedará en `https://<usuario>.github.io/<repositorio>/`.

## Fuentes

- Gordos 1812–2021: [The Objective](https://theobjective.com/loterias/loteria-navidad/2022-12-01/premios-loteria-navidad/), con el de 1969 corregido a 59536. Gordos de 2022 a 2025: prensa nacional.
- Premios grandes 2011–2025 y pedrea 2024–2025: [Lotocrack](https://lotocrack.com/historico-de-resultados/loteria-de-navidad/resultados-2025/).
- Emisión por año y programa de premios: [dossier oficial de SELAE, Navidad 2026](https://www.loteriasyapuestas.es/f/loterias/documentos/Loter%C3%ADa%20Nacional/Dossier%20de%20prensa/DOSSIER-NAVIDAD-2026.pdf).

Falta el segundo Gordo de 1837, que no aparece en las fuentes consultadas. En la pedrea de 2025 la fuente repite un número (78687), así que quedan 1.793.

## Aviso

Es un juego. Ninguna estadística cambia la probabilidad de un sorteo justo: cualquier número tiene 1 entre 100.000. Juega con responsabilidad.
