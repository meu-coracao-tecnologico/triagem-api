/**
 * Motor de classificação — Matriz de Decisão Clínica v1
 * Projeto "Meu Coração é Tecnológico" (FAMETRO)
 *
 * ATENÇÃO: a Matriz v1 é uma proposta acadêmica e NÃO tem validação de
 * profissional de saúde (a Enfermagem não participa mais do projeto). O
 * resultado é só um meio de teste: não é diagnóstico e não substitui
 * avaliação médica. Não usar com pessoas reais, apenas respostas fictícias.
 * Em emergência, ligue 192 (SAMU).
 *
 * Mesmas regras de src/matriz.js do repositório triagem-motor.
 * Qualquer mudança de regra deve ser feita nos dois repositórios.
 *
 * Função pura: recebe as respostas, devolve o resultado e não guarda nada.
 */

export const MATRIZ_VERSAO = 'v1';
export const MATRIZ_VALIDADA = false;

export const AVISO =
  'Este resultado não é um diagnóstico e não substitui a avaliação de um profissional de saúde. ' +
  'Em caso de emergência, ligue 192 (SAMU).';

export const AVISO_NAO_VALIDADA =
  'Classificação experimental: os critérios da Matriz de Decisão v1 são uma proposta acadêmica, sem validação de profissional de saúde. A matriz serve apenas como meio de teste da equipe, com respostas fictícias. Não deve ser usada com pessoas reais.';

export type SimNao = 'sim' | 'nao';
export type SimNaoNaoSabe = 'sim' | 'nao' | 'naosabe';
export type Nivel = 'vermelho' | 'amarelo' | 'verde';

/** Respostas do formulário. Todos os campos são opcionais na entrada: o que faltar vira pendente. */
export interface Respostas {
  idade?: number;
  sexo?: string;
  dorNoPeito?: SimNao;
  dorAtual?: SimNao;
  tempoDor?: 'menos15' | '15oumais' | 'naosabe';
  intensidade?: 'leve' | 'moderada' | 'intensa' | 'naosabe';
  inicioRepentino?: SimNaoNaoSabe;
  irradiacao?: SimNao;
  localIrradiacao?: string;
  faltaDeAr?: SimNao;
  suorFrio?: SimNao;
  tontura?: SimNao;
  palpitacoes?: SimNao;
  desmaio?: SimNaoNaoSabe;
  hipertensao?: SimNaoNaoSabe;
  diabetes?: SimNaoNaoSabe;
}

export interface Resultado {
  elegivel: boolean;
  nivel: Nivel | null;
  criterios: string[];
  fatoresDeRisco: string[];
  pendentes: string[];
  orientacao: string | null;
  matrizVersao: string;
  matrizValidada: boolean;
  avisos: string[];
}

export const CAMPOS: (keyof Respostas)[] = [
  'idade',
  'sexo',
  'dorNoPeito',
  'dorAtual',
  'tempoDor',
  'intensidade',
  'inicioRepentino',
  'irradiacao',
  'localIrradiacao',
  'faltaDeAr',
  'suorFrio',
  'tontura',
  'palpitacoes',
  'desmaio',
  'hipertensao',
  'diabetes',
];

export const ORIENTACOES: Readonly<Record<Nivel, string>> = Object.freeze({
  vermelho:
    'Procure atendimento de emergência imediatamente. Em situação de emergência, acione o SAMU pelo 192.',
  amarelo:
    'Procure avaliação de um profissional de saúde. Não adie o atendimento se os sintomas piorarem.',
  verde:
    'Mantenha hábitos saudáveis e acompanhamento periódico de saúde. Este resultado não significa ausência de doença.',
});

const SIM_NAO: readonly string[] = ['sim', 'nao'];
const SIM_NAO_NAOSABE: readonly string[] = ['sim', 'nao', 'naosabe'];

/** Campos sempre obrigatórios e respostas aceitas. */
const CAMPOS_OBRIGATORIOS: Record<string, readonly string[]> = {
  dorNoPeito: SIM_NAO,
  faltaDeAr: SIM_NAO,
  suorFrio: SIM_NAO,
  tontura: SIM_NAO,
  palpitacoes: SIM_NAO,
  desmaio: SIM_NAO_NAOSABE,
  hipertensao: SIM_NAO_NAOSABE,
  diabetes: SIM_NAO_NAOSABE,
};

/** Campos complementares, obrigatórios só quando há dor no peito. */
const CAMPOS_DOR: Record<string, readonly string[]> = {
  dorAtual: SIM_NAO,
  tempoDor: ['menos15', '15oumais', 'naosabe'],
  intensidade: ['leve', 'moderada', 'intensa', 'naosabe'],
  inicioRepentino: SIM_NAO_NAOSABE,
  irradiacao: SIM_NAO,
};

export const IDADE_MINIMA = 18;

