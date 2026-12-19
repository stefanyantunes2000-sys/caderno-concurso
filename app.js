{
const $ = i => document.getElementById(i);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const fmt = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }), fmtDia = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' });
const br = s => fmt.format(lerData(s)).replace('.', '');
const cap = t => t[0].toUpperCase() + t.slice(1);
const num = new Intl.NumberFormat('pt-BR');
const ic = n => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const hojeD = () => dataLocal(new Date());
const CADERNOS = [...MATERIAS, FORA];
const mat = id => CADERNOS.find(m => m.id === id) || FORA;
const top = id => TOPICOS.find(t => t.id === id);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const CURTO = { adm: 'Administrativo', const: 'Constitucional', afo: 'Orçamentária', trab: 'Trabalho', port: 'Português', leg: 'Legislação', rlm: 'Raciocínio', info: 'Informática', red: 'Redação' };
const icoMat = m => `<span class="ico">${ic(m.id)}</span>`;
const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const MOTIVOS = ['Não sabia o conteúdo', 'Confundi conceitos', 'Esqueci um detalhe', 'Li rápido demais', 'Fiquei entre duas', 'Caí na pegadinha'];

let S = { prog: {}, notas: [], erros: [] }, col = null, pronto = false, desfazer = null, tempo, questoesDe = null, erroId = null;
const ocupado = new Set();

