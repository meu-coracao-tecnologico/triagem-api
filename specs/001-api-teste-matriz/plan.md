# Plano de implementação: API de teste da Matriz v1

**Feature**: `001-api-teste-matriz` | **Data**: 2026-12-09 | **Spec**: [spec.md](spec.md)

## Resumo

Três funções da Vercel em TypeScript que validam a entrada, chamam `classificar()` (Matriz v1, função pura) e devolvem JSON com avisos. Sem estado. O código base já está na `main`; o que falta é teste, conferência com o motor e publicação.

## Contexto técnico

- **Linguagem**: TypeScript, Node.js 20+
- **Dependências**: nenhuma em produção; `tsx`, `typescript` e `vitest` em desenvolvimento
- **Armazenamento**: nenhum
- **Testes**: Vitest (`test/matriz.test.ts`, `test/api.test.ts`)
- **Plataforma**: funções da Vercel (pasta `api/`, uma rota por arquivo); local com `npm run dev` (porta 3000)
- **Restrições**: corpo até 16 KB, `Cache-Control: no-store`, CORS por `CORS_ORIGEM`
- **Escala**: testes da equipe, poucas requisições

## Checagem da constituição

| Princípio | Como o plano atende |
|---|---|
| I. Fase 2 é a fonte | Regras só da tabela 3.4 e da seção 3.6; comentários no código citam a linha |
| II. Não é diagnóstico | `avisos` em toda resposta, inclusive erro |
| III. Resultado automático só como teste | O link oficial chama a API em modo teste desde 11/12/2026; toda resposta leva `modoTeste: true` e os `avisos` |
| IV. Nada é guardado | Sem banco, sem arquivo, sem log do corpo; campos extras descartados |
| V. Simples | Três rotas, zero dependência de produção |
| VI. Teste antes | Casos CT01 a CT18 automatizados |
| VII. Contrato espelhado | Tipos iguais ao motor e ao `src/tipos.ts` do front |

Resultado: sem violações.

## Estrutura

```
api/saude.ts       GET /api/saude
api/matriz.ts      GET /api/matriz
api/triagem.ts     POST /api/triagem
src/matriz.ts      regras e tipos (mesmas regras de src/matriz.js do triagem-motor)
src/http.ts        validação da entrada, avisos, CORS, erros
scripts/dev.ts     servidor local
test/              Vitest
```

## Decisões

- **Funções da Vercel, sem framework**: cada arquivo em `api/` vira rota; nada de Express ou Nest, porque são três rotas sem estado.
- **Função pura para a matriz**: a mesma lógica roda no `triagem-motor` e pode ser comparada linha a linha.
- **Sem OpenAPI**: o contrato cabe na tabela do README e nos tipos TypeScript, que o front copia.
- **Sem autenticação**: nada é guardado e só circulam respostas fictícias.

## Verificação

```bash
npm ci && npm run typecheck && npm test
npm run dev   # curl em http://localhost:3000/api/saude
```