/** Lista os campos ausentes ou com valor inválido. */
export function camposPendentes(r: Respostas = {}): string[] {
  const valores = r as Record<string, unknown>;
  const pendentes: string[] = [];
  if (!Number.isInteger(r.idade) || (r.idade as number) < 0) pendentes.push('idade');
  if (typeof r.sexo !== 'string' || r.sexo.trim() === '') pendentes.push('sexo');

  for (const [campo, aceitos] of Object.entries(CAMPOS_OBRIGATORIOS)) {
    if (!aceitos.includes(valores[campo] as string)) pendentes.push(campo);
  }
  if (r.dorNoPeito === 'sim') {
    for (const [campo, aceitos] of Object.entries(CAMPOS_DOR)) {
      if (!aceitos.includes(valores[campo] as string)) pendentes.push(campo);
    }
  }
  return pendentes;
}

/**
 * Classifica uma triagem segundo a Matriz de Decisão v1.
 * Ordem de análise: vermelho, amarelo, verde (regra 5).
 */
export function classificar(r: Respostas = {}): Resultado {
  const base = {
    matrizVersao: MATRIZ_VERSAO,
    matrizValidada: MATRIZ_VALIDADA,
    avisos: MATRIZ_VALIDADA ? [AVISO] : [AVISO, AVISO_NAO_VALIDADA],
  };

  // Regra 1: só adultos.
  if (Number.isInteger(r.idade) && (r.idade as number) < IDADE_MINIMA) {
    return {
      ...base,
      elegivel: false,
      nivel: null,
      criterios: ['idade abaixo de 18 anos: triagem encerrada'],
      fatoresDeRisco: [],
      pendentes: [],
      orientacao: null,
    };
  }

  const pendentes = camposPendentes(r);
  const fatoresDeRisco: string[] = [];
  if (r.hipertensao === 'sim') fatoresDeRisco.push('hipertensão');
  if (r.diabetes === 'sim') fatoresDeRisco.push('diabetes');

  const vermelho = criteriosVermelho(r);
  if (vermelho.length > 0) return resultado(base, 'vermelho', vermelho, fatoresDeRisco, pendentes);

  const amarelo = criteriosAmarelo(r, pendentes);
  if (amarelo.length > 0) return resultado(base, 'amarelo', amarelo, fatoresDeRisco, pendentes);

  return resultado(
    base,
    'verde',
    ['sem dor no peito, sem os demais sintomas e sem episódio recente relatado'],
    fatoresDeRisco,
    pendentes,
  );
}

// Tabela 3.4 da Fase 2, linha Vermelho, lida ao pé da letra:
// "Dor no peito atual associada à falta de ar, suor frio ou desmaio/perda de
// consciência; dor intensa no peito; dor persistente por 15 minutos ou mais".
// "Combinação de sinais importantes" não tem definição no PDF e não é aplicada.
function criteriosVermelho(r: Respostas): string[] {
  const c: string[] = [];
  if (r.dorNoPeito !== 'sim') return c;

  if (r.dorAtual === 'sim') {
    if (r.faltaDeAr === 'sim') c.push('dor no peito atual com falta de ar');
    if (r.suorFrio === 'sim') c.push('dor no peito atual com suor frio');
    if (r.desmaio === 'sim') c.push('dor no peito atual com desmaio ou perda de consciência');
  }
  if (r.intensidade === 'intensa') c.push('dor intensa no peito');
  if (r.tempoDor === '15oumais') c.push('dor persistente por 15 minutos ou mais');
  return c;
}

function criteriosAmarelo(r: Respostas, pendentes: string[]): string[] {
  const c: string[] = [];
  if (r.dorNoPeito === 'sim' && r.dorAtual === 'sim')
    c.push('dor no peito atual sem critérios de alerta vermelho');
  if (r.dorNoPeito === 'sim' && r.dorAtual === 'nao')
    c.push('episódio recente de dor no peito que já cessou');
  if (r.tontura === 'sim') c.push('tontura');
  if (r.palpitacoes === 'sim') c.push('palpitações');
  if (r.desmaio === 'naosabe') c.push('não sabe se houve desmaio ou perda de consciência');

  // Linha Verde da tabela 3.4: exige ausência dos demais sintomas. Sintoma
  // isolado sem dor no peito fica amarelo (decisão da equipe, 09/12/2026).
  if (r.dorNoPeito !== 'sim') {
    if (r.faltaDeAr === 'sim') c.push('falta de ar sem dor no peito');
    if (r.suorFrio === 'sim') c.push('suor frio sem dor no peito');
    if (r.desmaio === 'sim') c.push('desmaio ou perda de consciência sem dor no peito');
  }

  // Regra 6: informação insuficiente nunca resulta em verde.
  if (pendentes.length > 0) c.push(`respostas incompletas: ${pendentes.join(', ')}`);
  return c;
}

function resultado(
  base: Pick<Resultado, 'matrizVersao' | 'matrizValidada' | 'avisos'>,
  nivel: Nivel,
  criterios: string[],
  fatoresDeRisco: string[],
  pendentes: string[],
): Resultado {
  return {
    ...base,
    elegivel: true,
    nivel,
    criterios,
    fatoresDeRisco,
    pendentes,
    orientacao: ORIENTACOES[nivel],
  };
}
