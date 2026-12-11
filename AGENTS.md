# triagem-api

API de teste (funções da Vercel em TypeScript) que aplica a Matriz de Decisão v1 a respostas fictícias da equipe. Spec: `specs/001-api-teste-matriz/`.

> **Tier**: 2 (API sem estado; dado de saúde só fictício e nunca guardado) · **Entrega**: 18/12/2026 · Somente para teste, não emite diagnóstico.

## Comandos de verificação

```bash
npm ci
npm run typecheck
npm run lint                          # oxlint; aviso também reprova
npm run format                        # formata com Prettier (aspas simples, 100 colunas; .md fica de fora)
npm run format:check                  # só confere a formatação
npm test                              # todos
npx vitest run test/matriz.test.ts    # um arquivo
npm run dev                           # http://localhost:3000/api/saude
```
O CI (`testes.yml`) confere formatação, lint, tipos e testes a cada push na `main` e em todo PR. Depois de cada deploy de produção na Vercel, o `smoke.yml` confere https://triagem-api.vercel.app/api/saude e /api/matriz; também dá para rodar à mão na aba Actions.

## Armadilhas

- **Fonte de verdade**: PDF da Fase 2 v2.0 e escopo v3.0, resumidos em `.specify/memory/constitution.md` e `specs/`. Não crie nem "melhore" regra clínica; lacuna vira pergunta na issue, não código.
- **Aviso em todo resultado**: nunca remova nem encurte os avisos de não diagnóstico, de 192 (SAMU) e de matriz sem validação.
- **Nada é guardado**: sem banco, `localStorage`, `sessionStorage`, cookies, URL ou `console.log` com respostas.
- **Resultado automático só como teste**: desde 11/12/2026 o link oficial chama esta API e mostra o nível em modo teste (PM-03); toda resposta leva `modoTeste: true` e todos os `avisos`.
- **Regras espelhadas**: `src/matriz.ts` tem as mesmas regras de `src/matriz.js` do `triagem-motor`. Mudou aqui, muda lá no mesmo dia.
- **Contrato espelhado**: o front copia os tipos em `src/tipos.ts` do `triagem-front-api`. Campo novo ou renomeado muda os três repositórios.
- **Toda resposta HTTP**, inclusive de erro, leva `modoTeste: true` e `avisos`.
- **Sem framework e sem dependência de produção**: cada arquivo em `api/` é uma rota da Vercel.

## Como trabalhar

1. Leia a constituição e o `tasks.md` da feature em `specs/`. Escolha **uma** tarefa ou issue aberta.
2. Rode os comandos de verificação acima antes de mudar algo. Se já falham, conserte isso primeiro.
3. Branch `issue-NUMERO`. Escreva o teste que falha, depois o código.
4. Não afrouxe nem apague teste para passar. Se o teste parece errado, pare e pergunte na issue.
5. Nada fora do spec: rota, campo, dependência ou tela nova só com issue.
6. Fim: verificação verde, `[x]` na tarefa do `tasks.md`, commit em Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`), PR com `Closes #NUMERO`. Outra pessoa revisa.
7. Duas tentativas falhas na mesma coisa: pare, limpe o contexto e recomece com o que aprendeu.
