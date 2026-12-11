# triagem-api

API de teste da triagem do projeto *Meu Coração é Tecnológico* (FAMETRO, Unidade Cachoeirinha). Recebe as respostas do formulário, aplica a **Matriz de Decisão Clínica v1** e devolve o nível verde, amarelo ou vermelho.

> **Somente para teste. Não use para diagnóstico.**
> A equipe de Enfermagem não participa mais do projeto, então a Matriz v1 não tem validação de profissional de saúde. Esta API existe só para a equipe validar o próprio trabalho (fluxo, regras e telas). Nenhum resultado dela é diagnóstico, triagem real ou orientação de saúde. Toda resposta traz esse aviso em `avisos`, e o front deve mostrar todos.
>
> Use **apenas respostas fictícias**. Desde 11/12/2026, o link oficial do front (https://meu-coracao-tecnologico.vercel.app) chama esta API em modo teste e mostra o nível devolvido, sempre com todos os avisos.

Esta é a versão **com back-end**, mantida em paralelo à versão só no navegador (`triagem-motor` + `triagem-front-`), que continua como plano B.

| Versão | Repositórios | Onde roda a classificação |
|---|---|---|
| Só navegador (plano B) | `triagem-motor`, `triagem-front-` | Nenhuma: cenários escolhidos manualmente |
| Com back-end (teste) | `triagem-api`, `triagem-front-api` | Link oficial em modo teste: o nível vem desta API, com os avisos |

Stack: **TypeScript**, funções da **Vercel** (pasta `api/`), testes com **Vitest**. Sem banco de dados.

## Privacidade (LGPD)

- Sem banco de dados e sem arquivos: cada requisição é classificada em memória e descartada ao responder.
- O código não registra o corpo das requisições. **Não adicione `console.log` com as respostas.** A Vercel registra só método, rota e status.
- Só os campos da matriz chegam ao motor; qualquer outro campo enviado (nome, CPF etc.) é ignorado e não volta na resposta.
- Respostas com `Cache-Control: no-store`.

## Como rodar

Requer Node.js 20 ou mais recente.

```bash
npm install
npm run dev         # servidor local em http://localhost:3000/api/saude
npm test            # testes da matriz e da API (Vitest)
npm run typecheck   # checagem de tipos do TypeScript
```

O `npm run dev` não precisa de conta na Vercel. Quem tiver a CLI da Vercel também pode usar `vercel dev`.

Variáveis de ambiente opcionais:

| Variável | Padrão | Para quê |
|---|---|---|
| `PORT` | `3000` | Porta do `npm run dev` |
| `CORS_ORIGEM` | `*` | Endereços do front autorizados a chamar a API, separados por vírgula (ex.: `https://meu-coracao-tecnologico.vercel.app,https://triagem-front-api.vercel.app`) |

## Deploy na Vercel

1. Na Vercel, **Add New → Project** e importe `meu-coracao-tecnologico/triagem-api`.
2. Framework Preset: **Other**. Não precisa de comando de build.
3. Em **Environment Variables**, defina `CORS_ORIGEM` com o endereço do front quando ele estiver publicado.
4. Cada arquivo em `api/` vira uma rota: `/api/saude`, `/api/matriz`, `/api/triagem`.

A cada push na `main` a Vercel publica de novo. O GitHub Actions roda `typecheck` e `test` em todo push e pull request.

## Rotas

| Método | Rota | Resposta |
|---|---|---|
| `GET` | `/api/saude` | `{ "ok": true, "modoTeste": true }` |
| `GET` | `/api/matriz` | Versão da matriz, `matrizValidada: false`, campos aceitos e avisos |
| `POST` | `/api/triagem` | Resultado da classificação (abaixo) |

### POST /api/triagem

Envie as respostas em JSON com `Content-Type: application/json` (até 16 KB). O tipo TypeScript é `Respostas`, em `src/matriz.ts`.

```bash
curl -X POST http://localhost:3000/api/triagem \
  -H 'Content-Type: application/json' \
  -d '{"idade":40,"sexo":"feminino","dorNoPeito":"nao","faltaDeAr":"nao","suorFrio":"nao","tontura":"sim","palpitacoes":"nao","desmaio":"nao","hipertensao":"sim","diabetes":"nao"}'
```

| Campo | Valores | Quando |
|---|---|---|
| `idade` | número inteiro | sempre |
| `sexo` | texto | sempre |
| `dorNoPeito` | `sim` / `nao` | sempre |
| `dorAtual` | `sim` / `nao` | se `dorNoPeito = sim` |
| `tempoDor` | `menos15` / `15oumais` / `naosabe` | se `dorNoPeito = sim` |
| `intensidade` | `leve` / `moderada` / `intensa` / `naosabe` | se `dorNoPeito = sim` |
| `inicioRepentino` | `sim` / `nao` / `naosabe` | se `dorNoPeito = sim` |
| `irradiacao` | `sim` / `nao` | se `dorNoPeito = sim` |
| `localIrradiacao` | texto (opcional) | se `irradiacao = sim` |
| `faltaDeAr`, `suorFrio`, `tontura`, `palpitacoes` | `sim` / `nao` | sempre |
| `desmaio` | `sim` / `nao` / `naosabe` | sempre |
| `hipertensao`, `diabetes` | `sim` / `nao` / `naosabe` | sempre |

Resposta `200`:

```json
{
  "modoTeste": true,
  "elegivel": true,
  "nivel": "amarelo",
  "criterios": ["tontura"],
  "fatoresDeRisco": ["hipertensão"],
  "pendentes": [],
  "orientacao": "Procure avaliação de um profissional de saúde. Não adie o atendimento se os sintomas piorarem.",
  "matrizVersao": "v1",
  "matrizValidada": false,
  "avisos": [
    "Ambiente de teste acadêmico. Não use este resultado para diagnóstico, triagem real ou qualquer decisão de saúde.",
    "Este resultado não é um diagnóstico e não substitui a avaliação de um profissional de saúde. Em caso de emergência, ligue 192 (SAMU).",
    "Classificação experimental: os critérios da Matriz de Decisão v1 são uma proposta acadêmica, sem validação de profissional de saúde."
  ]
}
```

- `nivel` é `null` e `elegivel` é `false` quando a idade é menor que 18.
- Resposta faltando ou inválida aparece em `pendentes` e nunca resulta em verde.

Erros vêm como `{ "erro": "mensagem", "modoTeste": true, "avisos": [...] }`:

| Status | Quando |
|---|---|
| `400` | Corpo não é JSON válido ou não é um objeto |
| `405` | Método errado para a rota |
| `413` | Corpo maior que 16 KB |
| `415` | `Content-Type` diferente de `application/json` |

## Regras (Matriz v1)

O PDF da Fase 2 é a fonte de verdade. Onde ele é ambíguo, a leitura mais literal do texto é seguida, sem criar regras novas. `src/matriz.ts` tem as mesmas regras de `src/matriz.js` do repositório `triagem-motor`: qualquer mudança de regra vale para os dois.

Ordem de análise: vermelho, amarelo, verde.

- **Vermelho**: dor no peito atual com falta de ar, suor frio ou desmaio; dor intensa no peito; dor persistente por 15 minutos ou mais.
- **Amarelo**: dor atual sem critério vermelho; episódio de dor que já cessou; tontura ou palpitações; não sabe se desmaiou; falta de ar, suor frio ou desmaio sem dor no peito; qualquer resposta faltando.
- **Verde**: nenhum dos anteriores.
- Hipertensão e diabetes são fatores de risco e não mudam o nível sozinhas.
- Menores de 18 anos: triagem encerrada, sem nível.

## Estrutura

```
api/saude.ts       função da Vercel: GET /api/saude
api/matriz.ts      função da Vercel: GET /api/matriz
api/triagem.ts     função da Vercel: POST /api/triagem
src/matriz.ts      regras da Matriz v1 e tipos (Respostas, Resultado)
src/http.ts        validação da entrada, avisos, CORS e erros
scripts/dev.ts     servidor local (npm run dev)
test/              testes da matriz e da API (Vitest)
```

## Responsáveis

- API e lógica de classificação: Bianca (Desenvolvedora de Lógica), apoio Thalison
- Critérios da matriz: Vitória e Bruna (Analistas de Requisitos)
- Testes e LGPD: Pedro (QA e LGPD)