// ---------- HTML das anotações: tudo o que entra ou sai do banco passa por aqui ----------
const TAGS = ['h2', 'h3', 'p', 'div', 'br', 'b', 'strong', 'i', 'em', 'u', 'mark', 'sup', 'sub', 'ul', 'ol', 'li', 'blockquote', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr'];
const limpar = h => DOMPurify.sanitize(h, { ALLOWED_TAGS: TAGS, ALLOWED_ATTR: [] });
const editavel = () => !!window.DOMPurify;

// ---------- avisos e gravação ----------
function avisar(msg, desf) {
  $('tmsg').textContent = msg; desfazer = desf || null; $('desf').hidden = !desf; $('toast').hidden = false;
  clearTimeout(tempo); tempo = setTimeout(() => $('toast').hidden = true, 8000);
}
async function gravar(colecao, id, dado, msg, desf) {
  if (!pronto || ocupado.has(id)) return false;
  ocupado.add(id);
  let ok = true;
  try {
    await (dado ? col[colecao].doc(id).set(dado) : col[colecao].doc(id).delete());
    $('aviso').textContent = '';
    if (msg) avisar(msg, desf);
  } catch (e) { ok = false; $('aviso').textContent = 'Não consegui salvar. Confira a internet e tente de novo.'; }
  ocupado.delete(id); render();
  return ok;
}
const progresso = (id, novo, msg) => { const velho = S.prog[id]; return gravar('prog', id, novo, msg, () => gravar('prog', id, velho)); };

// ---------- pedaços de tela ----------
const contar = m => {
  const n = S.notas.filter(x => x.materia === m.id), r = n.filter(x => x.tipo === 'resumo').length;
  return [plural(n.length - r, 'anotação', 'anotações'), r && plural(r, 'resumo', 'resumos')].filter(Boolean).join(', ');
};
const posicao = n => { const i = TOPICOS.findIndex(t => t.id === n.topico); return i < 0 ? 1e3 : i; };
const ordem = (a, b) => (b.tipo === 'resumo') - (a.tipo === 'resumo') || posicao(a) - posicao(b) || a.titulo.localeCompare(b.titulo, 'pt-BR');
const tag = n => n.tipo === 'resumo' ? '<span class="tag">Resumo</span>' : '';
const linhaNota = (n, sub) => `<li><a class="nota c-${mat(n.materia).id}" href="#n-${esc(n.id)}">${icoMat(mat(n.materia))}<span><b>${esc(n.titulo) || 'Sem título'}</b>${tag(n)}${sub ? `<small>${esc(sub)}</small>` : ''}</span></a></li>`;
const ficha = n => `<a class="ficha c-${mat(n.materia).id}" href="#n-${esc(n.id)}">${ic('folha')}<span>${esc(n.titulo) || 'Sem título'}</span>${tag(n)}</a>`;
const opcoes = sel => CADERNOS.map(m => `<optgroup label="${m.nome}"><option value="${m.id}|" ${sel === m.id + '|' ? 'selected' : ''}>${m.nome}${m.topicos.length ? ': geral' : ''}</option>${TOPICOS.filter(t => t.materia === m).map(t => `<option value="${m.id}|${t.id}" ${sel === `${m.id}|${t.id}` ? 'selected' : ''}>${t.nome}</option>`).join('')}</optgroup>`).join('');
const lerAlvo = v => { const [materia, topico] = v.split('|'); return { materia, topico: topico || null }; };
const onde = x => [mat(x.materia).nome, top(x.topico)?.nome].filter(Boolean).join(', ');
const abertos = () => S.erros.filter(e => !e.resolvido);
const off = id => pronto && !ocupado.has(id) ? '' : 'disabled';
const acerto = p => `${num.format(p.certas)} de ${num.format(p.feitas)} questões certas`;

function cartaoErro(e) {
  const linha = (r, v, c = '') => v ? `<p class="${c}"><b>${r}</b> <span>${esc(v)}</span></p>` : '';
  return `<article class="c-${mat(e.materia).id}"><p class="mt">${esc([onde(e), e.fonte].filter(Boolean).join(' · '))}</p><p class="q">${esc(e.questao)}</p>
  <details id="r-${esc(e.id)}"><summary>Ver resposta</summary>${linha('O certo', e.certa, 'certo')}${linha('Marquei', e.marquei, 'marquei')}${linha('Para não errar de novo:', e.regra)}${linha('Por que errei:', e.motivo)}</details>
  <p class="s">${e.resolvido ? `Acertei ao refazer em ${br(e.resolvido)}.` : e.vezes > 1 ? `Errei ${e.vezes} vezes.` : `Anotado em ${br(e.data)}. Ainda não refiz.`}</p>
  <div class="b">${e.resolvido ? '' : `<button class="p" data-a="acertei" data-id="${esc(e.id)}" ${off(e.id)}>Acertei agora</button><button data-a="errei" data-id="${esc(e.id)}" ${off(e.id)}>Errei de novo</button>`}<button data-a="editar" data-id="${esc(e.id)}" ${off(e.id)}>Editar</button></div></article>`;
}

// ---------- telas ----------
// shortcut: só o mês atual, trocar de mês quando alguém sentir falta.
function calendario() {
  const hoje = hojeD(), d = lerData(hoje), mes = hoje.slice(0, 8), vazios = new Date(d.getFullYear(), d.getMonth(), 1).getDay(), dias = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const n = {}; TOPICOS.forEach(t => { const p = S.prog[t.id]?.proxima; if (p) { const k = p < hoje ? hoje : p; n[k] = (n[k] || 0) + 1; } });
  const cels = [...Array(vazios).fill(''), ...Array.from({ length: dias }, (_, i) => { const k = mes + doisDig(i + 1), r = n[k], pv = S.prog.config?.prova === k;
    return `<span class="${[k === hoje && 'hoje', r && 'rev', pv && 'prova'].filter(Boolean).join(' ')}" ${r || pv ? `title="${[pv && 'Prova', r && plural(r, 'revisão', 'revisões')].filter(Boolean).join(', ')}"` : ''}>${i + 1}${r || pv ? `<b class="vh">${pv ? ' prova' : ''}${r ? ' ' + plural(r, 'revisão', 'revisões') : ''}</b>` : ''}</span>`; })];
  while (cels.length % 7) cels.push('');
  return `<table class="cal"><caption>${cap(new Intl.DateTimeFormat('pt-BR', { month: 'long' }).format(d))}</caption><thead><tr>${['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map(x => `<th scope="col">${x}</th>`).join('')}</tr></thead><tbody>${Array.from({ length: cels.length / 7 }, (_, i) => `<tr>${cels.slice(i * 7, i * 7 + 7).map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="s lg"><span><i class="o"></i>Hoje</span><span><i></i>Dia de revisão</span></p>`;
}
// Hoje segue a escolha da pessoa; os outros dias, o ciclo.
const semana = (hoje, doDia) => Array.from({ length: 7 }, (_, i) => {
  const d = somaDias(hoje, i), r = i ? TOPICOS.filter(t => S.prog[t.id]?.proxima === d).length : revisoesDoDia(S.prog, hoje).length;
  return `<li ${i ? '' : 'aria-current="date"'}><b>${i ? cap(new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(lerData(d)).replace('.', '')) : 'Hoje'}<span>${+d.slice(8)}</span></b>${(i ? cicloDoDia(d) : doDia).map(m => `<span class="c-${m}">${CURTO[m]}</span>`).join('')}${r ? `<em>${plural(r, 'revisão', 'revisões')}</em>` : ''}</li>`;
}).join('');
function telaCaderno() {
  $('hoje').textContent = cap(new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()));
  const hoje = hojeD(), esc1 = S.prog.config?.dia, doDia = esc1?.data === hoje ? esc1.mats : cicloDoDia(hoje);
  $('semana').innerHTML = semana(hoje, doDia);
  $('dia').innerHTML = !pronto ? '<li class="s">Carregando…</li>' : topicosDoDia(S.prog, hoje, doDia).map(t => `<li class="c-${t.materia.id}">${icoMat(t.materia)}<div><small>${t.materia.nome}</small><b>${t.nome}</b></div><label class="ck"><input type="checkbox" id="d-${t.id}" data-c="${t.id}" aria-label="Estudei ${t.nome}" ${S.prog[t.id]?.estudado ? 'checked' : ''} ${off(t.id)}>Estudei</label><button id="da-${t.id}" data-a="anotar" data-id="${t.id}" aria-label="Anotar em ${t.nome}" ${off(t.id)}>Anotar</button></li>`).join('') || '<li class="s">Nenhum tópico novo nas matérias escolhidas.</li>';
  $('dia-ops').innerHTML = MATERIAS.map(m => `<label class="c-${m.id}"><input type="checkbox" id="dm-${m.id}" data-m="${m.id}" ${doDia.includes(m.id) ? 'checked' : ''} ${off('config')}>${m.nome}</label>`).join('');
  $('cal').innerHTML = calendario();
  $('acertos').innerHTML = acertos();
  const rev = revisoesDoDia(S.prog, hojeD()), er = abertos().length;
  $('h-rev').innerHTML = rev.slice(0, 4).map(t => linhaRevisao(t, 'h')).join('') || semRevisao();
  $('h-mais').innerHTML = [rev.length > 4 && `<a href="#revisar">Ver as ${rev.length} revisões</a>`, er && `<a href="#erros">${plural(er, 'erro', 'erros')} para refazer</a>`].filter(Boolean).join(' · ');
  const t = $('busca').value.trim(), achados = t ? buscar(S.notas, t) : null;
  $('home').hidden = !!achados; $('achados').hidden = !achados;
  if (achados) { $('achados').innerHTML = `<h2>${plural(achados.length, 'resultado', 'resultados')}</h2><ul class="lin">${achados.slice(0, 60).map(a => linhaNota(a.nota, a.trecho)).join('') || '<li class="s">Nada com essas palavras. Tente só uma parte, como “licit”.</li>'}</ul>`; return; }
  $('mats').innerHTML = CADERNOS.map(m => {
    const r = resumo(m, S.prog), n = m.topicos.length;
    return `<li><a class="trilho c-${m.id}" href="#m-${m.id}">${icoMat(m)}<b>${m.nome}</b><small>${pronto ? contar(m) : '…'}</small>${n ? `<span class="qs"><span class="vh">${r.estudados} de ${n} tópicos estudados</span>${TOPICOS.filter(t => t.materia === m).map(t => `<i class="${S.prog[t.id]?.estudado ? 'f' : ''}" title="${t.nome}"></i>`).join('')}</span>` : ''}</a></li>`;
  }).join('');
  const rec = [...S.notas].sort((a, b) => b.mudado - a.mudado).slice(0, 4);
  $('recentes').innerHTML = rec.map(n => linhaNota(n, textoPuro(n.html || '').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').trim().slice(0, 160) || mat(n.materia).nome)).join('') || `<li class="s">${pronto ? 'Toque em Anotar para começar a primeira.' : 'Carregando…'}</li>`;
}

function telaMateria(id) {
  const m = mat(id), ns = S.notas.filter(n => n.materia === m.id).sort(ordem), er = abertos().filter(e => e.materia === m.id).length, r = resumo(m, S.prog), ts = TOPICOS.filter(t => t.materia === m);
  $('v-materia').className = 'c-' + m.id; $('m-ico').innerHTML = ic(m.id);
  $('m-nome').textContent = m.nome;
  $('m-info').textContent = !pronto ? 'Carregando…' : [contar(m), ts.length && `${r.estudados} de ${ts.length} tópicos estudados`].filter(Boolean).join(' · ');
  $('m-bil').innerHTML = r.feitas || er ? `<div class="bil">${r.feitas ? `<strong>${Math.round(r.certas / r.feitas * 100)}%</strong>de acerto em ${num.format(r.feitas)} questões` : ''}${er ? `<a href="#erros">${plural(er, 'erro', 'erros')} para refazer</a>` : ''}</div>` : '';
  $('m-res').disabled = !pronto;
  $('m-edital').hidden = !ts.length;
  $('m-tops').innerHTML = ts.map(t => {
    const p = S.prog[t.id] || {}, info = [p.estudado && `Estudado em ${br(p.estudado)}`, p.feitas && acerto(p)].filter(Boolean).join(' · ');
    return `<li><label class="ck"><input type="checkbox" id="c-${t.id}" data-c="${t.id}" ${p.estudado ? 'checked' : ''} ${off(t.id)}><span><b>${t.nome}</b>${info ? `<small>${info}</small>` : ''}</span></label><div class="b"><button class="q2" id="a-${t.id}" data-a="anotar" data-id="${t.id}" aria-label="Anotar em ${t.nome}" ${off(t.id)}>${ic('mais')}Anotar</button><button class="q2" id="q-${t.id}" data-a="questoes" data-id="${t.id}" aria-label="Questões de ${t.nome}" ${off(t.id)}>Questões</button></div><div class="fichas">${ns.filter(n => n.topico === t.id).map(ficha).join('')}</div></li>`;
  }).join('');
  const soltas = ns.filter(n => !top(n.topico));
  $('m-soltas').hidden = !soltas.length && !!ts.length;
  $('m-cols').classList.toggle('so', !ts.length || !soltas.length);
  $('m-soltas-t').textContent = ts.length ? 'Fora dos tópicos' : 'Anotações';
  $('m-notas').innerHTML = soltas.map(n => linhaNota(n)).join('') || `<li class="s">${pronto ? 'Nada anotado aqui ainda.' : 'Carregando…'}</li>`;
}

function telaErros() {
  const fm = $('e-mat').value, fs = $('e-sit').value, tem = S.erros.length;
  const daMat = S.erros.filter(e => !fm || e.materia === fm), vis = daMat.filter(e => fs === 'todos' || !!e.resolvido === (fs === 'feitos'))
    .sort((a, b) => (b.vezes || 1) - (a.vezes || 1) || b.criado - a.criado);
  const conta = {}; daMat.forEach(e => { if (e.motivo) conta[e.motivo] = (conta[e.motivo] || 0) + 1; });
  const mot = Object.entries(conta).sort((a, b) => b[1] - a[1]);
  $('e-novo').disabled = !pronto; $('e-filtros').hidden = !tem;
  $('e-info').textContent = !pronto ? 'Carregando…' : tem ? `${plural(abertos().length, 'questão', 'questões')} para refazer, ${plural(tem - abertos().length, 'já acertada', 'já acertadas')}.` : 'Nenhum erro anotado ainda.';
  $('e-motivos').innerHTML = mot.length ? `<h2>Por que você erra</h2>${mot.map(([k, v]) => `<div class="mot"><span>${esc(k)}</span><span class="bar"><i style="width:${v / mot[0][1] * 100}%"></i></span><b>${v}</b></div>`).join('')}` : '';
  const ab = new Set([...document.querySelectorAll('#e-lista details[open]')].map(d => d.id));
  $('e-lista').innerHTML = vis.map(cartaoErro).join('') || (!pronto ? '' : tem ? '<p class="s">Nenhum erro com esse filtro.</p>' : `<div class="vazio"><div><h2>Errou uma questão? Traga para cá.</h2><p>Anote a questão, o que você marcou e a regra certa. A resposta fica escondida para você refazer depois, e o app mostra por que você mais erra.</p></div></div>`);
  ab.forEach(i => { const d = $(i); if (d) d.open = true; });
}

function linhaRevisao(t, onde) {
  const p = S.prog[t.id], d = diasEntre(p.proxima, hojeD()), ns = S.notas.filter(n => n.topico === t.id).sort(ordem);
  return `<li class="c-${t.materia.id}"><div class="cresce"><b>${t.nome}</b><small>${[t.materia.nome, `${+p.revisoes + 1}ª revisão`, d && `atrasada ${plural(d, 'dia', 'dias')}`, p.feitas && acerto(p)].filter(Boolean).join(' · ')}</small><div class="fichas">${ns.map(ficha).join('')}</div></div><button class="p" id="${onde}-${t.id}" data-a="revisei" data-id="${t.id}" ${off(t.id)}>Revisei</button></li>`;
}
const semRevisao = () => `<li class="s">${!pronto ? 'Carregando…' : TOPICOS.some(t => S.prog[t.id]?.estudado) ? 'Nada para revisar hoje.' : 'Nenhuma revisão ainda. Marque um tópico como estudado e ele aparece aqui no dia seguinte.'}</li>`;

// Panorama: só entram matérias com questões somadas, da menor para a maior porcentagem.
function acertos() {
  const l = MATERIAS.map(m => ({ m, ...resumo(m, S.prog) })), com = l.filter(x => x.feitas).map(x => ({ ...x, pc: Math.round(x.certas / x.feitas * 100) })).sort((a, b) => a.certas / a.feitas - b.certas / b.feitas), sem = l.filter(x => !x.feitas);
  const f = com.reduce((s, x) => s + x.feitas, 0), c = com.reduce((s, x) => s + x.certas, 0);
  return `<h2>Seus acertos</h2>${!f ? `<p class="s">${pronto ? 'Some as questões que você fizer na página de cada matéria.' : 'Carregando…'}</p>` : `<p class="geral"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="18"/><circle cx="21" cy="21" r="18" pathLength="100" stroke-dasharray="${c / f * 100} 100"/></svg><strong>${Math.round(c / f * 100)}%</strong><span>${num.format(c)} de ${num.format(f)} questões certas</span></p>
  ${com.map(x => `<a class="ac c-${x.m.id}" href="#m-${x.m.id}"><span>${x.m.nome}</span><span class="bar"><i style="width:${x.pc}%"></i></span><b>${x.pc}%</b></a>`).join('')}${sem.length ? `<p class="s" style="margin-top:8px">Ainda sem questões: ${sem.map(x => x.m.nome).join(', ')}.</p>` : ''}`}`;
}

function telaRevisar() {
  const hoje = hojeD(), rev = revisoesDoDia(S.prog, hoje), er = abertos().length, cfg = S.prog.config || {};
  $('rev').innerHTML = rev.map(t => linhaRevisao(t, 'v')).join('') || semRevisao();
  const dias = {}; TOPICOS.forEach(t => { const d = S.prog[t.id]?.proxima; if (d > hoje) (dias[d] ||= []).push(t.nome); });
  const prox = Object.keys(dias).sort().slice(0, 5);
  $('rev-prox').innerHTML = prox.length ? `<h2>Próximos dias</h2>${prox.map(d => `<div class="dia"><b>${fmtDia.format(lerData(d)).replace(/\./g, '')}</b><span>${dias[d].join('; ')}</span></div>`).join('')}` : '';
  $('rev-cal').innerHTML = calendario();
  $('rev-erros').innerHTML = er ? `<a href="#erros">${plural(er, 'erro', 'erros')} para refazer</a>` : '';
  if (document.activeElement !== $('prova')) $('prova').value = cfg.prova || '';
  $('prova').disabled = !pronto;
}

// ---------- editor ----------
// Cada anotação tem no máximo uma gravação em andamento; o que for digitado no meio espera na fila.
let ed = null, espera;
const fila = {}, indo = new Set();
const estado = t => { $('n-estado').textContent = t; };
const nota = id => S.notas.find(n => n.id === id);
const pendente = id => !!fila[id] || indo.has(id) || (ed?.id === id && !!espera);

function lerEditor() {
  return { ...nota(ed.id), ...lerAlvo($('n-alvo').value), id: undefined, titulo: $('n-tit').value.replace(/\s+/g, ' ').trim(), tipo: $('n-tipo').value, html: limpar($('editor').innerHTML), mudado: Date.now() };
}
function mudou() { if (!ed || !pronto) return; estado('Salvando…'); clearTimeout(espera); espera = setTimeout(enviar, 900); }
function enviar() {
  if (!espera) return;
  clearTimeout(espera); espera = null;
  const { id: _, ...d } = lerEditor();
  ed.mudado = d.mudado; fila[ed.id] = d;
  S.notas = S.notas.map(n => n.id === ed.id ? { ...d, id: ed.id } : n);
  despachar(ed.id);
}
async function despachar(id) {
  if (indo.has(id)) return;
  indo.add(id);
  while (fila[id]) {
    const d = fila[id]; delete fila[id];
    try { await col.notas.doc(id).set(d); if (ed?.id === id && !espera && !fila[id]) estado('Salvo'); }
    catch (e) { fila[id] ||= d; if (ed?.id === id) estado('Não salvou. Vou tentar de novo em 5 segundos.'); setTimeout(() => despachar(id), 5000); break; }
  }
  indo.delete(id);
}

function carregarNota(n, rascunho) {
  ed = { id: n.id, mudado: n.mudado };
  const d = rascunho || n;
  $('n-tit').value = d.titulo; $('n-tipo').value = d.tipo; $('n-alvo').innerHTML = opcoes(`${d.materia}|${d.topico || ''}`);
  $('editor').contentEditable = editavel();
  if (editavel()) $('editor').innerHTML = limpar(d.html || '') || '<p><br></p>';
  else { $('editor').textContent = textoPuro(d.html || ''); $('aviso').textContent = 'O editor não carregou. Recarregue a página para escrever.'; }
  $('n-tit').readOnly = !editavel(); $('n-origem').textContent = n.origem || '';
  estado('');
  if (rascunho) mudou();
}
function altura() { const t = $('n-tit'); t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
function telaNota(id) {
  const n = nota(id);
  $('n-corpo').hidden = !n; $('n-falta').hidden = !!n;
  if (!n) { ed = null; $('n-falta').textContent = pronto ? 'Esta anotação não existe mais.' : 'Carregando…'; return; }
  if (ed?.id !== id) { carregarNota(n); $('toast').hidden = true; }
  else if (n.mudado !== ed.mudado && !pendente(id)) carregarNota(n); // mudou em outro aparelho
  altura();
  $('v-nota').className = 'c-' + mat(n.materia).id;
  $('n-volta').href = '#m-' + n.materia; $('n-volta').lastElementChild.textContent = mat(n.materia).nome;
  $('n-resumir').hidden = n.tipo === 'resumo';
  const irmas = n.topico ? S.notas.filter(x => x.topico === n.topico && x.id !== id).sort(ordem) : [], er = S.erros.filter(e => n.topico ? e.topico === n.topico : e.materia === n.materia && !e.topico);
  const ab = new Set([...document.querySelectorAll('#n-mais details[open]')].map(d => d.id));
  $('n-mais').innerHTML = (irmas.length ? `<h2>Mais deste tópico</h2>${irmas.map(x => `<details id="x-${esc(x.id)}"><summary>${esc(x.titulo)}${tag(x)}</summary><div class="texto">${editavel() ? limpar(x.html || '') : esc(textoPuro(x.html || ''))}</div><a href="#n-${esc(x.id)}">Abrir para editar</a></details>`).join('')}` : '')
    + (er.length ? `<h2>Erros neste tópico</h2>${er.map(cartaoErro).join('')}` : '');
  ab.forEach(i => { const d = $(i); if (d) d.open = true; });
}

async function criarNota(materia, topico, tipo, extra = {}) {
  const id = novoId('n'), agora = Date.now();
  const d = { titulo: '', materia, topico, tipo, html: '', criado: agora, mudado: agora, ...extra };
  if (!await gravar('notas', id, d)) return;
  if (!nota(id)) S.notas = [...S.notas, { ...d, id }];
  location.hash = 'n-' + id;
  setTimeout(() => (d.titulo ? $('editor') : $('n-tit')).focus(), 60);
}
// Ponto de partida do resumo: os títulos da anotação e, dentro deles, só o que está marcado com marca-texto.
function esqueleto(html) {
  const d = new DOMParser().parseFromString(limpar(html), 'text/html'), temMarca = !!d.querySelector('mark');
  let o = '', itens = [], tit = '', pai = null;
  const fecha = () => { if (tit || itens.length) if (!temMarca || itens.length) o += `${tit ? `<h3>${esc(tit)}</h3>` : ''}<ul>${(itens.length ? itens : ['<br>']).map(i => `<li>${i}</li>`).join('')}</ul>`; itens = []; };
  d.querySelectorAll(temMarca ? 'h2,h3,mark' : 'h2').forEach(e => {
    if (e.tagName !== 'MARK') { fecha(); tit = e.textContent; pai = null; return; }
    if (e.closest('h2,h3')) return;
    const b = e.closest('li,p,td,th,blockquote,div') || d.body; // destaques da mesma frase viram um item só
    if (b === pai) itens.push(`${itens.pop()} ${esc(e.textContent)}`.replace(/\s+/g, ' ')); else itens.push(esc(e.textContent));
    pai = b;
  });
  fecha();
  return o;
}

// Marca-texto: envolve cada pedaço de texto selecionado, para não quebrar listas e tabelas.
function marcar() {
  const s = getSelection(); if (!s.rangeCount || s.isCollapsed || !$('editor').contains(s.anchorNode) || !$('editor').contains(s.focusNode)) return avisar('Selecione o texto que você quer marcar.');
  const r = s.getRangeAt(0), raiz = r.commonAncestorContainer, nos = [];
  if (raiz.nodeType === 3) nos.push(raiz);
  else { const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT); while (w.nextNode()) if (r.intersectsNode(w.currentNode)) nos.push(w.currentNode); }
  const partes = nos.map(n => [n, n === r.startContainer ? r.startOffset : 0, n === r.endContainer ? r.endOffset : n.length]).filter(([n, a, b]) => b > a && n.data.slice(a, b).trim());
  if (!partes.length) return;
  if (partes.every(([n]) => n.parentElement.closest('mark'))) new Set(partes.map(([n]) => n.parentElement.closest('mark'))).forEach(m => m.replaceWith(...m.childNodes));
  else partes.forEach(([n, a, b]) => { if (n.parentElement.closest('mark')) return; if (b < n.length) n.splitText(b); const t = a ? n.splitText(a) : n, m = document.createElement('mark'); t.replaceWith(m); m.append(t); });
  s.removeAllRanges(); mudou();
}
const CMD = {
  h2: () => bloco('h2'), h3: () => bloco('h3'), b: () => document.execCommand('bold'), ul: () => document.execCommand('insertUnorderedList'),
  ol: () => document.execCommand('insertOrderedList'), marca: marcar, desfaz: () => document.execCommand('undo'), refaz: () => document.execCommand('redo'),
};
function bloco(t) { const a = getSelection().anchorNode, e = a && (a.nodeType === 1 ? a : a.parentElement).closest(t); document.execCommand('formatBlock', false, e && $('editor').contains(e) ? 'p' : t); }

// ---------- diálogos ----------
function abrirErro(e, base = {}) {
  erroId = e?.id || null;
  const d = e || base;
  $('er-t').textContent = e ? 'Editar erro' : 'Anotar erro';
  $('er-alvo').innerHTML = opcoes(`${d.materia || $('e-mat').value || 'adm'}|${d.topico || ''}`);
  for (const k of ['questao', 'marquei', 'certa', 'regra', 'fonte']) $('er-' + k).value = d[k] || '';
  $('er-motivo').value = d.motivo || ''; $('er-excluir').hidden = !e;
  if (!$('er').open) $('er').showModal();
}
function abrirQuestoes(id, f = '', c = '') {
  const p = S.prog[id] || {}; questoesDe = id;
  $('qt').textContent = top(id).nome;
  $('qinfo').textContent = p.feitas ? `Até agora: ${p.certas} certas em ${p.feitas}.` : 'Nenhuma questão somada neste tópico.';
  $('nf').value = f; $('nc').value = c; $('nc').setCustomValidity(''); $('qz').hidden = !p.feitas;
  if (!$('qd').open) $('qd').showModal();
}

// ---------- rotas e render ----------
function rota() {
  const h = location.hash.slice(1);
  if (h.startsWith('n-')) return ['nota', h.slice(2)];
  if (h.startsWith('m-')) return ['materia', h.slice(2)];
  return [h === 'erros' || h === 'revisar' ? h : 'caderno'];
}
function render() {
  const [v, id] = rota(), foco = document.activeElement?.id;
  for (const x of ['caderno', 'materia', 'nota', 'erros', 'revisar']) $('v-' + x).hidden = x !== v;
  document.querySelectorAll('nav a').forEach(a => a.toggleAttribute('aria-current', a.hash === '#' + v));
  if (v === 'caderno') telaCaderno(); else if (v === 'materia') telaMateria(id); else if (v === 'nota') telaNota(id); else if (v === 'erros') telaErros(); else telaRevisar();
  const er = abertos().length, rv = revisoesDoDia(S.prog, hojeD()).length, est = TOPICOS.filter(t => S.prog[t.id]?.estudado).length, prova = S.prog.config?.prova, d = prova ? diasEntre(hojeD(), prova) : -1;
  $('n-er').textContent = er || ''; $('n-rv').textContent = rv || '';
  const aqui = v === 'materia' ? mat(id).id : v === 'nota' ? nota(id)?.materia : '';
  $('lado-mats').innerHTML = CADERNOS.map(m => `<li><a class="c-${m.id}" href="#m-${m.id}" ${aqui === m.id ? 'aria-current="true"' : ''}>${ic(m.id)}${m.nome}</a></li>`).join('');
  $('nova').disabled = !pronto;
  $('placar').textContent = pronto ? [`${est} de ${TOPICOS.length} tópicos estudados`, plural(S.notas.length, 'anotação', 'anotações'), d >= 0 && (d ? `${plural(d, 'dia', 'dias')} até a prova` : 'A prova é hoje')].filter(Boolean).join(' · ') : 'Assistente Legislativo I, Câmara de Porto Alegre';
  if (foco && document.activeElement?.id !== foco) $(foco)?.focus({ preventScroll: true });
}

// ---------- eventos ----------
document.querySelector('main').addEventListener('click', e => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const id = b.dataset.id, er = S.erros.find(x => x.id === id), semId = ({ id: _, ...r }) => r;
  if (b.dataset.a === 'anotar') { const t = top(id), n = S.notas.filter(x => x.topico === id); n.length === 1 ? location.hash = 'n-' + n[0].id : criarNota(t.materia.id, id, 'anotacao', { titulo: n.length ? '' : t.nome }); }
  else if (b.dataset.a === 'questoes') abrirQuestoes(id);
  else if (b.dataset.a === 'revisei') { const n = revisar(S.prog[id], hojeD()); progresso(id, n, n.proxima ? `Revisado. A próxima é em ${br(n.proxima)}.` : 'Revisões deste tópico completas.'); }
  else if (b.dataset.a === 'editar') abrirErro(er);
  else if (b.dataset.a === 'acertei') gravar('erros', id, { ...semId(er), resolvido: hojeD() }, 'Boa! Saiu da lista de refazer.', () => gravar('erros', id, semId(er)));
  else if (b.dataset.a === 'errei') gravar('erros', id, { ...semId(er), vezes: (er.vezes || 1) + 1 }, 'Anotado. Ele sobe na lista.', () => gravar('erros', id, semId(er)));
});
document.querySelector('main').addEventListener('change', e => {
  const { c: id, m } = e.target.dataset;
  if (m) gravar('prog', 'config', { ...S.prog.config, dia: { data: hojeD(), mats: [...$('dia-ops').querySelectorAll(':checked')].map(x => x.dataset.m) } });
  if (!id) return;
  const { estudado, revisoes, proxima, ...resto } = S.prog[id] || {};
  e.target.checked ? progresso(id, estudar(S.prog[id] || {}, hojeD()), 'Estudado. A revisão entra amanhã.') : progresso(id, resto, 'Estudo desmarcado.');
});
$('nova').onclick = () => { // na matéria aberta; fora dela, na última usada
  const [v, id] = rota(), m = v === 'materia' ? mat(id).id : (v === 'nota' && nota(id) || [...S.notas].sort((a, b) => b.mudado - a.mudado)[0])?.materia || 'adm';
  criarNota(m, null, 'anotacao');
};
$('m-res').onclick = () => criarNota(mat(rota()[1]).id, null, 'resumo');
$('busca').oninput = telaCaderno;
$('e-mat').innerHTML = `<option value="">Todas</option>${CADERNOS.map(m => `<option value="${m.id}">${m.nome}</option>`).join('')}`;
$('e-mat').onchange = $('e-sit').onchange = telaErros;
$('e-novo').onclick = () => abrirErro();
$('er-motivo').innerHTML = `<option value="">Escolher</option>${MOTIVOS.map(m => `<option>${m}</option>`).join('')}`;

$('barra').addEventListener('mousedown', e => e.preventDefault()); // mantém a seleção do texto
$('barra').addEventListener('click', e => { const b = e.target.closest('button'); if (b && ed) { CMD[b.dataset.cmd](); if (b.dataset.cmd !== 'marca') $('editor').focus(); mudou(); } });
$('editor').addEventListener('input', mudou);
$('editor').addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'h') { e.preventDefault(); marcar(); } });
$('editor').addEventListener('paste', e => {
  e.preventDefault();
  const h = e.clipboardData.getData('text/html');
  h ? document.execCommand('insertHTML', false, limpar(h)) : document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
});
$('n-tit').addEventListener('input', altura);
addEventListener('resize', altura);
document.fonts.ready.then(altura);
$('n-tit').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('editor').focus(); } });
$('n-tit').oninput = $('n-tipo').onchange = $('n-alvo').onchange = mudou;
$('n-resumir').onclick = () => { enviar(); const n = nota(ed.id); criarNota(n.materia, n.topico, 'resumo', { titulo: 'Resumo: ' + n.titulo, html: esqueleto(n.html || '') }); };
$('n-erro').onclick = () => { const n = nota(ed.id); abrirErro(null, { materia: n.materia, topico: n.topico }); };
$('n-excluir').onclick = async () => {
  enviar();
  const { id, ...d } = nota(ed.id);
  if (pendente(id)) return avisar('Espere terminar de salvar e tente de novo.');
  if (await gravar('notas', id, null, 'Anotação excluída.', () => gravar('notas', id, d))) location.hash = 'm-' + d.materia;
};

$('erf').onsubmit = async e => {
  e.preventDefault();
  const { id, ...velho } = S.erros.find(x => x.id === erroId) || {}, d = { ...velho, ...lerAlvo($('er-alvo').value), motivo: $('er-motivo').value };
  for (const k of ['questao', 'marquei', 'certa', 'regra', 'fonte']) d[k] = $('er-' + k).value.trim();
  if (!d.questao) { $('er-questao').value = ''; return $('er-questao').reportValidity(); }
  if (!id) Object.assign(d, { data: hojeD(), criado: Date.now(), vezes: 1, resolvido: null });
  $('er-ok').disabled = true;
  const ok = await gravar('erros', id || novoId('e'), d, id ? 'Erro atualizado.' : 'Erro anotado.');
  $('er-ok').disabled = false;
  $('er-falha').textContent = ok ? '' : 'Não consegui salvar. Seu texto continua aqui; tente de novo.';
  if (ok) $('er').close();
};
$('er-excluir').onclick = async () => { const { id, ...d } = S.erros.find(x => x.id === erroId); $('er').close(); gravar('erros', id, null, 'Erro excluído.', () => gravar('erros', id, d)); };
$('er-x').onclick = () => $('er').close();
$('nf').oninput = $('nc').oninput = () => $('nc').setCustomValidity(+$('nc').value > +$('nf').value ? 'Os acertos não podem passar das questões feitas.' : '');
$('qf').onsubmit = e => {
  e.preventDefault();
  const p = S.prog[questoesDe] || {}, f = +$('nf').value, c = +$('nc').value;
  progresso(questoesDe, { ...p, feitas: (p.feitas || 0) + f, certas: (p.certas || 0) + c }, `${c} de ${f} somadas.`); $('qd').close();
};
$('qx').onclick = () => $('qd').close();
$('qz').onclick = () => { progresso(questoesDe, { ...S.prog[questoesDe], feitas: 0, certas: 0 }, 'Questões zeradas.'); $('qd').close(); };
$('prova').onchange = () => gravar('prog', 'config', { ...S.prog.config, prova: $('prova').value });
$('desf').onclick = () => { $('toast').hidden = true; desfazer?.(); };

$('pula').onclick = () => $('conteudo').focus();
addEventListener('hashchange', () => { enviar(); if (rota()[0] !== 'nota') ed = null; render(); scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { document.hidden ? enviar() : render(); });
addEventListener('pagehide', enviar);

// ---------- início ----------
const CAMPOS = ['er-questao', 'er-marquei', 'er-certa', 'er-regra', 'er-fonte', 'er-motivo', 'er-alvo'];
async function iniciar(h) {
  if (h?.busca) $('busca').value = h.busca;
  render();
  const falha = t => { pronto = false; clearTimeout(aviso); $('aviso').textContent = t; render(); };
  const aviso = setTimeout(() => { $('aviso').textContent = 'Está demorando para carregar. Confira a internet; suas anotações continuam salvas.'; }, 10000);
  const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]), uid = await user?.id();
  if (!db || !uid) return falha('Entre na sua conta do Claude para carregar e salvar suas anotações.');
  const raiz = 'data/users/' + uid, vivo = new Set();
  col = { prog: db.collection(raiz), notas: db.collection(raiz + '/lists/notas'), erros: db.collection(raiz + '/lists/erros') };
  for (const k in col) col[k].onSnapshot(s => {
    const ds = s.docs.map(d => ({ ...d.data(), id: d.id }));
    if (k === 'prog') S.prog = Object.fromEntries(ds.map(({ id, ...d }) => [id, d]));
    else if (k === 'erros') S.erros = ds;
    else S.notas = ds.map(n => pendente(n.id) ? nota(n.id) || n : n); // não troca o que ainda está sendo salvo
    if (!s.metadata.fromCache) vivo.add(k);
    if (!pronto && vivo.size === 3) {
      pronto = true; clearTimeout(aviso); $('aviso').textContent = '';
      if (h?.nota && nota(h.nota.id) && rota()[1] === h.nota.id) carregarNota(nota(h.nota.id), h.nota);
      if (h?.erro) { abrirErro(S.erros.find(x => x.id === h.erro.id)); CAMPOS.forEach((c, i) => $(c).value = h.erro.v[i]); }
      if (h?.quest) abrirQuestoes(...h.quest);
    }
    render();
  }, () => falha('Perdi a conexão com suas anotações. Recarregue a página.'));
}
window.claude?.hot?.snapshot(() => ({
  busca: $('busca').value,
  nota: ed && pendente(ed.id) ? { ...lerEditor(), id: ed.id } : null,
  erro: $('er').open ? { id: erroId, v: CAMPOS.map(c => $(c).value) } : null,
  quest: $('qd').open ? [questoesDe, $('nf').value, $('nc').value] : null,
}));
window.claude?.hot?.ready ? window.claude.hot.ready(iniciar) : iniciar(window.claude?.hot?.data);
}
