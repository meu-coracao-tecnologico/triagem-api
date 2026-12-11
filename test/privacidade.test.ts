// Prova que a API não registra nem envia as respostas (LGPD, escopo v3.1, RNF02).
// Duas camadas: o código publicado (api/ e src/) não usa nada que grave ou envie dados,
// e uma requisição real não chega ao console nem à rede.
import { test, expect, vi, afterEach } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { rotaSaude, rotaMatriz, rotaTriagem } from '../src/http';

const PASTAS_PUBLICADAS = ['api', 'src'];
const RAIZ = join(import.meta.dirname, '..');

const arquivos = PASTAS_PUBLICADAS.flatMap((pasta) =>
  readdirSync(join(RAIZ, pasta))
    .filter((f) => f.endsWith('.ts'))
    .map((f) => join(pasta, f)),
);

// Comentários podem citar o que é proibido ("não adicione console.log"); só o código conta.
const semComentarios = (codigo: string) =>
  codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const PROIBIDOS: [string, RegExp][] = [
  ['console (log no servidor)', /\bconsole\s*[.[]/],
  ['process.stdout / process.stderr', /\bprocess\s*\.\s*(stdout|stderr)\b/],
  ['fetch (rede)', /\bfetch\s*\(/],
  [
    'XMLHttpRequest / WebSocket / sendBeacon (rede)',
    /\b(XMLHttpRequest|WebSocket|EventSource|sendBeacon)\b/,
  ],
  [
    'localStorage / sessionStorage / indexedDB',
    /\b(localStorage|sessionStorage|indexedDB|caches)\b/,
  ],
  ['cookie', /cookie/i],
  ['gravação em arquivo', /\b(writeFile|appendFile|createWriteStream|writeSync|mkdir)\w*\b/],
  ['require / import dinâmico', /\b(require|import)\s*\(/],
];

test('privacidade: api/ e src/ existem e têm código para conferir', () => {
  expect(arquivos).toEqual(
    expect.arrayContaining(['api/triagem.ts', 'src/http.ts', 'src/matriz.ts']),
  );
});

test.each(arquivos)('privacidade: %s só importa arquivos do próprio projeto', (arquivo) => {
  const codigo = semComentarios(readFileSync(join(RAIZ, arquivo), 'utf8'));
  const origens = [...codigo.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
  // Sem node:fs, node:http, pacotes de log, banco ou analytics: só ./ e ../
  expect(origens.filter((o) => !o.startsWith('./') && !o.startsWith('../'))).toEqual([]);
});

test.each(arquivos)('privacidade: %s não registra, não guarda e não envia dados', (arquivo) => {
  const codigo = semComentarios(readFileSync(join(RAIZ, arquivo), 'utf8'));
  const achados = PROIBIDOS.filter(([, padrao]) => padrao.test(codigo)).map(([nome]) => nome);
  expect(achados).toEqual([]);
});

afterEach(() => vi.restoreAllMocks());

test('privacidade: requisições, inclusive com erro, não chegam ao console nem à rede', async () => {
  const MARCADOR = 'MARCADOR-PRIVACIDADE-4f9c';
  const espioes = (['log', 'info', 'warn', 'error', 'debug', 'trace', 'dir', 'table'] as const).map(
    (metodo) => vi.spyOn(console, metodo).mockImplementation(() => {}),
  );
  const rede = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('rede proibida'));

  const post = (corpo: string, tipo = 'application/json') =>
    rotaTriagem(
      new Request('http://localhost/api/triagem', {
        method: 'POST',
        headers: { 'Content-Type': tipo },
        body: corpo,
      }),
    );
  const valido = JSON.stringify({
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
    nome: MARCADOR,
    cpf: MARCADOR,
    localIrradiacao: MARCADOR,
  });

  const respostas = await Promise.all([
    post(valido),
    post(`{ ${MARCADOR}`),
    post(MARCADOR, 'text/plain'),
    post(JSON.stringify({ nome: MARCADOR.repeat(2000) })),
    rotaTriagem(new Request('http://localhost/api/triagem')),
    rotaSaude(new Request('http://localhost/api/saude')),
    rotaMatriz(new Request('http://localhost/api/matriz')),
  ]);

  expect(respostas.map((r) => r.status)).toEqual([200, 400, 415, 413, 405, 200, 200]);
  for (const espiao of espioes) expect(espiao).not.toHaveBeenCalled();
  expect(rede).not.toHaveBeenCalled();
  // Campos que não são da matriz são descartados e não voltam na resposta.
  expect(await respostas[0].text()).not.toContain(MARCADOR);
});
