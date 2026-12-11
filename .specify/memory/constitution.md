# Constituição do triagem-api

API de teste da versão com back-end do *Meu Coração é Tecnológico*. Aplica a Matriz de Decisão v1 a respostas fictícias da equipe e devolve o nível, sem guardar nada.

## Princípios

### I. A Fase 2 é a fonte de verdade

Regras, fluxo e textos clínicos vêm do PDF da Fase 2 v2.0 e do escopo v3.0. Onde o texto for ambíguo, vale a leitura mais literal (seção 3.6 do PDF). Ninguém cria, completa ou "melhora" critério clínico: lacuna vira pergunta na issue com a label `limitação clínica`, não código.

### II. Não é diagnóstico (RNF03)

Toda tela de resultado e toda saída da Matriz v1 avisa que o sistema não emite diagnóstico, que a matriz não tem validação de profissional de saúde e que serve só como meio de teste. Em emergência, 192 (SAMU).

### III. Resultado automático só como teste, sempre com os avisos

Desde 11/12/2026 (PM-03 do `triagem-front-api`), o link oficial chama esta API em modo teste e mostra o nível ao participante. Toda resposta segue com `modoTeste: true` e todos os `avisos`; o resultado nunca é apresentado como diagnóstico.

### IV. Nada é guardado (RNF02, LGPD)

Sem banco de dados, sem `localStorage`/`sessionStorage`/cookies/URL com respostas, sem log do conteúdo das respostas. Ao fim da triagem, tudo é descartado.

### V. Simples e no prazo

Entrega em 18/12/2026, equipe de 3 a 5 pessoas. Só entra o que uma issue pede. Sem dependência, camada ou abstração que nenhum requisito exija.

### VI. Teste antes de dizer pronto

Regra da matriz só muda com teste que a cobre. O critério do escopo é 100% dos casos de teste da Matriz v1 com o nível esperado. Teste não é afrouxado para passar.

### VII. Contrato estável e espelhado

O formato de `Respostas` e do resultado é o mesmo do `triagem-motor` e de `src/tipos.ts` no `triagem-front-api`. Campo novo, renomeado ou removido muda os três no mesmo dia. Toda resposta HTTP, inclusive de erro, traz `modoTeste: true` e os avisos.

## Fluxo de trabalho

- Cada mudança parte de uma issue: branch `issue-NUMERO`, pull request com `Closes #NUMERO`, CI verde e revisão de outra pessoa da equipe.
- Commits no formato Conventional Commits (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
- O estado do trabalho fica no `tasks.md` da feature e nas issues, não em conversa.

## Governança

Esta constituição vale acima de qualquer spec ou plano do repositório. Mudar um princípio exige acordo da equipe registrado em issue e nova versão aqui. Mudança de regra da Matriz v1 vale ao mesmo tempo para `triagem-motor` e `triagem-api`.

**Versão**: 1.0.0 | **Ratificada**: 2026-12-09 | **Última alteração**: 2026-12-09
