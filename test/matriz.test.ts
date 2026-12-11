import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  classificar,
  camposPendentes,
  MATRIZ_VALIDADA,
  AVISO,
  type Respostas,
} from '../src/matriz';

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

test('CT01 menor de 18 anos: triagem encerrada, sem nível', () => {
  const r = classificar({ ...semSintomas(), idade: 17 });
  assert.equal(r.elegivel, false);
  assert.equal(r.nivel, null);
});

test('CT02 exatamente 18 anos é elegível', () => {
  assert.equal(classificar({ ...semSintomas(), idade: 18 }).elegivel, true);
});

// --- Vermelho ---------------------------------------------------------------

for (const [campo, valor, nome, id] of [
  ['faltaDeAr', 'sim', 'falta de ar', 'CT03'],
  ['suorFrio', 'sim', 'suor frio', 'CT04'],
  ['desmaio', 'sim', 'desmaio', 'CT05'],
  ['intensidade', 'intensa', 'dor intensa', 'EX01'],
  ['tempoDor', '15oumais', 'dor por 15 min ou mais', 'EX02'],
]) {
  test(`${id} vermelho: dor atual + ${nome}`, () => {
    const r = classificar({ ...dorLeveAtual(), [campo]: valor });
    assert.equal(r.nivel, 'vermelho');
  });
}

test('CT15 vermelho prevalece sobre respostas incompletas', () => {
  const r = classificar({ ...dorLeveAtual(), faltaDeAr: 'sim', diabetes: undefined });
  assert.equal(r.nivel, 'vermelho');
});

// --- Amarelo ----------------------------------------------------------------

test('CT08 amarelo: dor atual sem critérios de vermelho', () => {
  assert.equal(classificar(dorLeveAtual()).nivel, 'amarelo');
});

test('CT06 vermelho: dor intensa conta mesmo sem dor atual (tabela 3.4)', () => {
  assert.equal(
    classificar({ ...dorLeveAtual(), dorAtual: 'nao', intensidade: 'intensa' }).nivel,
    'vermelho',
  );
});

test('CT07 vermelho: dor por 15 min ou mais conta mesmo sem dor atual (tabela 3.4)', () => {
  assert.equal(
    classificar({ ...dorLeveAtual(), dorAtual: 'nao', tempoDor: '15oumais' }).nivel,
    'vermelho',
  );
});

for (const campo of ['faltaDeAr', 'suorFrio', 'desmaio']) {
  test(`CT18 amarelo: ${campo} sem dor no peito (linha Verde exige ausência dos demais sintomas)`, () => {
    const r = classificar({ ...semSintomas(), [campo]: 'sim' });
    assert.equal(r.nivel, 'amarelo');
    assert.equal(r.criterios.length, 1);
  });
}

test('CT09 amarelo: episódio de dor que já cessou', () => {
  const r = classificar({ ...dorLeveAtual(), dorAtual: 'nao', faltaDeAr: 'sim' });
  assert.equal(r.nivel, 'amarelo');
});

test('CT10 amarelo: só tontura', () => {
  assert.equal(classificar({ ...semSintomas(), tontura: 'sim' }).nivel, 'amarelo');
});

test('CT11 amarelo: só palpitações', () => {
  assert.equal(classificar({ ...semSintomas(), palpitacoes: 'sim' }).nivel, 'amarelo');
});

test('CT12 amarelo: não sabe se desmaiou (desconhecido não é ausência)', () => {
  assert.equal(classificar({ ...semSintomas(), desmaio: 'naosabe' }).nivel, 'amarelo');
});

test('CT13 amarelo: respostas incompletas nunca dão verde (regra 6)', () => {
  const r = classificar({ ...semSintomas(), faltaDeAr: undefined });
  assert.equal(r.nivel, 'amarelo');
  assert.deepEqual(r.pendentes, ['faltaDeAr']);
});

test('CT14 amarelo: dor no peito sem as perguntas complementares', () => {
  const r = classificar({ ...semSintomas(), dorNoPeito: 'sim' });
  assert.equal(r.nivel, 'amarelo');
  assert.ok(r.pendentes.includes('dorAtual'));
});

// --- Verde ------------------------------------------------------------------

test('verde: sem dor e sem demais sintomas', () => {
  assert.equal(classificar(semSintomas()).nivel, 'verde');
});

