// No site próprio, login e banco são do Supabase. Aqui eles ganham a mesma forma do db e do user do Claude,
// para o app.js servir aos dois lugares. A chave abaixo é pública: quem protege os dados são as regras do banco.
if (!window.claude) {
  const ENDERECO = 'https://fcjlyffuqfabdxtggwww.supabase.co', CHAVE = 'sb_publishable_q_p9OW9g00kdMECdlbjXYw_lc1Nj86T';
  const $ = i => document.getElementById(i), aqui = location.origin + location.pathname;
  const recuperando = new URLSearchParams(location.search).has('nova'), linkRuim = /error(_code)?=/.test(location.search + location.hash);
  let sb, modo, uid, abrir;
  const conta = new Promise(r => abrir = r);

  // ---------- entrada ----------
  const TELAS = {
    entrar: ['Entrar', 'Entrar', 'Bom te ver de novo.'],
    criar: ['Criar conta', 'Criar conta', 'Enviamos um link para confirmar o e-mail.'],
    esqueci: ['Trocar a senha', 'Enviar link', 'Enviamos um link para escolher outra senha.'],
    nova: ['Nova senha', 'Salvar senha', 'Escolha a senha que você vai usar daqui em diante.'],
  };
  const ERROS = {
    invalid_credentials: 'E-mail ou senha não conferem.', email_not_confirmed: 'Falta confirmar o e-mail. Abra o link que enviamos.',
    email_address_not_authorized: 'O cadastro ainda não está aberto para este e-mail.', email_address_invalid: 'Esse e-mail não parece válido. Confira se digitou certo.', signup_disabled: 'O cadastro está fechado no momento.',
    over_email_send_rate_limit: 'Enviamos e-mails demais agora há pouco. Tente de novo em uma hora.', over_request_rate_limit: 'Muitas tentativas. Espere alguns minutos.',
    weak_password: 'Essa senha é fácil de adivinhar. Use pelo menos 8 caracteres, com letras e números.', same_password: 'Escolha uma senha diferente da atual.',
  };
  const dizer = (t, ruim) => { $('l-msg').textContent = t; $('l-msg').classList.toggle('ruim', !!ruim); };
  function tela(m, msg = '', ruim) {
    modo = m; $('entrar').hidden = false;
    [$('l-tit').textContent, $('l-ok').textContent, $('l-sub').textContent] = TELAS[m];
    $('l-campo-email').hidden = $('l-email').disabled = m === 'nova';
    $('l-campo-senha').hidden = $('l-senha').disabled = m === 'esqueci';
    $('l-senha').autocomplete = m === 'entrar' ? 'current-password' : 'new-password';
    $('l-senha').minLength = m === 'entrar' ? 1 : 8;
    document.querySelectorAll('#entrar [data-m]').forEach(b => b.hidden = m === 'nova' || b.dataset.m === m);
    dizer(msg, ruim);
  }
  function entrou(id) { if (uid) return; uid = id; $('entrar').hidden = true; $('app').hidden = $('sair').hidden = false; abrir(id); }

  $('lf').onsubmit = async e => {
    e.preventDefault();
    const email = $('l-email').value.trim(), password = $('l-senha').value, emailRedirectTo = aqui;
    $('l-ok').disabled = true; dizer('');
    const { data, error } = await ({
      entrar: () => sb.auth.signInWithPassword({ email, password }),
      criar: () => sb.auth.signUp({ email, password, options: { emailRedirectTo } }),
      esqueci: () => sb.auth.resetPasswordForEmail(email, { redirectTo: aqui + '?nova=1' }),
      nova: () => sb.auth.updateUser({ password }),
    })[modo]().catch(error => ({ error }));
    $('l-ok').disabled = false;
    if (error) return dizer(ERROS[error.code] || 'Não consegui conectar. Confira a internet e tente de novo.', true);
    $('l-senha').value = '';
    if (modo === 'nova') { history.replaceState(null, '', aqui); entrou(data.user.id); }
    else if (modo === 'esqueci') dizer(`Se houver uma conta com ${email}, o link chega em instantes. Olhe também o spam.`);
    else if (modo === 'criar' && !data.session) tela('entrar', `Enviamos um link para ${email}. Abra para confirmar e depois entre aqui. Se você já tinha conta, é só entrar.`);
  };
  $('entrar').addEventListener('click', e => { const m = e.target.closest('[data-m]')?.dataset.m; if (m) { tela(m); $(m === 'nova' ? 'l-senha' : 'l-email').focus(); } });
  $('sair').onclick = async () => { await Promise.allSettled([...voo]); await sb.auth.signOut({ scope: 'local' }); };

  // ---------- banco ----------
  // shortcut: outro aparelho só aparece ao voltar para a aba; usar o Realtime se precisar ser na hora.
  let mem = { prog: {}, notas: {}, erros: {} }, escritas = 0, carga;
  const ouvem = {}, voo = new Set();
  const emitir = c => ouvem[c]?.[0]({ metadata: { fromCache: false }, docs: Object.entries(mem[c]).map(([id, d]) => ({ id, data: () => d })) });
  async function buscarTudo() {
    const antes = escritas, novo = { prog: {}, notas: {}, erros: {} };
    for (let i = 0; ; i += 1000) {
      const { data, error } = await sb.from('docs').select('colecao,id,dado').eq('user_id', uid).order('colecao').order('id').range(i, i + 999);
      if (error) throw error;
      data.forEach(x => novo[x.colecao][x.id] = x.dado);
      if (data.length < 1000) break;
    }
    if (antes !== escritas) return buscarTudo(); // algo foi salvo no meio: esta leitura já está velha
    mem = novo; Object.keys(mem).forEach(emitir);
  }
  function escrever(pedido, depois) {
    const p = (async () => { const { error } = await pedido; if (error) throw error; escritas++; depois(); })();
    voo.add(p); p.catch(() => {}).finally(() => voo.delete(p));
    return p;
  }
  const db = { collection: caminho => {
    const fim = caminho.split('/').pop(), c = fim === 'notas' || fim === 'erros' ? fim : 'prog';
    return {
      onSnapshot(f, falha) { ouvem[c] = [f, falha]; carga ||= buscarTudo().catch(() => Object.values(ouvem).forEach(o => o[1]())); },
      doc: id => ({
        set: dado => { const d = structuredClone(dado); return escrever(sb.from('docs').upsert({ user_id: uid, colecao: c, id, dado: d }), () => { mem[c][id] = d; emitir(c); }); },
        delete: () => escrever(sb.from('docs').delete().match({ user_id: uid, colecao: c, id }), () => { delete mem[c][id]; emitir(c); }),
      }),
    };
  } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden && carga) carga.then(buscarTudo).catch(() => {}); });

  // ---------- início ----------
  $('app').hidden = true;
  window.claude = { use: async q => q === 'db' ? (await conta, db) : { id: () => conta } };
  const s = document.createElement('script');
  Object.assign(s, { src: 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.1/dist/umd/supabase.js', integrity: 'sha384-FwcSWLQVADltHPNUvAcFYVAWQOxfo21+ooyn1d4/w2k41CctUzs4Fn9o3nO11RE7', crossOrigin: 'anonymous' });
  s.onerror = () => { tela('entrar', 'Não consegui carregar. Confira a internet e recarregue a página.', true); $('l-ok').disabled = true; };
  s.onload = () => {
    sb = supabase.createClient(ENDERECO, CHAVE, { auth: { flowType: 'pkce' } });
    sb.auth.onAuthStateChange((ev, sessao) => {
      if (ev === 'SIGNED_OUT') { if (uid) location.reload(); return; }
      if (sessao && !recuperando) entrou(sessao.user.id);
      else if (sessao && !uid) tela('nova');
      else if (ev === 'INITIAL_SESSION') { if (linkRuim || recuperando) history.replaceState(null, '', aqui); tela(recuperando ? 'esqueci' : 'entrar', linkRuim || recuperando ? 'Esse link venceu ou foi aberto em outro navegador. Entre com sua senha ou peça outro link.' : '', true); }
    });
  };
  document.head.append(s);
}
