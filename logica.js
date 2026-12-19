// Matérias do edital 01/2022 (Assistente Legislativo I). Trocar quando sair o edital da FCC.
// Os ids (ex.: port-0) guardam o progresso salvo: acrescente tópicos no fim da lista, nunca no meio.
const MATERIAS = [
  { id: 'adm', nome: 'Direito Administrativo', topicos: [
    'Princípios da Administração Pública', 'Administração direta e indireta', 'Autarquias, fundações e empresas estatais',
    'Poderes administrativos, uso e abuso do poder', 'Cargo, emprego e função pública', 'Ato administrativo: conceito, requisitos e atributos',
    'Ato administrativo: anulação, revogação e convalidação', 'Licitações (Lei 14.133): disposições e princípios',
    'Licitações (Lei 14.133): modalidades e pregão', 'Licitações (Lei 14.133): dispensa e inexigibilidade',
    'Contratos administrativos (Lei 14.133)', 'Responsabilidade civil do Estado', 'Processo administrativo (Lei 9.784/99)'] },
  { id: 'const', nome: 'Direito Constitucional', topicos: [
    'Constituição: conceito e classificação', 'Princípios fundamentais', 'Direitos e deveres individuais e coletivos (art. 5º)',
    'Direitos sociais', 'Direitos políticos', 'Organização do Estado', 'Municípios na Constituição', 'Administração pública (arts. 37 e 38)',
    'Servidores públicos (arts. 39 a 41)', 'Organização dos Poderes e Congresso Nacional', 'Competências da Câmara e do Senado',
    'Processo legislativo', 'Poder Executivo e Presidente da República'] },
  { id: 'afo', nome: 'Administração Financeira e Orçamentária', topicos: [
    'Orçamento público: conceito e noções gerais', 'Ciclo orçamentário e exercício financeiro', 'LDO e LOA',
    'Receita pública: classificações', 'Receita pública: estágios', 'Despesa pública: classificações', 'Despesa pública: estágios',
    'Restos a pagar, suprimento de fundos e exercícios anteriores', 'LRF: receita corrente líquida, LDO e LOA', 'LRF: execução, receita e despesa'] },
  { id: 'trab', nome: 'Conhecimentos do Trabalho', topicos: [
    'Noções de arquivologia', 'Protocolo: registro, tramitação e expedição', 'Classificação e ordenação de documentos', 'Tabela de temporalidade',
    'Redação oficial: ofício, memorando e despacho', 'Redação oficial: formas de tratamento e padronização', 'Estrutura do texto legal',
    'Relacionamento interpessoal e motivação', 'Liderança, conflitos, grupos e equipes'] },
  { id: 'port', nome: 'Língua Portuguesa', topicos: [
    'Interpretação: informações literais e inferências', 'Tipos e estrutura de texto', 'Coesão e coerência', 'Argumentação e ponto de vista',
    'Ortografia e acentuação', 'Classes de palavras', 'Flexão verbal e nominal', 'Período simples', 'Período composto e conectivos',
    'Concordância verbal e nominal', 'Regência verbal e nominal', 'Crase', 'Pontuação', 'Semântica e significação das palavras'] },
  { id: 'leg', nome: 'Legislação e Ética', topicos: [
    'Lei Orgânica de Porto Alegre: leitura 1 de 3', 'Lei Orgânica de Porto Alegre: leitura 2 de 3', 'Lei Orgânica de Porto Alegre: leitura 3 de 3',
    'Regimento da Câmara: leitura 1 de 3', 'Regimento da Câmara: leitura 2 de 3', 'Regimento da Câmara: leitura 3 de 3',
    'Estatuto dos Servidores (LC 133/85): leitura 1 de 3', 'Estatuto dos Servidores (LC 133/85): leitura 2 de 3', 'Estatuto dos Servidores (LC 133/85): leitura 3 de 3',
    'Elaboração das leis municipais (LC 611/2009)', 'Princípios éticos no serviço público', 'Crimes contra a Administração Pública', 'Improbidade administrativa (Lei 8.429/92)'] },
  { id: 'rlm', nome: 'Raciocínio Lógico e Matemático', topicos: [
    'Operações, múltiplos e divisores', 'Frações', 'Razão, proporção e divisão proporcional', 'Regra de três e porcentagem', 'Sistemas de medidas',
    'Estrutura lógica de relações', 'Raciocínio sequencial e espacial', 'Argumentação e conclusões lógicas'] },
  { id: 'info', nome: 'Informática', topicos: [
    'Windows: arquivos e pastas', 'Word: edição e formatação', 'Excel: células, planilhas e formatação', 'Excel: fórmulas e referências',
    'Internet, intranet e correio eletrônico'] },
  { id: 'red', nome: 'Redação', topicos: [
    'Estrutura da dissertação', 'Tese e argumentação', 'Coesão entre parágrafos', 'Redação treino 1', 'Redação treino 2', 'Redação treino 3'] },
];
// Anotações de outras provas, que não entram na conta do edital.
const FORA = { id: 'fora', nome: 'Fora do edital de 2022', topicos: [] };
const TOPICOS = MATERIAS.flatMap(m => m.topicos.map((nome, i) => ({ id: `${m.id}-${i}`, nome, materia: m })));

