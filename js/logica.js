/* Lógica sin pantalla: calendario, tiempos y registro. Se prueba desde Node (_fuentes/probar-logica.js). */
(function (r) {
  'use strict';
  // Las fechas son textos AAAA-MM-DD y se operan en UTC a mediodía: con new Date(local) el
  // cambio de hora de marzo repetía o se saltaba un día.
  const aD = s => new Date(s + 'T12:00:00Z');
  const aS = d => d.toISOString().slice(0, 10);
  const suma = (s, n) => { const d = aD(s); d.setUTCDate(d.getUTCDate() + n); return aS(d); };
  const dia = s => aD(s).getUTCDay();                    // 0 domingo … 6 sábado
  const esFecha = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && !isNaN(aD(s)) && aS(aD(s)) === s;
  const hoyLocal = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

  const INICIO = '2027-01-11', ULTIMA = { id: 'c44', f: '2026-12-15' };
  const nuevo = () => ({ v: 1, inicio: INICIO, dias: [1, 2, 3, 4], hechas: {}, cuenta: {}, reg: {}, saltos: [], pausas: [], sonido: true, auto: true, descanso: 60 });

  /* Lo que venga de una copia o de un almacén viejo se filtra campo a campo: un JSON a medias no puede romper la web. */
  function sanear(o, P) {
    const n = nuevo(); if (!o || typeof o !== 'object') return n;
    const ids = new Set(P.ses.map(s => s.id)), obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    const txt = (x, m) => typeof x === 'string' ? x.slice(0, m) : '';
    const nivel = x => Number.isInteger(x) && x >= 0 && x <= 10 ? x : null;
    if (esFecha(o.inicio)) n.inicio = o.inicio;
    if (Array.isArray(o.dias)) { const d = [...new Set(o.dias.filter(x => Number.isInteger(x) && x >= 0 && x <= 6))].sort(); if (d.length) n.dias = d; }
    for (const [k, v] of Object.entries(obj(o.hechas))) if (ids.has(k) && v && esFecha(v.f)) n.hechas[k] = { f: v.f, h: nivel(v.h), e: nivel(v.e), d: nivel(v.d), n: txt(v.n, 1000) };
    for (const [k, v] of Object.entries(obj(o.cuenta))) if (ids.has(k)) { const c = {}; for (const [a, b] of Object.entries(obj(v))) if (/^[gi][\d.]+$/.test(a) && Number.isInteger(b) && b > 0 && b < 100) c[a] = b; if (Object.keys(c).length) n.cuenta[k] = c; }
    for (const [k, v] of Object.entries(obj(o.reg))) if (ids.has(k)) { const c = {}; for (const [a, b] of Object.entries(obj(v))) if (/^\d+\.\d+$/.test(a) && b && txt(b.v, 120) && esFecha(b.f)) c[a] = { v: txt(b.v, 120), f: b.f }; if (Object.keys(c).length) n.reg[k] = c; }
    if (Array.isArray(o.saltos)) n.saltos = o.saltos.filter(esFecha);
    if (Array.isArray(o.pausas)) n.pausas = o.pausas.filter(p => Array.isArray(p) && esFecha(p[0]) && esFecha(p[1]) && p[0] <= p[1]).map(p => [p[0], p[1]]);
    if (typeof o.sonido === 'boolean') n.sonido = o.sonido;
    if (typeof o.auto === 'boolean') n.auto = o.auto;
    if ([30, 45, 60, 90, 120, 180].includes(o.descanso)) n.descanso = o.descanso;
    return n;
  }

  const enCola = s => s.fase !== 'arch' && s.fase !== 'recu';

  /* El calendario no guarda fechas futuras: las calcula. Lo hecho queda en su día y lo pendiente se
     reparte en orden desde hoy. Por eso un día perdido no hay que «recolocarlo»: al llegar mañana,
     la misma sesión sigue siendo la primera de la cola y las demás van detrás. */
  function plan(P, est, hoy) {
    const porDia = {}, porId = {};
    const pon = (f, id, hecha) => { (porDia[f] = porDia[f] || []).push({ id, hecha }); porId[id] = { f, hecha }; };
    if (!est.hechas[ULTIMA.id]) pon(ULTIMA.f, ULTIMA.id, true);
    let hoyLleno = false;
    for (const s of P.ses) { const h = est.hechas[s.id]; if (h) { pon(h.f, s.id, true); if (h.f === hoy && enCola(s)) hoyLleno = true; } }
    const cola = P.ses.filter(s => enCola(s) && !est.hechas[s.id]);
    let f = hoy > est.inicio ? hoy : est.inicio; if (hoyLleno && f === hoy) f = suma(f, 1);
    const libre = x => !est.dias.includes(dia(x)) || est.saltos.includes(x) || est.pausas.some(p => x >= p[0] && x <= p[1]);
    let guarda = 0;
    for (const s of cola) { while (libre(f) && guarda++ < 4000) f = suma(f, 1); pon(f, s.id, false); f = suma(f, 1); }
    return { porDia, porId, cola: cola.map(s => s.id), fin: cola.length ? porId[cola[cola.length - 1].id].f : null };
  }

  /* Segundos de trabajo escritos en la dosis, o null si el ejercicio va por repeticiones. */
  function tiempo(d) {
    d = d.replace(/[”″]/g, '"').replace(/[’′]/g, "'");
    let m = d.match(/(\d+)" ON y (\d+)" de descanso/);
    if (m) return { seg: +m[1], desc: +m[2], veces: +(d.match(/^(\d+) serie/) || [0, 1])[1], lados: 1 };
    const lados = /por lado|\d" ?\+ ?\d+"/.test(d) ? 2 : 1;
    const c = d.replace(/^\d+ series?( por lado| por pierna)? · /, '');
    const u = x => x === '"' ? 1 : 60;
    if (/^1' o por|^1 min o por/.test(c)) return { seg: 60, lados, veces: 1 };
    m = c.match(/^5 de (\d+)"/); if (m) return { seg: +m[1], lados: 1, veces: 5, desc: 5 };
    m = c.match(/^(\d+)"? a (\d+) ?("|'|min)/); if (m) return { seg: +m[2] * u(m[3]), lados, veces: 1 };
    m = c.match(/^(?:acumula )?(\d+) ?("|'|min)/); if (m) return { seg: +m[1] * u(m[2]), lados, veces: 1 };
    m = c.match(/máx\. tiempo, hasta (\d+)"/); if (m) return { seg: +m[1], lados, veces: 1 };
    return null;
  }
  const series = d => { const m = d.match(/^(\d+) (serie|intento)/); return m ? +m[1] : 1; };

  /* Unidades que se cuentan en una sesión: una superserie entera (rondas) o un ejercicio suelto (series). */
  function unidades(s) {
    const U = [];
    s.b.forEach((b, bi) => {
      let g = 0; const una = /escoge/i.test(b.t);
      b.i.forEach((e, i) => {
        if (e.g) { if (e.g !== g) { U.push({ k: 'g' + e.g, tot: e.r, b: bi, una, its: [i] }); g = e.g; } else U[U.length - 1].its.push(i); }
        else { g = 0; U.push({ k: `i${bi}.${i}`, tot: series(e.d + (e.x || '')), b: bi, una, its: [i] }); }
      });
    });
    return U;
  }
  /* En los bloques «escoge una» basta con completar una opción. */
  function avance(s, cuenta) {
    const c = cuenta || {}, U = unidades(s), grupos = {}; let tot = 0, ok = 0;
    for (const u of U) { const lleno = (c[u.k] || 0) >= u.tot; if (u.una) grupos[u.b] = grupos[u.b] || lleno; else { tot++; if (lleno) ok++; } }
    for (const v of Object.values(grupos)) { tot++; if (v) ok++; }
    return { tot, ok };
  }
  /* Último apunte de un ejercicio en otra sesión. */
  function anterior(P, est, idSes, ej) {
    let mejor = null;
    for (const s of P.ses) { if (s.id === idSes || !est.reg[s.id]) continue;
      for (const [k, v] of Object.entries(est.reg[s.id])) { const [b, i] = k.split('.'); const e = s.b[b] && s.b[b].i[i]; if (e && e.e === ej && (!mejor || v.f >= mejor.f)) mejor = v; } }
    return mejor;
  }
  const semaforo = h => h == null ? null : h <= 2 ? 'verde' : h <= 4 ? 'ambar' : 'rojo';
  const L = { suma, dia, esFecha, hoyLocal, INICIO, ULTIMA, nuevo, sanear, plan, tiempo, series, unidades, avance, anterior, semaforo, enCola };
  r.LOGICA = L; if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
