# Paridade com o motor original

Referências: triagem-api #3 e triagem-motor #2, #3 e #5.

- `criteriosVermelho` e `criteriosAmarelo` conferidos: mesma ordem, condições e critérios; sem mudança clínica.
- `test/matriz.test.ts` espelha CT01 a CT18, bordas e leitura literal de `test/matriz.test.js`.
- Avisos RNF03 espelhados com a alteração da issue #5 do motor.
- Campos, tipos e respostas HTTP não foram alterados.

Verificação local alternativa: execução dos testes de matriz após remoção de tipos pelo Node.js e comparação direta dos resultados dos dois motores. A validação normal (`npm ci`, `npm run typecheck`, `npm test`) ainda precisa passar no CI: as dependências não puderam ser instaladas neste ambiente. Não publicar release antes disso.
