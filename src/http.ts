/**
 * Rotas da API de teste — SOMENTE PARA TESTE, não emite diagnóstico.
 *
 * Privacidade (LGPD): sem banco de dados, sem arquivos e sem log das
 * respostas. Cada requisição é classificada em memória e descartada.
 * Não adicione console.log com o corpo da requisição.
 *
 * As funções recebem um Request e devolvem um Response (padrão Web), o mesmo
 * formato usado pelas funções da Vercel em api/.
 */

import {
  classificar,
  CAMPOS,
  MATRIZ_VERSAO,
  MATRIZ_VALIDADA,
  AVISO,
  AVISO_NAO_VALIDADA,
  type Respostas,
  type Resultado,
} from './matriz.js';

export const AVISO_TESTE =
  'Ambiente de teste acadêmico. Não use este resultado para diagnóstico, triagem real ou qualquer decisão de saúde.';

/** Tamanho máximo do corpo da requisição, em bytes. */
export const LIMITE_CORPO = 16 * 1024;

export interface RespostaTriagem extends Resultado {
  modoTeste: true;
}

export interface RespostaErro {
  erro: string;
  modoTeste: true;
  avisos: string[];
}

/**
 * CORS_ORIGEM aceita um endereço ou vários separados por vírgula. Com vários, devolve a origem
 * do pedido quando ela está na lista; senão, o primeiro da lista (o navegador bloqueia).
 */
function origemPermitida(req: Request): string {
  const lista = (process.env.CORS_ORIGEM || '*').split(',').map((o) => o.trim());
  const origem = req.headers.get('origin');
  return origem && lista.includes(origem) ? origem : lista[0];
}

function cabecalhos(req: Request): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origemPermitida(req),
    Vary: 'Origin',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  };
}

function json(req: Request, status: number, corpo: unknown): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...cabecalhos(req), 'Content-Type': 'application/json; charset=utf-8' },
  });
}

function erro(req: Request, status: number, mensagem: string): Response {
  const corpo: RespostaErro = { erro: mensagem, modoTeste: true, avisos: [AVISO_TESTE] };
  return json(req, status, corpo);
}

function preflight(req: Request): Response {
  return new Response(null, { status: 204, headers: cabecalhos(req) });
}

export function rotaSaude(req: Request): Response {
  if (req.method === 'OPTIONS') return preflight(req);
  if (req.method !== 'GET') return erro(req, 405, 'Use GET nesta rota.');
  return json(req, 200, { ok: true, modoTeste: true });
}

export function rotaMatriz(req: Request): Response {
  if (req.method === 'OPTIONS') return preflight(req);
  if (req.method !== 'GET') return erro(req, 405, 'Use GET nesta rota.');
  return json(req, 200, {
    matrizVersao: MATRIZ_VERSAO,
    matrizValidada: MATRIZ_VALIDADA,
    modoTeste: true,
    camposAceitos: CAMPOS,
    avisos: [AVISO_TESTE, AVISO, AVISO_NAO_VALIDADA],
  });
}

export async function rotaTriagem(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') return preflight(req);
  if (req.method !== 'POST') return erro(req, 405, 'Use POST nesta rota.');
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) {
    return erro(req, 415, 'Envie as respostas em JSON, com Content-Type: application/json.');
  }

  const texto = await lerCorpo(req);
  if (texto === null) return erro(req, 413, 'Corpo da requisição maior que o permitido (16 KB).');

  let recebido: unknown;
  try {
    recebido = JSON.parse(texto);
  } catch {
    return erro(req, 400, 'O corpo não é um JSON válido.');
  }
  if (recebido === null || typeof recebido !== 'object' || Array.isArray(recebido)) {
    return erro(req, 400, 'O corpo precisa ser um objeto JSON com as respostas da triagem.');
  }

  // Só os campos conhecidos chegam ao motor; o resto é ignorado.
  const entrada: Record<string, unknown> = {};
  for (const campo of CAMPOS) {
    if (campo in recebido) entrada[campo] = (recebido as Record<string, unknown>)[campo];
  }
  const resultado = classificar(entrada as Respostas);
  const corpo: RespostaTriagem = {
    ...resultado,
    modoTeste: true,
    avisos: [AVISO_TESTE, ...resultado.avisos],
  };
  return json(req, 200, corpo);
}

/** Lê o corpo como texto, parando em LIMITE_CORPO. Devolve null se passar do limite. */
async function lerCorpo(req: Request): Promise<string | null> {
  if (!req.body) return '';
  const leitor = req.body.getReader();
  const partes: Uint8Array[] = [];
  let tamanho = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    tamanho += value.byteLength;
    if (tamanho > LIMITE_CORPO) {
      await leitor.cancel();
      return null;
    }
    partes.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(partes));
}
