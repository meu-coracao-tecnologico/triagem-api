# Especificação: API de teste da Matriz v1

**Feature**: `001-api-teste-matriz` | **Criada**: 2026-12-09 | **Status**: Aprovada para implementação
**Fontes**:
- **Fase 2 v2.0** (PDF "Fluxo clínico e prototipagem", 09/12/2026): fluxo, fluxograma, Matriz v1 (seções 3.2 a 3.6). É a fonte absoluta de verdade.
- **Escopo v3.0**: RF01 a RF05, RNF01 a RNF03, critérios de aceitação (seção 3.4) e exclusões (seção 3.3).

## Cenários de usuário e testes

### História 1: Classificar respostas fictícias (P1)

Como integrante da equipe, envio um conjunto de respostas fictícias e recebo o nível da Matriz v1 com os critérios atendidos e os avisos, para conferir se o sistema segue o documento da Fase 2.

**Por que P1**: é o RF05 e o motivo de a API existir.

**Teste independente**: `POST /api/triagem` com cada caso da tabela abaixo devolve o nível esperado.

**Cenários de aceitação**:
1. **Dado** respostas com dor no peito atual e falta de ar, **quando** envio para `/api/triagem`, **então** recebo `nivel: "vermelho"` e o critério correspondente.
2. **Dado** idade 17, **quando** envio, **então** recebo `elegivel: false` e `nivel: null`.
3. **Dado** um campo obrigatório ausente, **quando** envio, **então** o nível nunca é verde e o campo aparece em `pendentes`.

### História 2: Avisos em toda saída (P1)

Como docente ou avaliador, quero que qualquer resposta da API deixe claro que é só teste e não é diagnóstico.

**Teste independente**: toda resposta 200 e de erro tem `modoTeste: true` e `avisos` não vazio.

**Cenários de aceitação**:
1. **Dado** qualquer requisição válida, **então** `avisos` traz o aviso de ambiente de teste, o de não diagnóstico (com 192) e o de matriz sem validação.
2. **Dado** uma requisição inválida (400, 405, 413, 415), **então** o corpo traz `erro`, `modoTeste: true` e o aviso de teste.

### História 3: Nada fica guardado (P1)

Como responsável pela LGPD, quero que a API não grave nem registre as respostas.

**Teste independente**: enviar `nome` e `cpf` junto das respostas e conferir que não voltam na resposta e não aparecem nos logs da Vercel.

**Cenários de aceitação**:
1. **Dado** campos fora da matriz no corpo, **então** eles são ignorados e não aparecem na resposta.
2. **Dado** qualquer requisição, **então** a resposta tem `Cache-Control: no-store` e o código não chama `console.log` com o corpo.

### Casos de teste da Matriz v1

| Caso | Entrada (o que não está escrito é "não", sem dor no peito, adulto) | Nível esperado | Base |
|---|---|---|---|
| CT01 | idade 17 | sem nível, `elegivel: false` | Regra 3.5.1, seção 3.6 |
| CT02 | idade 18, nenhum sintoma | verde | Regra 3.5.1, tabela 3.4 |
| CT03 | dor atual + falta de ar | vermelho | Tabela 3.4, vermelho |
| CT04 | dor atual + suor frio | vermelho | Tabela 3.4, vermelho |
| CT05 | dor atual + desmaio "sim" | vermelho | Tabela 3.4, vermelho |
| CT06 | dor intensa, sem dor atual | vermelho | Tabela 3.4, vermelho (leitura literal) |
| CT07 | dor há 15 min ou mais, sem dor atual | vermelho | Tabela 3.4, vermelho (leitura literal) |
| CT08 | dor atual, leve, menos de 15 min, sem sinais associados | amarelo | Tabela 3.4, amarelo |
| CT09 | dor que já cessou (dor atual "não"), leve, menos de 15 min | amarelo | Tabela 3.4, amarelo |
| CT10 | só tontura | amarelo | Tabela 3.4, amarelo |
| CT11 | só palpitações | amarelo | Tabela 3.4, amarelo |
| CT12 | desmaio "não sei" | amarelo | Seção 3.6 |
| CT13 | um campo obrigatório ausente ou inválido | amarelo, campo em `pendentes` | Regra 3.5.6, seção 3.6 |
| CT14 | dor no peito "sim" sem as perguntas complementares | amarelo, campos em `pendentes` | Regra 3.5.6 |
| CT15 | vermelho com campo faltando | vermelho | Regra 3.5.5 |
| CT16 | nenhum sintoma + hipertensão e diabetes "sim" | verde, `fatoresDeRisco` com os dois | Seção 3.6 |
| CT17 | todas as respostas "não sei" onde houver essa opção | amarelo | Seção 3.6 |
| CT18 | desmaio, falta de ar ou suor frio "sim" sem dor no peito | amarelo | Linha Verde da tabela 3.4 (decisão da equipe, A1) |

