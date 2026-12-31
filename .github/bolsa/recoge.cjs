/* Recoge precios y titulares para El Parqué y los deja en <carpeta>/bolsa.json y noticias.json.
   node recoge.cjs <carpeta>
   Precios: los de Yahoo Finance, que van con unos 15 minutos de retraso. No es un servicio
   oficial y puede fallar: lo que no llegue se queda con lo último bueno y su hora.
   Noticias: SOLO titular, medio, fecha y enlace al original, de los RSS que publican los medios. */
'use strict';
const fs = require('fs'), path = require('path'), { EMPRESAS } = require('../../bolsa/empresas.js'), dst = process.argv[2] || '.';
const lee = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(dst, f), 'utf8')); } catch (e) { return d; } };
const pide = async (u) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) }); if (r.ok) return r; if (r.status === 404) break; } catch (e) {} await new Promise(ok => setTimeout(ok, 1500 * (i + 1))); } throw new Error('no responde: ' + new URL(u).hostname); };
const red = (x, n) => +x.toFixed(n === undefined ? 4 : n), DIA = 86400;

/* De un año de cierres salen las cuentas de las listas */
function resume(j, ahora) {
  const r = j.chart.result[0], m = r.meta, q = r.indicators.quote[0].close, d = r.timestamp.map((t, i) => [t, q[i]]).filter(x => x[1] > 0), p = m.regularMarketPrice;
  if (!(p > 0) || d.length < 3) throw new Error('datos cortos');
  const dia = (t) => new Date((t + (m.gmtoffset || 0)) * 1000).toISOString().slice(0, 10), hoy = dia(m.regularMarketTime), cierres = d.filter(x => dia(x[0]) < hoy), ant = cierres.length ? cierres[cierres.length - 1][1] : p;
  const hace = (n) => { const t = m.regularMarketTime - n * DIA, l = cierres.filter(x => x[0] <= t); return l.length ? l[l.length - 1][1] : null; }, var_ = (n) => { const x = hace(n); return x ? red((p / x - 1) * 100, 2) : null; };
  const ren = []; for (let i = 1; i < cierres.length; i++) ren.push(Math.log(cierres[i][1] / cierres[i - 1][1])); const med = ren.reduce((a, b) => a + b, 0) / ren.length, vol = Math.sqrt(ren.reduce((a, b) => a + (b - med) ** 2, 0) / (ren.length - 1)) * Math.sqrt(252) * 100;
  const div = Object.values((r.events && r.events.dividends) || {}).filter(x => x.date > ahora - 365 * DIA).reduce((a, x) => a + x.amount, 0), todo = cierres.map(x => x[1]).concat(p);
  const paso = Math.max(1, Math.floor(cierres.length / 50)), s = cierres.filter((x, i) => (cierres.length - 1 - i) % paso === 0).map(x => red(x[1], 3)); s.push(red(p, 3));
  return { p: red(p), ant: red(ant), t: m.regularMarketTime, m1: var_(30), a1: cierres.length && cierres[0][0] <= m.regularMarketTime - 350 * DIA ? var_(364) : null, vol: ren.length > 20 ? red(vol, 1) : null, div: red(div), max: red(Math.max(...todo)), min: red(Math.min(...todo)), s };
}
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const limpia = (t) => String(t || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&#(x?)([0-9a-f]+);/gi, (_, h, n) => String.fromCodePoint(parseInt(n, h ? 16 : 10))).replace(/&(\w+);/g, (x, n) => ENT[n] || x).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const FUENTES = [['Expansión', 'https://e00-expansion.uecdn.es/rss/mercados.xml'], ['Expansión', 'https://e00-expansion.uecdn.es/rss/empresas.xml'], ['Cinco Días', 'https://feeds.elpais.com/mrss-s/pages/ep/site/cincodias.elpais.com/section/mercados-financieros/portada'], ['Cinco Días', 'https://feeds.elpais.com/mrss-s/pages/ep/site/cincodias.elpais.com/section/companias/portada'], ['Europa Press', 'https://www.europapress.es/rss/rss.aspx?ch=00136']];
function titulares(xml, medio, ahora) {
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/g)].map(([x]) => { const c = (e) => { const m = new RegExp('<' + e + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + e + '>').exec(x); return limpia(m && m[1]); }; const t = c('title').slice(0, 220), u = c('link'), f = Math.floor(Date.parse(c('pubDate')) / 1000);
    return { t, u, f, m: medio, e: EMPRESAS.filter(e => e.busca && new RegExp('(^|[^\\p{L}])(' + e.busca + ')(?![\\p{L}])', 'u').test(t)).map(e => e.s) }; }).filter(n => n.t && /^https:\/\//.test(n.u) && n.f > ahora - 7 * DIA && n.f < ahora + 3600);
}
async function main() {
  fs.mkdirSync(dst, { recursive: true }); const ahora = Math.floor(Date.now() / 1000), viejo = lee('bolsa.json', { v: {} }), B = { hecho: ahora, v: {} }, mal = [];
  const una = async (clave, y) => { try { B.v[clave] = resume(await (await pide('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(y) + '?range=1y&interval=1d&events=div')).json(), ahora); } catch (e) { mal.push(clave + ' (' + e.message + ')'); if (viejo.v[clave]) B.v[clave] = viejo.v[clave]; } };
  const cola = [['IBEX', '^IBEX'], ...EMPRESAS.map(e => [e.s, e.s.replace('.', '-') + '.MC'])]; await Promise.all([0, 1, 2, 3, 4, 5].map(async () => { while (cola.length) await una(...cola.shift()); }));
  if (B.v.IBEX) try { const r = (await (await pide('https://query1.finance.yahoo.com/v8/finance/chart/%5EIBEX?range=1d&interval=10m'.replace('10m', '15m'))).json()).chart.result[0]; B.v.IBEX.hoy = r.indicators.quote[0].close.filter(x => x > 0).map(x => red(x, 1)); } catch (e) { if (viejo.v.IBEX) B.v.IBEX.hoy = viejo.v.IBEX.hoy; }
  const N = new Map(lee('noticias.json', { l: [] }).l.filter(n => n.f > ahora - 7 * DIA).map(n => [n.u, n])); for (const [m, u] of FUENTES) try { for (const n of titulares(await (await pide(u)).text(), m, ahora)) N.set(n.u, n); } catch (e) { mal.push(m + ' (' + e.message + ')'); }
  const vistos = new Set(), l = [...N.values()].sort((a, b) => b.f - a.f).filter(n => !vistos.has(n.t) && vistos.add(n.t)).slice(0, 160);
  fs.writeFileSync(path.join(dst, 'bolsa.json'), JSON.stringify(B)); fs.writeFileSync(path.join(dst, 'noticias.json'), JSON.stringify({ hecho: ahora, l }));
  console.log(Object.keys(B.v).length + ' de ' + (EMPRESAS.length + 1) + ' valores y ' + l.length + ' titulares' + (mal.length ? '. Han fallado: ' + mal.join(', ') : '')); if (mal.length > EMPRESAS.length / 2) process.exit(1);
}
module.exports = { resume, titulares, limpia }; if (require.main === module) main();
