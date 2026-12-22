/* Un solo reloj para descansos, isométricos e intervalos. Se calcula con la hora real y no sumando
   ticks: con la pantalla apagada el navegador frena los temporizadores y la cuenta se quedaría corta. */
(function (r) {
  'use strict';
  let fases = [], i = 0, fin = 0, tic = null, crono = 0, ult = -1, ctx = null, wake = null, pinta = () => {}, conf = () => ({ sonido: true });
  const ahora = () => Date.now();
  // iOS solo deja sonar si el audio se crea dentro de un toque: arranca() siempre viene de un botón.
  function audio() { if (!conf().sonido) return; try { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; } }
  function pita(hz, ms) { if (!ctx || !conf().sonido) return; try { const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.frequency.value = hz; g.gain.setValueAtTime(.25, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + ms / 1000); } catch (e) { /* sin sonido */ } }
  const vibra = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* no hay */ } };
  async function despierta() { try { if (navigator.wakeLock && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); if (!tic) duerme(); } } catch (e) { wake = null; } }
  function duerme() { if (wake) { wake.release().catch(() => {}); wake = null; } }
  function vista() {
    if (crono) { const s = Math.floor((ahora() - crono) / 1000); return { tipo: 'crono', txt: 'Cronómetro', seg: s, total: 0 }; }
    if (!fases.length) return null;
    return { ...fases[i], seg: Math.max(0, Math.ceil((fin - ahora()) / 1000)), sig: fases[i + 1] && fases[i + 1].txt };
  }
  function paso() {
    if (!crono) {
      let salto = false;
      while (fases.length && ahora() >= fin) { if (i + 1 < fases.length) { i++; fin += fases[i].seg * 1000; salto = true; } else { const u = fases[i]; para(); pita(880, 700); vibra([200, 100, 200]); if (u.alAcabar) u.alAcabar(); return; } }
      const s = Math.ceil((fin - ahora()) / 1000);
      if (salto) { pita(fases[i].tipo === 'trabajo' ? 1040 : 660, 450); vibra(200); ult = s; } else if (s !== ult) { ult = s; if (s <= 3 && s > 0) pita(520, 120); }
    }
    pinta(vista());
  }
  function para() { clearInterval(tic); tic = null; fases = []; crono = 0; duerme(); pinta(null); }
  function arranca(f) { para(); audio(); fases = f; i = 0; fin = ahora() + f[0].seg * 1000; ult = -1; tic = setInterval(paso, 200); despierta(); paso(); }
  r.RELOJ = {
    conecta(p, c) { pinta = p; conf = c; },
    descanso(s) { arranca([{ tipo: 'descanso', txt: 'Descanso', seg: s }]); },
    trabajo(t, nombre, alAcabar) {
      const f = [{ tipo: 'prep', txt: 'Prepárate', seg: 5 }];
      for (let v = 1; v <= t.veces; v++) for (let l = 1; l <= t.lados; l++) {
        f.push({ tipo: 'trabajo', txt: nombre + (t.lados > 1 ? (l === 1 ? ': derecho' : ': izquierdo') : t.veces > 1 ? ` (${v} de ${t.veces})` : ''), seg: t.seg });
        if (!(v === t.veces && l === t.lados)) f.push({ tipo: 'descanso', txt: t.lados > 1 ? 'Cambia de lado' : 'Descansa', seg: t.desc || 5 });
      }
      f[f.length - 1].alAcabar = alAcabar; arranca(f);
    },
    crono() { para(); audio(); crono = ahora(); tic = setInterval(paso, 200); despierta(); paso(); },
    mas(s) { if (fases.length) { fin += s * 1000; paso(); } },
    para, activo: () => !!tic, vista
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && tic) { despierta(); paso(); } });
})(window);