### Casos de borda

- Corpo maior que 16 KB: 413. Corpo que não é objeto JSON: 400. `Content-Type` diferente de JSON: 415.
- `OPTIONS` responde 204 com CORS (origens em `CORS_ORIGEM`, separadas por vírgula, padrão `*`).
- `localIrradiacao` é opcional e não muda o nível.

## Requisitos

### Funcionais

- **FR-001**: `POST /api/triagem` recebe as respostas (campos da seção 3.2 da Fase 2) e devolve `elegivel`, `nivel`, `criterios`, `fatoresDeRisco`, `pendentes`, `orientacao`, `matrizVersao`, `matrizValidada`, `modoTeste` e `avisos`. (RF05)
- **FR-002**: A análise segue a ordem vermelho, amarelo, verde. (Regra 3.5.5)
- **FR-003**: Idade abaixo de 18 encerra sem nível. (Regra 3.5.1)
- **FR-004**: Resposta ausente ou inválida nunca resulta em verde. (Regra 3.5.6)
- **FR-005**: Hipertensão e diabetes entram em `fatoresDeRisco` e sozinhas não mudam o nível. (Seção 3.6)
- **FR-006**: "Combinação de sinais importantes" não é aplicada, por não ter definição objetiva. (Seção 3.6)
- **FR-007**: `GET /api/saude` devolve `{ ok: true, modoTeste: true }`; `GET /api/matriz` devolve versão, `matrizValidada: false`, campos aceitos e avisos.
- **FR-008**: Toda resposta, de sucesso ou erro, traz `modoTeste: true` e os avisos. (RNF03)
- **FR-009**: Campos fora da matriz são descartados antes da classificação. (RNF02)
- **FR-010**: Sem banco, sem arquivo e sem log do corpo; `Cache-Control: no-store`. (RNF02)

### Entidades

- **Respostas**: campos da seção 3.2 da Fase 2; tipo em `src/matriz.ts`.
- **Resultado**: saída de `classificar()`; tipo em `src/matriz.ts`. O contrato HTTP completo está no README, seção "Rotas".

## Critérios de sucesso

- **SC-001**: 100% dos casos CT01 a CT18 com o nível esperado em `npm test`. (Escopo 3.4, Classificação)
- **SC-002**: 100% das respostas com `modoTeste: true` e avisos. (Escopo 3.4, Transparência)
- **SC-003**: Nenhum conteúdo de resposta nos logs da Vercel durante o teste da issue #4. (Escopo 3.4, Privacidade)
- **SC-004**: Regras e casos iguais aos do `triagem-motor` antes de cada entrega (issue #3).

## Fora do escopo

Banco de dados, autenticação, histórico, uso com pessoas reais, qualquer critério clínico além da tabela 3.4, validação clínica (Escopo 3.3).

## Clarificações

### Sessão 2026-12-09

- P: A API classifica participantes na demonstração? → R: Em 09/12, não. Em 11/12/2026 a equipe mudou (PM-03 do `triagem-front-api`): o link oficial chama a API em modo teste e mostra o nível, com todos os `avisos`.
- P: "Dor intensa" e "dor por 15 minutos ou mais" exigem dor atual? → R: Não. A linha Vermelho da tabela 3.4 as lista como itens separados; leitura literal.
- P: O que fazer com "combinação de sinais importantes"? → R: Não aplicar (seção 3.6).
- P: Resposta ausente, inválida ou "não sei" em desmaio? → R: Amarelo (seção 3.6 e regra 6).
- P: Início repentino e irradiação mudam o nível? → R: Não. São coletados, mas a tabela 3.4 não os usa como critério isolado.
- P: Precisa de autenticação? → R: Não. Não há dado real nem armazenamento; a proteção é não guardar nada e o aviso em toda resposta.
- P: Onde fica o contrato? → R: Tipos em `src/matriz.ts` e `src/http.ts`; documentação no README. O front copia os tipos em `src/tipos.ts`.
- P: Sintoma isolado (falta de ar, suor frio ou desmaio) sem dor no peito? → R: Amarelo. A linha Verde exige ausência dos demais sintomas; decisão da equipe em 09/12/2026 (A1 em `analise.md`).
