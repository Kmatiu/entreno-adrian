/* Pantallas. Todo el estado está en `E`; pinta() redibuja la vista según el hash. */
(function () {
  'use strict';
  const P = window.PROGRAMA, L = window.LOGICA, R = window.RELOJ, $ = s => document.querySelector(s);
  const CLAVE = 'entrenoAdrian', app = $('#app'), porId = Object.fromEntries(P.ses.map(s => [s.id, s]));
  const TIPOS = { hombro: 'Hombro y escápula', tiron: 'Tirón y colgado', overhead: 'Overhead y snatch', anillas: 'Anillas y arch', fuerza: 'Fuerza', pino: 'Pino', test: 'Test', recu: 'Recuperación' };
  const FASES = [
    ['orig', 'Lo que te queda de la programación', 'Las sesiones de tus capturas que aún no has hecho, en su orden.'],
    ['puente', 'Tests de partida', 'Tres sesiones para saber de dónde sales antes de la ampliación.'],
    ['m1', 'Mes 1: base', 'Isométricos, dominada al pecho, la forma del butterfly en lento y mucho manguito. La semana 4 decide si vuelve el kipping.'],
    ['m2', 'Mes 2: fuerza', 'Más carga, primeros pasos en pino y kipping en dosis pequeñas. La semana 8 decide si empiezas con el butterfly.'],
    ['m3', 'Mes 3: a por ellos', 'Handstand walk, muscle up, butterfly, chest to bar butterfly y snatch. La semana 12 repite los tests.'],
    ['recu', 'Bloque de recuperación', 'Las sesiones de cuando no podías usar la mano. No entran en el calendario; ábrelas si te hacen falta.'],
    ['arch', 'Archivo: lo ya entrenado', 'Las 44 sesiones hechas hasta el 15 de diciembre. Puedes consultarlas o repetirlas.']];
  const DS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fecha = (f, anio) => `${DS[L.dia(f)]} ${+f.slice(8)} de ${MS[+f.slice(5, 7) - 1]}${anio ? ' de ' + f.slice(0, 4) : ''}`;
  const may = s => s[0].toUpperCase() + s.slice(1);

  /* --- estado: si el almacén falla (navegación privada) se sigue en memoria y se avisa --- */
  let E, enMemoria = false;
  function lee() { try { return JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { return null; } }
  function guarda() { try { localStorage.setItem(CLAVE, JSON.stringify(E)); enMemoria = false; } catch (e) { enMemoria = true; } }
  E = L.sanear(lee(), P);
  try { localStorage.setItem(CLAVE + '.p', '1'); localStorage.removeItem(CLAVE + '.p'); } catch (e) { enMemoria = true; }
  // Otra pestaña abierta con la misma web: se recoge lo suyo para no pisarlo al guardar.
  addEventListener('storage', e => { if (e.key === CLAVE) { E = L.sanear(lee(), P); if (!vista().startsWith('s/')) pinta(); } });

  let tAviso; const aviso = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('ve'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ve'), 3200); };
  let hoy = L.hoyLocal(), mes = null, abierto = null, form = null;
  const vista = () => location.hash.slice(1) || 'hoy';
  const dosis = e => esc(e.d) + (e.x ? `<span class="est">${esc(e.x)}</span>` : '');
  const nivelH = h => ({ verde: 'De 0 a 2: sigue con el plan.', ambar: '3 o 4: la próxima, menos peso o la alternativa, y sin kipping.', rojo: '5 o más: para ese ejercicio hoy. Si se repite o te despierta de noche, consúltalo con tu fisio.' })[L.semaforo(h)] || '';
  const niveles = (campo, v) => `<div class="niveles" role="group" aria-label="${campo === 'e' ? 'Esfuerzo' : 'Molestia'} de 0 a 10">${Array.from({ length: 11 }, (_, i) => `<button type="button" data-a="nivel" data-c="${campo}" data-v="${i}" aria-pressed="${v === i}">${i}</button>`).join('')}</div>`;

  /* --- Hoy --- */
  function vHoy() {
    const pl = L.plan(P, E, hoy), sig = pl.cola[0];
    const lunes = f => L.suma(f, -((L.dia(f) + 6) % 7));
    // Antes de empezar se enseña la primera semana del plan, no una semana vacía.
    const ini = lunes(sig && pl.porId[sig].f > L.suma(lunes(hoy), 6) && !Object.keys(E.hechas).length ? pl.porId[sig].f : hoy);
    const sem = []; for (let i = 0; i < 7; i++) { const f = L.suma(ini, i); (pl.porDia[f] || []).forEach(x => sem.push({ f, ...x })); }
    const discos = sem.map(x => { const s = porId[x.id]; return `<a class="disco t-${s.tipo} ${x.hecha ? 'ok' : ''} ${x.f === hoy ? 'hoy' : ''}" href="#s/${s.id}" aria-label="${fecha(x.f)}: ${esc(s.t)}${x.hecha ? ', hecha' : ''}"><span>${may(DS[L.dia(x.f)]).slice(0, 3)}</span><b>${+x.f.slice(8)}</b><span>${x.hecha ? 'hecha' : s.fase === 'recu' || s.fase === 'arch' ? 'extra' : 'n.º ' + s.n}</span></a>`; }).join('');
    let h = `<h1>${may(fecha(hoy))}</h1>`;
    h += `<div class="barra-sem"><div class="discos">${discos || '<span class="disco vacio"><span></span>sin sesiones<span></span></span>'}</div></div><p class="gris peq">${ini === lunes(hoy) ? 'Esta semana' : 'Tu primera semana, desde el ' + fecha(ini)}: ${sem.filter(x => x.hecha).length} de ${sem.length} hechas</p>`;
    const ult = Object.entries(E.hechas).filter(([, v]) => v.f < hoy && v.d == null && v.f >= L.suma(hoy, -3)).sort((a, b) => a[1].f < b[1].f ? 1 : -1)[0];
    if (ult) h += `<section class="caja"><h3>¿Cómo amaneció el hombro tras la sesión del ${DS[L.dia(ult[1].f)]}?</h3><p class="peq gris">0 es nada y 10 el peor dolor.</p><div data-dia="${ult[0]}">${niveles('d', null)}</div></section>`;
    if (!sig) return h + `<section class="proxima t-test"><h2>Has terminado el programa entero</h2><p>Compara los tests de la semana 12 con los de partida y decide el siguiente bloque.</p></section>`;
    const s = porId[sig], f = pl.porId[sig].f, a = L.avance(s, E.cuenta[sig]), dias = Math.round((new Date(f) - new Date(hoy)) / 864e5);
    h += `<section class="proxima t-${s.tipo}"><p>${f === hoy ? 'Te toca hoy' : dias === 1 ? 'Mañana' : may(fecha(f)) + (dias > 13 ? ', dentro de ' + dias + ' días' : '')}</p><h2>${esc(s.t)}</h2><p class="gris">${esc(s.o)}</p></section>`;
    h += `<ul class="lista-b">${s.b.map(b => `<li><span>${esc(b.t)}</span><span>${b.i.length} ${b.i.length === 1 ? 'ejercicio' : 'ejercicios'}</span></li>`).join('')}</ul>`;
    h += `<a class="bt lleno ancho" href="#s/${s.id}">${a.ok ? `Seguir la sesión (${a.ok} de ${a.tot})` : f === hoy ? 'Empezar la sesión' : 'Ver la sesión'}</a>`;
    if (f === hoy) h += `<button class="bt ancho" style="margin-top:10px" data-a="saltar">Hoy no puedo: pásala al siguiente día</button>`;
    else if (E.saltos.includes(hoy)) h += `<button class="bt ancho" style="margin-top:10px" data-a="dessaltar">Al final hoy sí puedo</button>`;
    if (enMemoria) h += `<p class="nota-v">Este navegador no deja guardar datos (¿navegación privada?). Lo que apuntes se perderá al cerrar.</p>`;
    return h;
  }

  /* --- Calendario --- */
  function vCal() {
    const pl = L.plan(P, E, hoy), fs = Object.keys(pl.porDia).sort(), min = fs[0].slice(0, 7), max = [fs[fs.length - 1], hoy].sort()[1].slice(0, 7);
    if (!mes) mes = (Object.keys(E.hechas).length || hoy >= E.inicio ? hoy : E.inicio).slice(0, 7);
    if (mes < min) mes = min; if (mes > max) mes = max;
    const p1 = mes + '-01', y = +mes.slice(0, 4), m = +mes.slice(5), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), off = (L.dia(p1) + 6) % 7;
    let c = ['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(d => `<span class="ds">${d}</span>`).join('') + '<span></span>'.repeat(off);
    for (let i = 1; i <= n; i++) {
      const f = mes + '-' + String(i).padStart(2, '0'), x = pl.porDia[f] || [], q = x[0], pau = E.pausas.some(p => f >= p[0] && f <= p[1]);
      if (q) { const s = porId[q.id]; c += `<a class="d ${f === hoy ? 'hoy' : ''}" href="#s/${q.id}" aria-label="${fecha(f)}: ${esc(s.t)}${q.hecha ? ', hecha' : ''}">${i}<span class="pl t-${s.tipo} ${q.hecha ? 'ok' : ''}">${s.fase === 'recu' ? 'R' : ''}${s.n}</span>${x.length > 1 ? '+' + (x.length - 1) : ''}</a>`; }
      else c += `<span class="d ${f === hoy ? 'hoy' : ''}">${i}${pau ? '<span class="pl pausa">pausa</span>' : ''}</span>`;
    }
    const tipos = [...new Set(P.ses.filter(L.enCola).map(s => s.tipo))];
    const varios = Object.keys(pl.porDia).filter(f => f.startsWith(mes) && pl.porDia[f].length > 1);
    return `<h1>Calendario</h1><div class="cab-mes"><button data-a="mes" data-v="-1" aria-label="Mes anterior" ${mes <= min ? 'disabled' : ''}>‹</button><h2>${may(MS[m - 1])} de ${y}</h2><button data-a="mes" data-v="1" aria-label="Mes siguiente" ${mes >= max ? 'disabled' : ''}>›</button></div>
      <div class="mes">${c}</div>
      ${varios.map(f => `<p class="peq sep">${may(fecha(f))}: ${pl.porDia[f].map(x => `<a href="#s/${x.id}">${esc(porId[x.id].t)}</a>`).join(', ')}</p>`).join('')}
      <ul class="leyenda">${tipos.map(t => `<li class="t-${t}"><i></i>${TIPOS[t]}</li>`).join('')}</ul>
      <p class="gris peq" style="margin-top:16px">Disco relleno: hecha. Disco hueco: pendiente. Si te saltas un día, esa sesión pasa sola al siguiente y las demás se mueven detrás.${pl.fin ? ` A este ritmo terminas el ${fecha(pl.fin, 1)}.` : ''}</p>`;
  }

  /* --- Programa --- */
  let fasesAb = new Set(['orig']);
  function vProg() {
    const pl = L.plan(P, E, hoy);
    const fila = s => { const h = E.hechas[s.id], q = pl.porId[s.id], hecha = h || s.fase === 'arch'; return `<a class="ses t-${s.tipo}" href="#s/${s.id}"><span class="pl ${hecha ? 'ok' : ''}">${s.fase === 'recu' ? 'R' : ''}${s.n}</span><span>${esc(s.t)}<small>${TIPOS[s.tipo]}</small></span><em>${q ? `${+q.f.slice(8)} ${MS[+q.f.slice(5, 7) - 1].slice(0, 3)}` : ''}</em></a>`; };
    const total = P.ses.filter(L.enCola).length, ok = P.ses.filter(s => L.enCola(s) && E.hechas[s.id]).length;
    return `<h1>Programa</h1><p class="gris" style="margin:8px 0 22px">${ok} de ${total} sesiones hechas desde enero.</p>` + FASES.map(([k, t, d]) => {
      const S = P.ses.filter(s => s.fase === k), hechas = S.filter(s => E.hechas[s.id]).length; let sem = 0;
      return `<details class="fase" data-f="${k}" ${fasesAb.has(k) ? 'open' : ''}><summary><span><h2>${t}</h2><span class="gris peq">${k === 'arch' ? S.length + ' sesiones' : `${hechas} de ${S.length} hechas`}</span></span></summary><p>${d}</p>${S.map(s => (s.sem && s.sem !== sem ? (sem = s.sem, `<h3>Semana ${sem}${sem === 4 || sem === 8 ? ', descarga' : sem === 12 ? ', tests' : ''}</h3>`) : '') + fila(s)).join('')}</details>`;
    }).join('');
  }

  /* --- Sesión --- */
  const contador = (k, tot, c, que) => `<button class="con ${c >= tot ? 'lleno' : ''}" style="--p:${Math.min(1, c / tot)}" data-a="suma" data-k="${k}" data-t="${tot}" aria-label="${que}: ${c} de ${tot}. ${c >= tot ? 'Pulsa para poner a cero' : 'Pulsa para sumar una'}">${c >= tot ? '✓' : tot === 1 ? '' : `${c}/${tot}`}</button>`;
  function ejercicio(s, bi, i, solo) {
    const e = s.b[bi].i[i], x = P.ej[e.e], k = bi + '.' + i, ab = abierto === k, reg = (E.reg[s.id] || {})[k], ant = L.anterior(P, E, s.id, e.e), t = L.tiempo(e.d + (e.x || ''));
    const tot = L.series(e.d + (e.x || '')), c = (E.cuenta[s.id] || {})['i' + k] || 0;
    let h = `<div class="ej ${solo ? '' : 'solo'}"><button class="ej-t" data-a="abre" data-k="${k}" aria-expanded="${ab}">${window.dibujo(x.p)}<span><span class="ej-n">${esc(x.n)}</span><span class="dos">${dosis(e)}</span>${reg ? `<span class="dos gris">Apuntado: ${esc(reg.v)}</span>` : ''}</span></button>`;
    if (solo) h += contador('i' + k, tot, c, x.n);
    if (ab) h += `<div class="det"><p>${esc(x.c)}</p>${x.u ? '<p class="gris">Empieza por el lado derecho. El izquierdo hace las mismas repeticiones, no más.</p>' : ''}${x.k ? '<p class="alt">Lleva balanceo: hazlo solo si el hombro está hoy entre 0 y 2.</p>' : ''}${x.a ? `<p class="alt"><strong>Si molesta:</strong> ${esc(x.a)}</p>` : ''}
      <div class="fila">${t ? `<button class="bt" data-a="tiempo" data-k="${k}">Cronometrar ${t.seg >= 60 && t.seg % 60 === 0 ? t.seg / 60 + ' min' : t.seg + ' s'}${t.lados > 1 ? ' por lado' : ''}</button>` : ''}<a class="bt" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(x.v)}">Buscar vídeo</a></div>
      <div class="campo"><label for="reg">Peso, repeticiones o tiempo</label><input id="reg" type="text" maxlength="120" autocomplete="off" data-k="${k}" value="${esc(reg ? reg.v : '')}" placeholder="Por ejemplo: 12 kg, 8-8-7">${ant ? `<p class="gris peq" style="margin-top:6px">La última vez (${+ant.f.slice(8)} de ${MS[+ant.f.slice(5, 7) - 1]}): ${esc(ant.v)}</p>` : ''}</div></div>`;
    return h + '</div>';
  }
  function vSes(id) {
    const s = porId[id]; if (!s) return `<h1>Esa sesión no existe</h1><p><a href="#prog">Ver el programa</a></p>`;
    const c = E.cuenta[id] || {}, U = L.unidades(s), a = L.avance(s, c), h = E.hechas[id], q = L.plan(P, E, hoy).porId[id];
    if (!form || form.id !== id) form = { id, f: h ? h.f : hoy, h: h ? h.h : null, e: h ? h.e : null, n: h ? h.n : '' };
    const est = s.b.some(b => b.i.some(e => e.x));
    let o = `<div class="t-${s.tipo}"><header class="cab" style="--av:${a.tot ? a.ok / a.tot * 100 : 0}%"><button data-a="atras" aria-label="Volver">‹</button><span><b>${s.fase === 'recu' ? 'Recuperación ' + s.n : 'Sesión ' + s.n}</b></span><span class="gris" style="flex:none;padding-right:8px">${a.ok} de ${a.tot}</span></header>
      <div class="tit"><p class="gris">${TIPOS[s.tipo]}${q ? ', ' + fecha(q.f) : ''}${h ? ' (hecha)' : s.fase === 'arch' ? ' (archivada)' : ''}</p><h1>${esc(s.t)}</h1><p style="margin-top:8px">${esc(s.o)}</p></div>`;
    if (s.vuelta && !h) o += `<p class="nota-v">Vuelves de cuatro semanas sin este trabajo. En esta sesión haz una serie o ronda menos de cada cosa y quédate con 2 o 3 repeticiones de margen. Si lleva balanceo, usa la alternativa de «Si molesta».</p>`;
    if (est) o += `<p class="gris peq" style="margin-top:12px">Lo <span class="est">subrayado con puntos</span> no se veía en la captura: es una estimación.</p>`;
    s.b.forEach((b, bi) => {
      o += `<section class="bloque ${b.add ? 'add' : ''}"><h2>${esc(b.t)}${b.add ? '<small>Añadido: no salía en la captura</small>' : ''}</h2>`;
      U.filter(u => u.b === bi).forEach(u => {
        if (u.k[0] === 'g') o += `<div class="sup"><div class="sup-c"><strong>${u.tot === 1 ? 'Seguidos, 1 ronda' : `Superserie, ${u.tot} rondas`}</strong>${contador(u.k, u.tot, c[u.k] || 0, 'Rondas')}</div>${u.its.map(i => ejercicio(s, bi, i, false)).join('')}</div>`;
        else o += ejercicio(s, bi, u.its[0], true);
      });
      o += '</section>';
    });
    o += `<section class="caja sep" id="fin"><h2>${h ? 'Sesión hecha' : 'Terminar la sesión'}</h2>
      <p style="margin-top:12px"><strong>Molestia del hombro</strong> <span class="gris peq">(0 nada, 10 máxima)</span></p>${niveles('h', form.h)}<p class="res ${L.semaforo(form.h) || ''}">${nivelH(form.h)}</p>
      <p style="margin-top:8px"><strong>Esfuerzo</strong> <span class="gris peq">(0 paseo, 10 máximo)</span></p>${niveles('e', form.e)}
      <div class="campo" style="margin-top:14px"><label for="nota">Notas</label><textarea id="nota" rows="3" maxlength="1000">${esc(form.n)}</textarea></div>
      <div class="campo" style="margin:14px 0"><label for="fdia">Día en que la hiciste</label><input id="fdia" type="date" max="${hoy}" value="${form.f}"></div>
      <button class="bt lleno ancho" data-a="terminar">${h ? 'Guardar cambios' : 'Terminar sesión'}</button>
      ${h ? '<button class="bt ancho" style="margin-top:10px" data-a="deshacer">Marcar como no hecha</button>' : ''}</section></div>`;
    return o;
  }

  /* --- Más --- */
  function vMas() {
    const pl = L.plan(P, E, hoy), hist = Object.entries(E.hechas).sort((a, b) => a[1].f < b[1].f ? 1 : -1);
    const g = (t, h) => `<details class="mas"><summary>${t}</summary><div>${h}</div></details>`;
    return `<h1>Más</h1>
    <section class="sep"><h2>Tus días</h2><div class="dias" role="group" aria-label="Días de entrenamiento">${[1, 2, 3, 4, 5, 6, 0].map(d => `<button data-a="dia" data-v="${d}" aria-pressed="${E.dias.includes(d)}" aria-label="${DS[d]}">${'DLMXJVS'[d]}</button>`).join('')}</div>
      <p class="gris peq">${E.dias.length} ${E.dias.length === 1 ? 'día' : 'días'} por semana.${pl.fin ? ` Terminas el ${fecha(pl.fin, 1)}.` : ''}</p>
      <div class="campo" style="margin-top:14px"><label for="ini">Empezar el</label><input id="ini" type="date" value="${E.inicio}"></div></section>
    <section class="sep"><h2>Vacaciones y pausas</h2><p class="gris peq" style="margin:6px 0 10px">En esos días no se coloca ninguna sesión.</p>
      ${E.pausas.map((p, i) => `<div class="inter"><span style="flex:1">Del ${fecha(p[0])} al ${fecha(p[1])}</span><button class="bt" data-a="quitapausa" data-v="${i}">Quitar</button></div>`).join('')}
      <div class="dosc"><div class="campo"><label for="p1">Desde</label><input id="p1" type="date"></div><div class="campo"><label for="p2">Hasta</label><input id="p2" type="date"></div></div><button class="bt ancho" style="margin-top:10px" data-a="pausa">Añadir pausa</button></section>
    <section class="sep"><h2>Temporizador</h2><label class="inter"><input type="checkbox" data-a="opc" data-c="sonido" ${E.sonido ? 'checked' : ''}>Pitidos</label><label class="inter"><input type="checkbox" data-a="opc" data-c="auto" ${E.auto ? 'checked' : ''}>Arrancar el descanso al sumar una serie</label>
      <div class="campo"><label for="des">Descanso habitual</label><select id="des">${[30, 45, 60, 90, 120, 180].map(x => `<option value="${x}" ${E.descanso === x ? 'selected' : ''}>${x < 60 ? x + ' segundos' : x === 90 ? '1 min 30 s' : x / 60 + ' min'}</option>`).join('')}</select></div></section>
    <section class="sep"><h2>Cómo leer las sesiones</h2><div style="margin-top:10px">
      ${g('El semáforo del hombro', '<p><strong>0 a 2:</strong> sigue con el plan.</p><p><strong>3 o 4:</strong> baja peso o recorrido, usa «Si molesta» y deja el kipping.</p><p><strong>5 o más, o un pinchazo:</strong> para ese ejercicio. Si a la mañana siguiente sigue peor que antes de entrenar, la próxima sesión va más suave.</p><p>Consúltalo con tu fisio si duele de noche, si el hombro se sale o se bloquea, o si pierdes fuerza u hormiguea la mano.</p>')}
      ${g('RIR, RPE y otras siglas', '<p><strong>RIR:</strong> repeticiones que te quedan en reserva. RIR 2 es parar cuando aún podrías hacer dos.</p><p><strong>RPE:</strong> esfuerzo de 1 a 10. RPE 8 es más o menos RIR 2.</p><p><strong>PR1, PR2 y PR3:</strong> posición de rotación con el codo pegado al cuerpo, a media altura o a la altura del hombro.</p><p><strong>Superserie:</strong> los ejercicios van seguidos y descansas al acabar la ronda.</p><p><strong>30" + 30":</strong> primero un lado y luego el otro.</p>')}
      ${g('Derecha e izquierda', '<p>En los ejercicios a un lado empieza siempre por el derecho y deja que mande: si hace 7, el izquierdo hace 7.</p><p>En pino y sentadilla, grábate de espaldas o de frente una vez por semana. Lo que notas y lo que haces no siempre coinciden.</p>')}
      ${g('Si después tienes clase de CrossFit', '<p>Si la clase lleva mucho press, HSPU, snatch u overhead squat, quita una serie de empuje de esta sesión.</p><p>El kipping de la clase cuenta igual que el de aquí: si no toca, cámbialo por la versión estricta.</p><p>Deja las series al fallo para otro momento. Vas a entrenar dos veces.</p>')}
      ${g('Surf', '<p>Remar es tirar por encima de la cabeza muchas veces seguidas. Cuenta ese día como trabajo de hombro y apunta cómo amanece.</p><p>Antes de entrar, haz circunducciones con goma y wall slide. Si molesta al remar, sesiones más cortas.</p>')}
      ${g('Las dos puertas del balanceo', '<p><strong>Puerta 1, semana 4:</strong> colgarte 60 segundos, 12 dominadas estrictas, arch con cajón y kipping con cajón. Si pasas las cuatro, en el mes 2 vuelve el kipping en barra.</p><p><strong>Puerta 2, semana 8:</strong> balanceos en barra, 5 kipping pull ups seguidas y 5 dominadas estrictas con el pecho a la barra. Si pasas las tres, en el mes 3 empiezan el butterfly y el balanceo en anillas.</p><p>Pasar es molestia de 0 a 2 ese día y a la mañana siguiente. Si no pasas la 1, haz las alternativas y repítela a la semana. Sin la 1 no hay puerta 2.</p><p>El chest to bar butterfly llega el último, en la semana 11 y de una en una. Mientras no pases una puerta, la vía estricta sigue sumando: dominada al pecho y muscle up con goma.</p>')}</div></section>
    <section class="sep"><h2>Lo que llevas apuntado</h2>${hist.length ? hist.map(([id, v]) => `<a class="ses t-${porId[id].tipo}" href="#s/${id}"><span class="pl ok">${porId[id].fase === 'recu' ? 'R' : ''}${porId[id].n}</span><span>${esc(porId[id].t)}<small>${may(fecha(v.f))}</small></span><em>${v.h != null ? 'Hombro ' + v.h : ''}${v.d != null ? '<br>Mañana ' + v.d : ''}</em></a>`).join('') : '<p class="gris" style="margin-top:8px">Aquí saldrán las sesiones que termines, con la molestia del hombro ese día y a la mañana siguiente.</p>'}</section>
    <section class="sep"><h2>Copia de seguridad</h2><p class="gris peq" style="margin:6px 0 12px">Todo se guarda solo en este móvil. Descarga una copia de vez en cuando, sobre todo antes de cambiar de teléfono.</p><div class="fila"><button class="bt" data-a="exportar">Descargar copia</button><button class="bt" data-a="importar">Recuperar copia</button></div><input type="file" id="arch" accept=".json,application/json" hidden></section>
    <p class="gris peq sep">Las sesiones nuevas y las estimaciones son una propuesta de entrenamiento, no una indicación médica. Que tu fisio o tu entrenador las revise antes de empezar el mes 1.</p>`;
  }

  /* --- pintar --- */
  const NAV = [['hoy', 'Hoy', 'M12 7v5l3 3M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0'], ['cal', 'Calendario', 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4'], ['prog', 'Programa', 'M2 12h20M6 7v10M9 5v14M15 5v14M18 7v10'], ['mas', 'Más', 'M5 7h14M5 12h14M5 17h14']];
  let previa = null, scrolls = {};
  function pinta(conserva) {
    const v = vista(), ses = v.startsWith('s/'), y = scrollY;
    document.body.classList.toggle('sesion', ses);
    app.innerHTML = ses ? vSes(v.slice(2)) : ({ hoy: vHoy, cal: vCal, prog: vProg, mas: vMas }[v] || vHoy)();
    $('#nav').innerHTML = NAV.map(([k, t, d]) => `<a href="#${k}" ${v === k ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>${t}</a>`).join('');
    pintaReloj(R.vista());
    if (conserva) scrollTo(0, y);
  }
  function navega() { const v = vista(); if (previa !== null) scrolls[previa] = ultimoY; if (previa !== v) { abierto = null; form = null; if (v === 'cal' && !(previa || '').startsWith('s/')) mes = null; } if (previa && previa.startsWith('s/') && !v.startsWith('s/')) R.para(); const vuelve = previa && previa.startsWith('s/') && !v.startsWith('s/'); previa = v; pinta(); scrollTo(0, vuelve ? scrolls[v] || 0 : 0); document.title = (v.startsWith('s/') && porId[v.slice(2)] ? porId[v.slice(2)].t + ' · ' : '') + 'Entreno de Adrián'; }
  // El navegador ya ha movido el scroll cuando llega hashchange: hay que apuntarlo antes.
  let ultimoY = 0; addEventListener('scroll', () => { ultimoY = scrollY; }, { passive: true });
  addEventListener('hashchange', navega);

  function pintaReloj(x) {
    const b = $('#barra'), ses = vista().startsWith('s/'); b.hidden = !ses; b.className = x ? x.tipo : ''; if (!ses) return;
    if (!x) { if (b.dataset.m !== 'q') { b.dataset.m = 'q'; b.innerHTML = `<div class="rel" role="group" aria-label="Temporizador"><button data-a="des" data-v="45">45 s</button><button data-a="des" data-v="60">1 min</button><button data-a="des" data-v="90">1:30</button><button data-a="des" data-v="120">2 min</button><button data-a="crono">Crono</button></div>`; } return; }
    const n = x.seg >= 60 || x.tipo === 'crono' ? Math.floor(x.seg / 60) + ':' + String(x.seg % 60).padStart(2, '0') : x.seg;
    // Solo se cambian los textos: rehacer los botones cada 200 ms se comía los toques.
    if (b.dataset.m !== 'm') { b.dataset.m = 'm'; b.innerHTML = '<div class="rel marcha"><span class="num" role="timer"></span><span class="que"></span><button data-a="mas15">+15 s</button><button data-a="para">Parar</button></div>'; }
    b.querySelector('.num').textContent = n; b.querySelector('.que').textContent = x.txt + (x.sig ? '. Luego: ' + x.sig.toLowerCase() : ''); b.querySelector('[data-a=mas15]').hidden = x.tipo !== 'descanso';
  }
  R.conecta(pintaReloj, () => E);

  /* --- acciones --- */
  const A = {
    atras() { if (history.length > 1 && previa) history.back(); else location.hash = 'hoy'; },
    abre(b) { recoge(); abierto = abierto === b.dataset.k ? null : b.dataset.k; pinta(true); const n = app.querySelector(`[data-a=abre][data-k="${b.dataset.k}"]`); if (n) n.focus({ preventScroll: true }); },
    suma(b) {
      recoge(); const id = vista().slice(2), k = b.dataset.k, tot = +b.dataset.t, c = E.cuenta[id] = E.cuenta[id] || {}, v = (c[k] || 0) >= tot ? 0 : (c[k] || 0) + 1;
      if (v) c[k] = v; else delete c[k]; guarda(); pinta(true);
      const n = app.querySelector(`[data-a=suma][data-k="${k}"]`); if (n) n.focus({ preventScroll: true });
      if (v && v < tot && E.auto) R.descanso(E.descanso);
      const a = L.avance(porId[id], c); if (v && a.ok === a.tot) aviso('Todo hecho. Apunta cómo ha ido y termina la sesión.');
    },
    tiempo(b) { const [bi, i] = b.dataset.k.split('.'), e = porId[vista().slice(2)].b[bi].i[i], t = L.tiempo(e.d + (e.x || '')); R.trabajo(t, P.ej[e.e].n, () => aviso('Tiempo')); },
    des(b) { R.descanso(+b.dataset.v); }, crono() { R.crono(); }, para() { R.para(); }, mas15() { R.mas(15); },
    nivel(b) {
      const v = +b.dataset.v, c = b.dataset.c, d = b.closest('[data-dia]');
      if (d) { E.hechas[d.dataset.dia].d = v; guarda(); aviso(nivelH(v)); return pinta(true); }
      recoge(); form[c] = form[c] === v ? null : v; pinta(true);
    },
    terminar() {
      recoge(); const id = form.id; if (!L.esFecha(form.f) || form.f > hoy) return aviso('Pon un día que no sea posterior a hoy.');
      const ya = E.hechas[id]; E.hechas[id] = { f: form.f, h: form.h, e: form.e, d: ya ? ya.d : null, n: form.n };
      E.saltos = E.saltos.filter(x => x !== form.f); guarda(); R.para(); aviso(ya ? 'Cambios guardados' : 'Sesión terminada'); if (!ya) location.hash = 'hoy'; else pinta(true);
    },
    deshacer() { delete E.hechas[form.id]; form = null; guarda(); pinta(true); aviso('La sesión vuelve a estar pendiente'); },
    saltar() { E.saltos.push(hoy); guarda(); pinta(); aviso('Pasada al siguiente día. Las demás se mueven detrás.'); },
    dessaltar() { E.saltos = E.saltos.filter(x => x !== hoy); guarda(); pinta(); },
    mes(b) { const d = new Date(Date.UTC(+mes.slice(0, 4), +mes.slice(5) - 1 + +b.dataset.v, 1)); mes = d.toISOString().slice(0, 7); pinta(true); const n = app.querySelector(`[data-a=mes][data-v="${b.dataset.v}"]`); if (n && !n.disabled) n.focus({ preventScroll: true }); },
    dia(b) { const v = +b.dataset.v, d = E.dias.includes(v) ? E.dias.filter(x => x !== v) : [...E.dias, v].sort(); if (!d.length) return aviso('Deja al menos un día.'); E.dias = d; guarda(); pinta(true); app.querySelector(`[data-a=dia][data-v="${v}"]`).focus({ preventScroll: true }); },
    pausa() { const a = $('#p1').value, z = $('#p2').value; if (!L.esFecha(a) || !L.esFecha(z) || a > z) return aviso('Pon las dos fechas, la primera antes que la segunda.'); E.pausas.push([a, z]); E.pausas.sort(); guarda(); pinta(true); aviso('Pausa añadida'); },
    quitapausa(b) { E.pausas.splice(+b.dataset.v, 1); guarda(); pinta(true); },
    opc(b) { E[b.dataset.c] = b.checked; guarda(); },
    exportar() { const u = URL.createObjectURL(new Blob([JSON.stringify(E, null, 1)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = 'entreno-adrian-' + hoy + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
    importar() { $('#arch').click(); }
  };
  function recoge() {
    const n = $('#nota'), f = $('#fdia'), r = $('#reg'); if (form && n) form.n = n.value; if (form && f && f.value) form.f = f.value;
    if (r && vista().startsWith('s/')) { const id = vista().slice(2), v = r.value.trim(), q = E.reg[id] = E.reg[id] || {}; if (v) { if (!q[r.dataset.k] || q[r.dataset.k].v !== v) q[r.dataset.k] = { v, f: E.hechas[id] ? E.hechas[id].f : hoy }; } else delete q[r.dataset.k]; if (!Object.keys(q).length) delete E.reg[id]; guarda(); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) A[b.dataset.a](b); });
  document.addEventListener('input', e => { if (e.target.id === 'reg' || e.target.id === 'nota') recoge(); });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'ini') { if (L.esFecha(t.value)) { E.inicio = t.value; guarda(); pinta(true); } }
    else if (t.id === 'des') { E.descanso = +t.value; guarda(); }
    else if (t.id === 'fdia') recoge();
    else if (t.id === 'arch' && t.files[0]) {
      const fr = new FileReader(); fr.onload = () => { let o; try { o = JSON.parse(fr.result); } catch (x) { o = null; } if (!o || o.v !== 1 || !o.hechas) return aviso('Ese archivo no es una copia de esta web.'); if (!confirm('Se sustituirá lo que hay apuntado en este móvil por la copia. ¿Seguir?')) return; E = L.sanear(o, P); guarda(); pinta(); aviso('Copia recuperada'); }; fr.readAsText(t.files[0]); t.value = '';
    }
  });
  document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('fase')) { if (d.open) fasesAb.add(d.dataset.f); else fasesAb.delete(d.dataset.f); } }, true);
  // La web se queda abierta en el móvil de un día para otro: al volver se recalcula el día.
  document.addEventListener('visibilitychange', () => { if (!document.hidden && L.hoyLocal() !== hoy) { hoy = L.hoyLocal(); if (!vista().startsWith('s/')) pinta(true); } });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  navega();
})();