test('CT16 verde: hipertensão e diabetes sozinhas não mudam o nível', () => {
  const r = classificar({ ...semSintomas(), hipertensao: 'sim', diabetes: 'sim' });
  assert.equal(r.nivel, 'verde');
  assert.deepEqual(r.fatoresDeRisco, ['hipertensão', 'diabetes']);
});

// --- Avisos e privacidade ---------------------------------------------------

test('todo resultado traz o aviso de não diagnóstico', () => {
  for (const r of [
    classificar(semSintomas()),
    classificar(dorLeveAtual()),
    classificar({ ...semSintomas(), idade: 10 }),
  ]) {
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

test('leitura literal: início repentino e irradiação são coletados sem mudar o nível', () => {
  for (const dorAtual of ['sim', 'nao'] as const) {
    const base = { ...dorLeveAtual(), dorAtual };
    const esperado = classificar(base);
    for (const inicioRepentino of ['sim', 'nao', 'naosabe'] as const) {
      for (const irradiacao of ['sim', 'nao'] as const) {
        const obtido = classificar({
          ...base,
          inicioRepentino,
          irradiacao,
          localIrradiacao: 'braço fictício',
        });
        assert.deepEqual(obtido, esperado);
      }
    }
  }
});

test('leitura literal: combinação sem definição não cria um critério vermelho', () => {
  const r = classificar({
    ...dorLeveAtual(),
    dorAtual: 'nao',
    faltaDeAr: 'sim',
    suorFrio: 'sim',
    desmaio: 'sim',
  });
  assert.equal(r.nivel, 'amarelo');
  assert.deepEqual(r.criterios, ['episódio recente de dor no peito que já cessou']);
});

for (const campo of ['faltaDeAr', 'suorFrio', 'desmaio']) {
  test(`leitura literal: ${campo} com dor encerrada não satisfaz associação com dor atual`, () => {
    assert.equal(
      classificar({ ...dorLeveAtual(), dorAtual: 'nao', [campo]: 'sim' }).nivel,
      'amarelo',
    );
  });
}

test('CT17 todas as respostas não sei onde a opção existe', () => {
  const r = classificar({
    ...dorLeveAtual(),
    tempoDor: 'naosabe',
    intensidade: 'naosabe',
    inicioRepentino: 'naosabe',
    desmaio: 'naosabe',
    hipertensao: 'naosabe',
    diabetes: 'naosabe',
  });
  assert.equal(r.nivel, 'amarelo');
  assert.deepEqual(r.pendentes, []);
});

test('CT02 idade 18 sem sintomas resulta em verde e sem pendências', () => {
  const r = classificar({ ...semSintomas(), idade: 18 });
  assert.equal(r.nivel, 'verde');
  assert.deepEqual(r.pendentes, []);
});

for (const campo of Object.keys(semSintomas())) {
  for (const valor of [undefined, '']) {
    test(`CT13 campo ${campo} vazio ou ausente (${String(valor)}) nunca resulta em verde`, () => {
      const r = classificar({ ...semSintomas(), [campo]: valor });
      assert.equal(r.nivel, 'amarelo');
      assert.ok(r.pendentes.includes(campo));
    });
  }
}

test('EX03 formulário vazio nunca resulta em verde', () => {
  const r = classificar({});
  assert.equal(r.nivel, 'amarelo');
  assert.equal(r.elegivel, true);
  assert.equal(r.pendentes.length, 10);
});

test('RNF03 todos os caminhos trazem meio de teste, não diagnóstico e proibição de pessoas reais', () => {
  const entradas: Respostas[] = [
    semSintomas(),
    dorLeveAtual(),
    { ...dorLeveAtual(), intensidade: 'intensa' },
    { ...semSintomas(), idade: 17 },
    {},
  ];
  for (const entrada of entradas) {
    const r = classificar(entrada);
    const texto = r.avisos.join(' ');
    assert.match(texto, /meio de teste/);
    assert.match(texto, /não é um diagnóstico/);
    assert.match(texto, /não deve ser usada com pessoas reais/i);
    assert.match(texto, /respostas fictícias/);
    assert.match(texto, /192 \(SAMU\)/);
    assert.match(texto, /sem validação de profissional de saúde/);
  }
});
