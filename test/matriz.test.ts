import { test } from 'vitest';
import assert from 'node:assert/strict';
import { classificar, camposPendentes, MATRIZ_VALIDADA, AVISO, type Respostas } from '../src/matriz';

/** Caso base: adulto sem nenhum sintoma nem fator de risco. */
const semSintomas = (): Respostas => ({
  idade: 40,
  sexo: 'feminino',
  dorNoPeito: 'nao',
  faltaDeAr: 'nao',
  suorFrio: 'nao',
  tontura: 'nao',
  palpitacoes: 'nao',
  desmaio: 'nao',
  hipertensao: 'nao',
  diabetes: 'nao',
});

/** Caso base com dor no peito atual, leve, recente, sem sintomas associados. */
const dorLeveAtual = (): Respostas => ({
  ...semSintomas(),
  dorNoPeito: 'sim',
  dorAtual: 'sim',
  tempoDor: 'menos15',
  intensidade: 'leve',
  inicioRepentino: 'nao',
  irradiacao: 'nao',
});

// --- Público-alvo -----------------------------------------------------------

test('menor de 18 anos: triagem encerrada, sem nível', () => {
  const r = classificar({ ...semSintomas(), idade: 17 });
  assert.equal(r.elegivel, false);
  assert.equal(r.nivel, null);
});

test('exatamente 18 anos é elegível', () => {
  assert.equal(classificar({ ...semSintomas(), idade: 18 }).elegivel, true);
});

// --- Vermelho ---------------------------------------------------------------

for (const [campo, valor, nome] of [
  ['faltaDeAr', 'sim', 'falta de ar'],
  ['suorFrio', 'sim', 'suor frio'],
  ['desmaio', 'sim', 'desmaio'],
  ['intensidade', 'intensa', 'dor intensa'],
  ['tempoDor', '15oumais', 'dor por 15 min ou mais'],
]) {
  test(`vermelho: dor atual + ${nome}`, () => {
    const r = classificar({ ...dorLeveAtual(), [campo]: valor });
    assert.equal(r.nivel, 'vermelho');
  });
}

test('vermelho prevalece sobre respostas incompletas', () => {
  const r = classificar({ ...dorLeveAtual(), faltaDeAr: 'sim', diabetes: undefined });
  assert.equal(r.nivel, 'vermelho');
});

// --- Amarelo ----------------------------------------------------------------

test('amarelo: dor atual sem critérios de vermelho', () => {
  assert.equal(classificar(dorLeveAtual()).nivel, 'amarelo');
});

test('vermelho: dor intensa conta mesmo sem dor atual (tabela 3.4)', () => {
  assert.equal(classificar({ ...dorLeveAtual(), dorAtual: 'nao', intensidade: 'intensa' }).nivel, 'vermelho');
});

test('vermelho: dor por 15 min ou mais conta mesmo sem dor atual (tabela 3.4)', () => {
  assert.equal(classificar({ ...dorLeveAtual(), dorAtual: 'nao', tempoDor: '15oumais' }).nivel, 'vermelho');
});

for (const campo of ['faltaDeAr', 'suorFrio', 'desmaio']) {
  test(`CT18 amarelo: ${campo} sem dor no peito (linha Verde exige ausência dos demais sintomas)`, () => {
    const r = classificar({ ...semSintomas(), [campo]: 'sim' });
    assert.equal(r.nivel, 'amarelo');
    assert.equal(r.criterios.length, 1);
  });
}

test('amarelo: episódio de dor que já cessou', () => {
  const r = classificar({ ...dorLeveAtual(), dorAtual: 'nao', faltaDeAr: 'sim' });
  assert.equal(r.nivel, 'amarelo');
});

test('amarelo: só tontura', () => {
  assert.equal(classificar({ ...semSintomas(), tontura: 'sim' }).nivel, 'amarelo');
});

test('amarelo: só palpitações', () => {
  assert.equal(classificar({ ...semSintomas(), palpitacoes: 'sim' }).nivel, 'amarelo');
});

test('amarelo: não sabe se desmaiou (desconhecido não é ausência)', () => {
  assert.equal(classificar({ ...semSintomas(), desmaio: 'naosabe' }).nivel, 'amarelo');
});

test('amarelo: respostas incompletas nunca dão verde (regra 6)', () => {
  const r = classificar({ ...semSintomas(), faltaDeAr: undefined });
  assert.equal(r.nivel, 'amarelo');
  assert.deepEqual(r.pendentes, ['faltaDeAr']);
});

test('amarelo: dor no peito sem as perguntas complementares', () => {
  const r = classificar({ ...semSintomas(), dorNoPeito: 'sim' });
  assert.equal(r.nivel, 'amarelo');
  assert.ok(r.pendentes.includes('dorAtual'));
});

// --- Verde ------------------------------------------------------------------

test('verde: sem dor e sem demais sintomas', () => {
  assert.equal(classificar(semSintomas()).nivel, 'verde');
});

test('verde: hipertensão e diabetes sozinhas não mudam o nível', () => {
  const r = classificar({ ...semSintomas(), hipertensao: 'sim', diabetes: 'sim' });
  assert.equal(r.nivel, 'verde');
  assert.deepEqual(r.fatoresDeRisco, ['hipertensão', 'diabetes']);
});

// --- Avisos e privacidade ---------------------------------------------------

test('todo resultado traz o aviso de não diagnóstico', () => {
  for (const r of [classificar(semSintomas()), classificar(dorLeveAtual()), classificar({ ...semSintomas(), idade: 10 })]) {
    assert.ok(r.avisos.includes(AVISO));
  }
});

test('o resultado sempre informa que a matriz não tem validação clínica', () => {
  assert.equal(MATRIZ_VALIDADA, false);
  const r = classificar(semSintomas());
  assert.equal(r.matrizValidada, false);
  assert.equal(r.avisos.length, 2);
});

test('classificar não altera o objeto de respostas', () => {
  const entrada = Object.freeze(dorLeveAtual());
  assert.doesNotThrow(() => classificar(entrada));
});

test('camposPendentes lista idade e sexo ausentes', () => {
  assert.deepEqual(camposPendentes({}).slice(0, 2), ['idade', 'sexo']);
});
