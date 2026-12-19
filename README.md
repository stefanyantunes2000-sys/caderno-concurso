# Caderno de estudos para concurso

App para organizar o estudo por matéria e tópico do edital. Os tópicos atuais são do edital 01/2022 da Câmara Municipal de Porto Alegre (Assistente Legislativo I).

- Tela inicial com a semana, as matérias do dia, as revisões e a porcentagem de acertos
- Anotações com marca-texto e resumos criados a partir dos destaques
- Caderno de erros com a resposta escondida para refazer
- Revisão 1, 7 e 30 dias depois do estudo

## Como funciona

HTML, CSS e JavaScript puros, sem etapa de build.

| Arquivo | O que tem |
|---|---|
| `index.html` | Estrutura das telas e ícones |
| `estilo.css` | Visual, tema claro e escuro |
| `app.js` | Telas, editor e gravação |
| `nuvem.js` | Login e banco no site próprio (Supabase) |
| `banco.sql` | Tabela e regras de acesso do banco |
| `app.webmanifest`, `icone*` | Ícones e instalação no celular |
| `logica.js` | Matérias, tópicos, ciclo do dia, revisões e busca |
| `logica.test.js` | Testes da lógica |

Para testar a lógica: `node logica.test.js`

## Onde os dados ficam

Dentro do Claude, o app usa o login e o banco de lá (`window.claude`). No site próprio, o `nuvem.js` oferece a mesma interface sobre o Supabase, então o `app.js` é igual nos dois lugares. Cada conta só lê e altera os próprios dados, pelas regras em `banco.sql`. A chave em `nuvem.js` é a pública.

Para abrir o cadastro a outras pessoas, é preciso configurar um serviço de e-mail (SMTP) no Supabase. O padrão só envia para quem faz parte da organização.

Os ids dos tópicos (como `port-0`) guardam o progresso salvo. Acrescente tópicos só no fim de cada lista, sem reordenar.
