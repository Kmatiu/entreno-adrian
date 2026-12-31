/* Recoge una vez y, si la Bolsa está abierta, sigue recogiendo cada diez minutos hasta que cierra.
   node sigue.cjs <carpeta>
   Por qué no basta con el horario de GitHub: se pidieron recogidas cada 15 minutos y a finales de
   2026 solo llegaban 2 o 3 al día, con horas de retraso y ninguna por la mañana. Así basta con que
   llegue UNA: si llega antes de abrir, espera; si se le acaba el tiempo, pide el relevo. */
'use strict';
const { execFileSync } = require('child_process'), fs = require('fs'), path = require('path'), Logica = require('../../bolsa/logica.js');
const MIN = 60000, CADA = 10 * MIN, ESPERA = 240, TURNO = 330 * MIN; // GitHub corta cada trabajo a las 6 horas
/* Media hora más tras el cierre: los precios llegan 15 minutos tarde y la subasta acaba a las 17:35 */
const toca = (ms) => Logica.abierta(ms) || Logica.abierta(ms - 30 * MIN);
/* Minutos hasta que abra, o null si falta demasiado para tener una máquina esperando */
function falta(ms) { for (let i = 0; i <= ESPERA; i++) if (Logica.abierta(ms + i * MIN)) return i; return null; }
/* Devuelve cuántas han salido bien y si hace falta otro turno */
async function turno({ ahora, duerme, recoge }) {
  const fin = ahora() + TURNO; let bien = 0, mal = 0;
  for (;;) {
    const t = ahora(); if (await recoge()) bien++; else mal++;
    const f = ahora(); let hasta;
    if (toca(f)) hasta = Math.max(f, t + CADA); else { const m = falta(f); if (m === null) return { bien, mal, sigue: false }; hasta = f + m * MIN; }
    if (hasta >= fin) { await duerme(Math.max(0, fin - f)); return { bien, mal, sigue: true }; }
    await duerme(hasta - f); if (!toca(ahora()) && falta(ahora()) === null) return { bien, mal, sigue: false };
  }
}
async function main() {
  const dst = path.resolve(process.argv[2] || '.'), git = (...a) => execFileSync('git', a, { cwd: dst, stdio: ['ignore', 'ignore', 'inherit'], timeout: 60000 });
  const recoge = () => {
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'recoge.cjs'), dst], { stdio: 'inherit', timeout: 5 * MIN });
      /* La rama «datos» se rehace entera cada vez: siempre un solo commit */
      fs.rmSync(path.join(dst, '.git'), { recursive: true, force: true }); git('init', '-q', '-b', 'datos', '.'); git('add', 'bolsa.json', 'noticias.json');
      git('-c', 'user.name=datos', '-c', 'user.email=actions@users.noreply.github.com', 'commit', '-q', '-m', 'Datos de la bolsa');
      git('push', '-q', '--force', process.env.DESTINO, 'datos'); return true;
    } catch (e) { console.log('Esta no ha salido (código ' + e.status + '); se prueba en la siguiente'); return false; } // sin e.message: lleva el comando, y el comando la llave
  };
  const r = await turno({ ahora: Date.now, duerme: (ms) => { if (ms > 0) console.log('Hasta las ' + new Date(Date.now() + ms).toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid' })); return new Promise(ok => setTimeout(ok, ms)); }, recoge });
  console.log(r.bien + ' recogidas bien y ' + r.mal + ' mal' + (r.sigue ? '; sigue otro turno' : ''));
  if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, 'sigue=' + (r.sigue ? 'si' : 'no') + '\n');
  if (!r.bien && !r.sigue) process.exit(1);
}
module.exports = { turno, toca, falta }; if (require.main === module) main();
