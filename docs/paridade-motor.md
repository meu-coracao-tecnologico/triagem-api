# Paridade com o motor original

Referências: triagem-api #3 e triagem-motor #2, #3 e #5.

- `criteriosVermelho` e `criteriosAmarelo` conferidos: mesma ordem, condições e critérios; sem mudança clínica.
- `test/matriz.test.ts` espelha CT01 a CT18, bordas e leitura literal de `test/matriz.test.js`.
- Avisos RNF03 espelhados com a alteração da issue #5 do motor.
- Campos, tipos e respostas HTTP não foram alterados.

Verificação local alternativa: 55 testes de matriz executados após remoção de tipos pelo Node.js; 92.161 entradas com resultados idênticos nos dois motores, incluindo avisos.

GitHub Actions aprovado em 10/12/2026: `npm ci`, `npm run typecheck` e `npm test`. Evidência: [execução 48690185954](https://github.com/meu-coracao-tecnologico/triagem-api/actions/runs/48690185954).

Integrar os PRs correspondentes dos dois repositórios antes da release. Nenhuma regra clínica foi modificada.
