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
| `logica.js` | Matérias, tópicos, ciclo do dia, revisões e busca |
| `logica.test.js` | Testes da lógica |

Para testar a lógica: `node logica.test.js`

## Limite atual

O login e o banco de dados são os do Claude (`window.claude`). Aberto fora de lá, o app aparece, mas não carrega nem salva anotações. Para funcionar em site próprio, falta trocar essa parte por outro banco com login.

Os ids dos tópicos (como `port-0`) guardam o progresso salvo. Acrescente tópicos só no fim de cada lista, sem reordenar.
