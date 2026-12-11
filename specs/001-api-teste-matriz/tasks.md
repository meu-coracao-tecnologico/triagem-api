# Tarefas: API de teste da Matriz v1

**Entrada**: [spec.md](spec.md), [plan.md](plan.md) | **Data**: 2026-12-09

Formato: `[ID] [P?] [História] Descrição (issue)`. `[P]` pode correr em paralelo. Marque `[x]` só depois de verificar.

## Fase 1: Base (concluída)

- [x] T001 [US1] Funções `api/saude.ts`, `api/matriz.ts`, `api/triagem.ts` e regras em `src/matriz.ts` (#1)
- [x] T002 [US2] Avisos e `modoTeste` em toda resposta, inclusive erro, em `src/http.ts` (#1)
- [x] T003 [US3] Descarte de campos extras, limite de 16 KB, `no-store`, CORS (#1)
- [x] T004 GitHub Actions com `typecheck` e `test` (#1)

## Fase 2: Regras iguais às do motor (História 1)

- [x] T005 [P] [US1] Conferir `criteriosVermelho` e `criteriosAmarelo` com `src/matriz.js` do `triagem-motor` (#3)
- [x] T006 [P] [US1] Garantir um teste por caso CT01 a CT18 em `test/matriz.test.ts`, com o ID do caso no nome (#3)
- [x] T007 [US1] A1 aplicada: sintoma isolado sem dor no peito vira amarelo, igual ao `triagem-motor` (#3)

## Fase 3: Teste de privacidade e avisos (Histórias 2 e 3)

- [ ] T008 [US3] Teste em `test/api.test.ts`: corpo com `nome` e `cpf` não devolve esses campos (#4)
- [ ] T009 [US2] Teste: toda rota e todo erro (400, 405, 413, 415) trazem `modoTeste` e avisos (#4)
- [x] T010 [US1] Rodar CT01 a CT18 pela API (feito na produção em 09/12) com curl e anotar no checklist LGPD (#4)
- [x] T015 [US3] Teste automatizado em `test/privacidade.test.ts`: o código de `api/` e `src/` não usa console, arquivo, storage nem rede, e uma requisição real não chega ao console nem à rede (#4)
- [x] T016 Prettier e oxlint no CI, com os comandos no AGENTS.md (#11)

## Fase 4: Publicação

- [ ] T011 Publicar na Vercel (preset Other) e anotar o endereço na issue (#2)
- [ ] T012 Definir `CORS_ORIGEM` com o endereço do front publicado (#2)
- [x] T013 Conferir nos logs da Vercel que o conteúdo das respostas não aparece (#4)
- [ ] T014 Tag e release `v1.0.0` (#5)

## Dependências

- T005 e T006 antes de T010. T011 antes de T012 e T013. Tudo antes de T014.
- T012 depende da issue #15 do `triagem-front-api` (front publicado).