const doisDig = n => String(n).padStart(2, '0');
const dataLocal = d => `${d.getFullYear()}-${doisDig(d.getMonth() + 1)}-${doisDig(d.getDate())}`;
const lerData = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d); };
const somaDias = (s, n) => { const d = lerData(s); d.setDate(d.getDate() + n); return dataLocal(d); };
const diasEntre = (a, b) => Math.round((lerData(b) - lerData(a)) / 864e5);

// Espera após o estudo, a 1ª e a 2ª revisão: em dia, cai em 1, 7 e 30 dias depois do estudo.
const ESPERA = [1, 6, 23];
const estudar = (p, hoje) => ({ ...p, estudado: hoje, revisoes: 0, proxima: somaDias(hoje, ESPERA[0]) });
const revisar = (p, hoje) => {
  const revisoes = p.revisoes + 1;
  return { ...p, revisoes, proxima: revisoes < ESPERA.length ? somaDias(hoje, ESPERA[revisoes]) : null };
};

const revisoesDoDia = (prog, hoje) => TOPICOS
  .filter(t => prog[t.id]?.proxima && prog[t.id].proxima <= hoje)
  .sort((a, b) => prog[a.id].proxima.localeCompare(prog[b.id].proxima));

// Matérias do dia: três dias que se repetem, com Administrativo, Constitucional e Português duas vezes.
const CICLO = [['adm', 'port', 'const', 'rlm'], ['afo', 'leg', 'trab', 'port'], ['adm', 'const', 'info', 'red']];
const cicloDoDia = hoje => CICLO[((diasEntre('2026-01-01', hoje) % 3) + 3) % 3];
// O que já foi estudado hoje continua na lista; senão, vem o primeiro tópico ainda não estudado da matéria.
const topicosDoDia = (prog, hoje, mats) => mats.flatMap(id => {
  const ts = TOPICOS.filter(t => t.materia.id === id), feitos = ts.filter(t => prog[t.id]?.estudado === hoje);
  return feitos.length ? feitos : ts.filter(t => !prog[t.id]?.estudado).slice(0, 1);
});

const resumo = (m, prog) => m.topicos.reduce((r, _, i) => {
  const p = prog[`${m.id}-${i}`] || {};
  return { estudados: r.estudados + (p.estudado ? 1 : 0), feitas: r.feitas + (p.feitas || 0), certas: r.certas + (p.certas || 0) };
}, { estudados: 0, feitas: 0, certas: 0 });

// Texto puro de uma anotação, para busca. Nunca vira HTML de novo sem escapar.
const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&nbsp;': ' ' };
const textoPuro = h => h.replace(/<\/?(?:p|h\d|li|ul|ol|br|tr|td|th|div|blockquote|table)\b[^>]*>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&(?:amp|lt|gt|quot|nbsp);/g, e => ENT[e]).replace(/\s+/g, ' ').trim();
const semAcento = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Anotações com todas as palavras buscadas; título primeiro. Devolve o trecho em volta da primeira palavra.
function buscar(notas, termo) {
  const ps = semAcento(termo).split(/\s+/).filter(Boolean);
  if (!ps.length) return [];
  return notas.flatMap(n => {
    const corpo = textoPuro(n.html || ''), tudo = semAcento(`${n.titulo} ${corpo}`);
    if (!ps.every(p => tudo.includes(p))) return [];
    const i = Math.max(0, semAcento(corpo).indexOf(ps[0])), ini = Math.max(0, i - 50);
    return [{ nota: n, noTitulo: ps.every(p => semAcento(n.titulo).includes(p)), trecho: (ini ? '…' : '') + corpo.slice(ini, i + 110) + (corpo.length > i + 110 ? '…' : '') }];
  }).sort((a, b) => b.noTitulo - a.noTitulo);
}

if (typeof module !== 'undefined') module.exports = { MATERIAS, FORA, TOPICOS, dataLocal, somaDias, diasEntre, estudar, revisar, revisoesDoDia, cicloDoDia, topicosDoDia, resumo, textoPuro, buscar };
