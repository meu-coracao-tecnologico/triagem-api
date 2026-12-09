# Análise de consistência: API de teste da Matriz v1

**Data**: 2026-12-09 | **Artefatos**: constituição, [spec.md](spec.md), [plan.md](plan.md), [tasks.md](tasks.md), código na `main`

## Achados

| ID | Categoria | Gravidade | Onde | Resumo | Ação |
|---|---|---|---|---|---|
| A1 | Ambiguidade da fonte | ALTA | spec CT18, `src/matriz.ts` | Verde exige ausência dos demais sintomas, mas sintoma isolado sem dor dá verde | Decisão da equipe (T007) |
| A2 | Cobertura | MÉDIA | `test/matriz.test.ts` | Testes existem, mas sem o ID do caso no nome, o que dificulta provar SC-001 | T006 |
| A3 | Duplicação | BAIXA | `src/matriz.ts` e `triagem-motor` | Regras copiadas em dois repositórios | Aceito (plano B independente); conferência em T005 |
| A4 | Dependência externa | BAIXA | T012 | CORS depende do front publicado | Ordem registrada em tasks |

**A1. Sintoma isolado sem dor no peito (ALTA).** A linha Verde da tabela 3.4 exige "ausência dos demais sintomas considerados", mas o código atual devolve verde para falta de ar, suor frio ou desmaio "sim" sem dor no peito (CT18), porque essas respostas só aparecem no vermelho junto com dor atual. A tabela não diz qual nível usar nesse caso, e a seção 3.6 não trata o ponto. Não foi alterado aqui porque mudar exigiria decidir uma regra. Decisão a registrar na issue de leitura literal do `triagem-motor` (#2) e aplicar nos dois repositórios ao mesmo tempo (issue #3 do `triagem-api`).

## Cobertura de requisitos

| Requisito | Tarefas |
|---|---|
| FR-001 a FR-006 | T001, T005, T006 |
| FR-007 | T001 |
| FR-008 | T002, T009 |
| FR-009, FR-010 | T003, T008, T013 |
| SC-001 | T006, T010 |
| SC-002 | T009 |
| SC-003 | T013 |
| SC-004 | T005 |

## Constituição

Sem violações. Nenhuma tarefa cria regra clínica, armazenamento ou dependência nova.

## Métricas

Requisitos funcionais: 10 · Critérios de sucesso: 4 · Tarefas: 14 (4 concluídas) · Requisitos sem tarefa: 0 · Achados críticos: 0
