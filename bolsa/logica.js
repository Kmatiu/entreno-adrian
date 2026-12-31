/* Las cuentas de El Parqué, sin pantalla: comisiones, tasa, impuestos, listas y cartera de prueba. */
const Logica = (() => {
  /* Tarifas para acciones de la Bolsa española, leídas en la web de cada uno el 28-12-2026 */
  const BROKERS = [
    { id: 'degiro', n: 'DEGIRO', fijo: 2, pct: 0, min: 0, max: 0, tarifa: '1 € de comisión + 1 € de tramitación', custodia: 'Sin custodia ni inactividad', quien: 'Banco alemán (flatexDEGIRO). Lo supervisa BaFin, en Alemania.', bueno: 'Precio fijo: se nota al comprar cantidades medianas o grandes.', ojo: 'Es extranjero: mira qué tendrás que declarar tú. Fuera de Madrid puede cobrar conectividad y cambio de divisa.', web: 'https://www.degiro.es/tarifas' },
    { id: 'xtb', n: 'XTB', fijo: 0, pct: 0, min: 0, max: 0, tarifa: '0 € hasta 100.000 € al mes; después, 0,2 % con mínimo de 10 €', custodia: 'Consulta la custodia en carteras grandes', quien: 'Grupo polaco con sucursal en España.', bueno: 'Lo más barato para empezar con poco dinero.', ojo: 'En la misma app hay CFD, con los que la mayoría pierde dinero. No son acciones: comprueba siempre qué estás comprando.', web: 'https://www.xtb.com/es/acciones' },
    { id: 'myinvestor', n: 'MyInvestor', fijo: 0, pct: 0.12, min: 3, max: 25, tarifa: '0,12 %, mínimo 3 € y máximo 25 €', custodia: 'Sin custodia ni mantenimiento', quien: 'Banco español. Lo supervisan el Banco de España y la CNMV.', bueno: 'Informa a Hacienda por ti y también tiene fondos y planes.', ojo: 'Con compras pequeñas, el mínimo de 3 € pesa mucho.', web: 'https://myinvestor.es/inversion/broker/' },
    { id: 'ing', n: 'ING Broker Naranja', fijo: 3, pct: 0.1, min: 0, max: 0, tarifa: '3 € + 0,10 % (la mitad desde 15 operaciones al trimestre)', custodia: 'Gratis con una operación al trimestre; si no, 4,84 € por valor y trimestre', quien: 'Banco neerlandés con sucursal en España.', bueno: 'Cómodo si ya eres cliente: todo en la misma app del banco.', ojo: 'Si compras y te olvidas, la custodia va sumando.', web: 'https://www.ing.es/broker-naranja/tarifas' },
    { id: 'ibkr', n: 'Interactive Brokers', fijo: 0, pct: 0.05, min: 3, max: 0, tarifa: '0,05 % con mínimo de 3 €', custodia: 'Sin custodia', quien: 'Grupo estadounidense; en Europa opera desde Irlanda.', bueno: 'Mercados de casi todo el mundo y herramientas muy completas.', ojo: 'Pensado para quien ya sabe: al principio abruma. Es extranjero: mira qué tendrás que declarar tú.', web: 'https://www.interactivebrokers.ie/es/pricing/commissions-stocks-europe.php' }
  ];
  const cent = (x) => Math.round((x + Number.EPSILON) * 100) / 100, broker = (id) => BROKERS.find(b => b.id === id) || BROKERS[0];
  function comision(id, importe) { const b = broker(id); if (!(importe > 0)) return 0; if (id === 'xtb' && importe > 100000) return cent(Math.max(10, (importe - 100000) * 0.002)); let c = b.fijo + importe * b.pct / 100; if (b.min) c = Math.max(b.min, c); if (b.max) c = Math.min(b.max, c); return cent(c); }
  const TASA = 0.2, tasa = (paga, importe) => paga ? cent(importe * TASA / 100) : 0;
  /* Base del ahorro del IRPF, 2026 (territorio común) */
  const TRAMOS = [[6000, 19], [50000, 21], [200000, 23], [300000, 27], [Infinity, 30]];
  function impuesto(g) { let t = 0, d = 0; for (const [h, p] of TRAMOS) { if (g <= d) break; t += (Math.min(g, h) - d) * p / 100; d = h; } return cent(t); }
  /* Una compra y su venta. La comisión y la tasa encarecen la compra; la de vender resta de lo cobrado */
  function operacion(o) {
    const compra = o.n * o.compra, venta = o.n * o.venta, c1 = comision(o.broker, compra), c2 = comision(o.broker, venta), it = tasa(o.tasa, compra), gana = cent(venta - c2 - compra - c1 - it), imp = gana > 0 ? impuesto(gana) : 0;
    let lo = o.compra, hi = o.compra * 3 + 100; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, v = o.n * m; if (v - comision(o.broker, v) - compra - c1 - it >= 0) hi = m; else lo = m; }
    return { pagas: cent(compra + c1 + it), c1, c2, tasa: it, gana, imp, neto: cent(gana - imp), empate: hi };
  }
  /* ---------- Listas ---------- cada una dice con qué criterio ordena y su pega */
  const hoy = (v) => (v.p / v.ant - 1) * 100, dividendo = (v) => v.div / v.p * 100, sobreMin = (v) => v.max > v.min ? (v.p - v.min) / (v.max - v.min) * 100 : 50;
  const LISTAS = [
    { id: 'suben', n: 'Suben hoy', f: hoy, baja: 1, u: '%', signo: 1, que: 'Las que más suben hoy.', ojo: 'Lo que ha subido hoy no dice nada de mañana. Mira en Noticias por qué se mueve.' },
    { id: 'bajan', n: 'Bajan hoy', f: hoy, baja: 0, u: '%', signo: 1, que: 'Las que más bajan hoy.', ojo: 'Que haya bajado no significa que esté barata: puede seguir bajando.' },
    { id: 'ano', n: 'Mejor año', f: v => v.a1, baja: 1, u: '%', signo: 1, que: 'Las que más han subido en los últimos doce meses, sin contar dividendos.', ojo: 'Comprar lo que ya ha subido mucho es fácil; acertar cuándo se para, no.' },
    { id: 'calma', n: 'Más tranquilas', f: v => v.vol, baja: 0, u: '%', signo: 0, que: 'Las que menos se mueven de un día a otro (volatilidad del último año).', ojo: 'Moverse poco no es lo mismo que no perder: también pueden caer.' },
    { id: 'dividendo', n: 'Más dividendo', f: dividendo, baja: 1, u: '%', signo: 0, que: 'Lo repartido en el último año, sobre el precio de ahora.', ojo: 'Es lo que ya pagaron, no una promesa. A veces sale alto porque la acción se ha hundido o por un pago que no se repetirá.' },
    { id: 'suelo', n: 'Cerca de mínimos', f: sobreMin, baja: 0, u: '%', signo: 0, que: 'Las que están más cerca de su precio más bajo del año (0 % es el mínimo; 100 %, el máximo).', ojo: 'Suele haber un motivo. Entérate de cuál es antes de pensar que es una ganga.' }
  ];
  function ordena(id, V, E) { const L = LISTAS.find(l => l.id === id); return E.filter(e => V[e.s] && Number.isFinite(L.f(V[e.s]))).map(e => ({ e, x: L.f(V[e.s]) })).filter(r => id !== 'dividendo' || r.x > 0).sort((a, b) => L.baja ? b.x - a.x : a.x - b.x); }
  /* ---------- Buscador ---------- sin tildes ni mayúsculas; primero las que empiezan por lo escrito.
     Mira también las otras palabras de cada una: «Zara» lleva a Inditex */
  const llano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  function busca(t, E) {
    const q = llano(t); if (!q) return [];
    const nota = (e) => { const n = llano(e.n), o = [e.s, ...e.busca.split('|')].map(llano); return n.startsWith(q) || o[0] === q ? 0 : o.some(x => x.startsWith(q)) ? 1 : n.split(/[^a-z0-9]+/).some(x => x.startsWith(q)) ? 2 : q.length > 2 && (n.includes(q) || o.some(x => x.includes(q)) || llano(e.sector).startsWith(q)) ? 3 : 9; };
    return E.map((e, i) => [nota(e), i, e]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
  }
  /* Muchas pequeñas pasan días sin una sola compra: su último cambio no es de hoy. Entre la apertura y el cierre hay menos de 9 horas */
  const parada = (v, ibex) => !!(ibex && v.t && ibex.t - v.t > 12 * 3600);
  /* ---------- Cartera de prueba ---------- */
  const INICIO = 10000, nueva = () => ({ efectivo: INICIO, pos: {}, mov: [] });
  function sanea(c) { const n = nueva(); if (!c || typeof c !== 'object' || !(c.efectivo >= 0)) return n; n.efectivo = +c.efectivo; for (const s in c.pos || {}) { const q = c.pos[s]; if (q && Number.isInteger(q.n) && q.n > 0 && q.coste >= 0) n.pos[s] = { n: q.n, coste: +q.coste }; } if (Array.isArray(c.mov)) n.mov = c.mov.filter(m => m && typeof m.s === 'string' && Number.isFinite(m.n) && Number.isFinite(m.p)).slice(0, 200); return n; }
  function compra(c, s, n, p, id, paga, t) { if (!Number.isInteger(n) || n < 1) return 'Pon un número entero de acciones.'; if (!(p > 0)) return 'No hay precio de esa empresa.'; const imp = n * p, total = cent(imp + comision(id, imp) + tasa(paga, imp)); if (total > c.efectivo + 1e-9) return 'No te llega: cuesta ' + total.toLocaleString('es-ES') + ' € con los gastos.'; c.efectivo = cent(c.efectivo - total); const q = c.pos[s] || { n: 0, coste: 0 }; c.pos[s] = { n: q.n + n, coste: cent(q.coste + total) }; c.mov.unshift({ s, n, p, t }); return ''; }
  function vende(c, s, n, p, id, t) { const q = c.pos[s]; if (!q || !Number.isInteger(n) || n < 1 || n > q.n) return 'Tienes ' + (q ? q.n : 0) + '.'; if (!(p > 0)) return 'No hay precio de esa empresa.'; const cobra = cent(n * p - comision(id, n * p)), coste = n === q.n ? q.coste : cent(q.coste * n / q.n); c.efectivo = cent(c.efectivo + cobra); if (n === q.n) delete c.pos[s]; else c.pos[s] = { n: q.n - n, coste: cent(q.coste - coste) }; c.mov.unshift({ s, n: -n, p, t, g: cent(cobra - coste) }); return ''; }
  function valor(c, V) { let v = c.efectivo; for (const s in c.pos) v += V[s] ? c.pos[s].n * V[s].p : c.pos[s].coste; return cent(v); }
  /* ---------- Horario ---------- de lunes a viernes, de 9:00 a 17:35 en Madrid */
  const FIESTAS = ['01-01', '05-01', '12-25', '12-26', '2027-03-26', '2027-03-29', '2028-04-14', '2028-04-17'], MEDIAS = ['12-24', '12-31'];
  function abierta(ms) { const o = {}; for (const x of new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(ms)) o[x.type] = x.value; const md = o.month + '-' + o.day, h = +o.hour * 60 + +o.minute; return !['Sat', 'Sun'].includes(o.weekday) && !FIESTAS.includes(md) && !FIESTAS.includes(o.year + '-' + md) && h >= 540 && h < (MEDIAS.includes(md) ? 840 : 1055); }
  return { BROKERS, broker, comision, tasa, impuesto, operacion, LISTAS, ordena, busca, parada, hoy, dividendo, sobreMin, INICIO, nueva, sanea, compra, vende, valor, abierta, TRAMOS };
})();
if (typeof module === 'object' && module.exports) module.exports = Logica;
