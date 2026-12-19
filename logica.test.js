// Rodar: node app/logica.test.js
const a = require('node:assert');
const L = require('./logica.js');

// Revisões em dia caem 1, 7 e 30 dias após o estudo, inclusive virando mês e ano
let p = L.estudar({}, '2026-12-28');
a.equal(p.proxima, '2026-12-29');
p = L.revisar(p, '2026-12-29'); a.equal(p.proxima, '2027-01-04');
p = L.revisar(p, '2027-01-04'); a.equal(p.proxima, '2027-01-27');
p = L.revisar(p, '2027-01-27'); a.equal(p.proxima, null);

// Revisão atrasada conta a partir do dia em que foi feita e preserva as questões
p = L.revisar(L.estudar({ feitas: 10, certas: 7 }, '2026-12-01'), '2026-12-20');
a.deepEqual([p.proxima, p.feitas, p.certas], ['2026-12-26', 10, 7]);

// Revisões do dia: só vencidas, a mais antiga primeiro
const prog = { 'adm-0': { estudado: 'x', proxima: '2026-12-19' }, 'port-0': { estudado: 'x', proxima: '2026-12-10' }, 'rlm-0': { estudado: 'x', proxima: '2026-12-20' }, 'info-0': { estudado: 'x', proxima: null } };
a.deepEqual(L.revisoesDoDia(prog, '2026-12-19').map(t => t.id), ['port-0', 'adm-0']);

a.equal(L.diasEntre('2026-12-19', '2027-01-01'), 13);
a.deepEqual(L.resumo(L.MATERIAS[0], { 'adm-0': { estudado: 'x', feitas: 10, certas: 6 }, 'adm-1': { feitas: 5, certas: 5 } }), { estudados: 1, feitas: 15, certas: 11 });
a.equal(new Set(L.TOPICOS.map(t => t.id)).size, 91);

// Busca: ignora acento e maiúscula, exige todas as palavras, título antes do corpo
a.equal(L.textoPuro('<p>a <b>ne</b>gação</p><p>5 &lt; 7 &amp; 8</p>'), 'a negação 5 < 7 & 8');
const notas = [{ titulo: 'Atos', html: '<p>A revogação do ato</p>' }, { titulo: 'Revogação', html: '' }, { titulo: 'Crase', html: '<p>à</p>' }];
a.deepEqual(L.buscar(notas, 'REVOGACAO').map(r => r.nota.titulo), ['Revogação', 'Atos']);
a.equal(L.buscar(notas, 'revogação crase').length, 0);
a.deepEqual(L.buscar(notas, '  '), []);

// Matérias do dia: o ciclo passa por todas, e o tópico estudado hoje não é trocado pelo próximo
a.equal(new Set(['2026-12-19', '2026-12-20', '2026-12-21'].flatMap(L.cicloDoDia)).size, 9);
a.deepEqual(L.cicloDoDia('2026-12-19'), L.cicloDoDia('2026-12-22'));
const dia = p => L.topicosDoDia(p, '2026-12-19', ['adm', 'red']).map(t => t.id);
a.deepEqual(dia({}), ['adm-0', 'red-0']);
a.deepEqual(dia({ 'adm-0': { estudado: '2026-12-19' }, 'red-0': { estudado: '2026-12-18' } }), ['adm-0', 'red-1']);
a.deepEqual(L.topicosDoDia(Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => [`red-${i}`, { estudado: '2026-12-01' }])), '2026-12-19', ['red']), []);
console.log('ok,', L.TOPICOS.length, 'tópicos');
