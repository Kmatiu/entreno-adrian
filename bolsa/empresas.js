/* Las 35 del Ibex desde el 21-12-2026. [símbolo, nombre, sector, palabras con las que sale en las noticias, paga la tasa del 0,2 %]
   La tasa: relación de la Agencia Tributaria para 2026 (sociedades ESPAÑOLAS de más de 1.000 millones a 1-12-2025).
   ArcelorMittal y Ferrovial tienen la sede fuera. Lo lee también .github/bolsa/recoge.mjs. */
const EMPRESAS = [
['ANA', 'Acciona', 'Construcción', 'Acciona', 1], ['ACX', 'Acerinox', 'Industria', 'Acerinox', 1], ['ACS', 'ACS', 'Construcción', 'ACS', 1], ['AENA', 'Aena', 'Transporte', 'Aena', 1], ['AMS', 'Amadeus', 'Tecnología', 'Amadeus', 1],
['MTS', 'ArcelorMittal', 'Industria', 'ArcelorMittal|Arcelor', 0], ['SAB', 'Banco Sabadell', 'Banca', 'Sabadell', 1], ['SAN', 'Banco Santander', 'Banca', 'Santander', 1], ['BKT', 'Bankinter', 'Banca', 'Bankinter', 1], ['BBVA', 'BBVA', 'Banca', 'BBVA', 1],
['CABK', 'CaixaBank', 'Banca', 'CaixaBank', 1], ['CLNX', 'Cellnex', 'Telecomunicaciones', 'Cellnex', 1], ['COL', 'Colonial', 'Inmobiliaria', 'Colonial', 1], ['ENG', 'Enagás', 'Energía', 'Enagás|Enagas', 1], ['ELE', 'Endesa', 'Energía', 'Endesa', 1],
['FER', 'Ferrovial', 'Construcción', 'Ferrovial', 0], ['FDR', 'Fluidra', 'Industria', 'Fluidra', 1], ['GRF', 'Grifols', 'Salud', 'Grifols', 1], ['IAG', 'IAG (Iberia)', 'Transporte', 'IAG|Iberia', 1], ['IBE', 'Iberdrola', 'Energía', 'Iberdrola', 1],
['ITX', 'Inditex', 'Moda', 'Inditex|Zara', 1], ['IDR', 'Indra', 'Tecnología', 'Indra', 1], ['ROVI', 'Rovi', 'Salud', 'Rovi', 1], ['LOG', 'Logista', 'Distribución', 'Logista', 1], ['MAP', 'Mapfre', 'Seguros', 'Mapfre', 1],
['MRL', 'Merlin Properties', 'Inmobiliaria', 'Merlin', 1], ['NTGY', 'Naturgy', 'Energía', 'Naturgy', 1], ['PUIG', 'Puig', 'Belleza', 'Puig', 1], ['RED', 'Redeia', 'Energía', 'Redeia|Red Eléctrica', 1], ['REP', 'Repsol', 'Energía', 'Repsol', 1],
['SCYR', 'Sacyr', 'Construcción', 'Sacyr', 1], ['SLR', 'Solaria', 'Energía', 'Solaria', 1], ['TEF', 'Telefónica', 'Telecomunicaciones', 'Telefónica|Telefonica|Movistar', 1], ['TRE', 'Técnicas Reunidas', 'Ingeniería', 'Técnicas Reunidas', 1], ['UNI', 'Unicaja', 'Banca', 'Unicaja', 1]
].map(([s, n, sector, busca, tasa]) => ({ s, n, sector, busca, tasa: !!tasa }));
if (typeof module === 'object' && module.exports) module.exports = { EMPRESAS };
