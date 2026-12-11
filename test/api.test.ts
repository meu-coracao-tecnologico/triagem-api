import { test, expect } from 'vitest';
import { rotaSaude, rotaMatriz, rotaTriagem, AVISO_TESTE } from '../src/http';
import { AVISO, AVISO_NAO_VALIDADA } from '../src/matriz';

const URL_BASE = 'http://localhost/api';

const semSintomas = () => ({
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

const enviar = (corpo: unknown, tipo = 'application/json') =>
  rotaTriagem(
    new Request(`${URL_BASE}/triagem`, {
      method: 'POST',
      headers: { 'Content-Type': tipo },
      body: typeof corpo === 'string' ? corpo : JSON.stringify(corpo),
    }),
  );

test('GET /api/saude responde ok', async () => {
  const r = rotaSaude(new Request(`${URL_BASE}/saude`));
  expect(r.status).toBe(200);
  expect(await r.json()).toEqual({ ok: true, modoTeste: true });
});

test('GET /api/matriz informa versão, que não é validada e os avisos', async () => {
  const j = await rotaMatriz(new Request(`${URL_BASE}/matriz`)).json();
  expect(j.matrizVersao).toBe('v1');
  expect(j.matrizValidada).toBe(false);
  expect(j.avisos).toContain(AVISO_TESTE);
});

test('POST /api/triagem devolve verde para caso sem sintomas', async () => {
  const r = await enviar(semSintomas());
  expect(r.status).toBe(200);
  const j = await r.json();
  expect(j.nivel).toBe('verde');
  expect(j.modoTeste).toBe(true);
});

test('POST /api/triagem devolve vermelho para dor atual com falta de ar', async () => {
  const j = await (
    await enviar({
      ...semSintomas(),
      dorNoPeito: 'sim',
      dorAtual: 'sim',
      tempoDor: 'menos15',
      intensidade: 'leve',
      inicioRepentino: 'nao',
      irradiacao: 'nao',
      faltaDeAr: 'sim',
    })
  ).json();
  expect(j.nivel).toBe('vermelho');
});

test('toda resposta de triagem traz os três avisos, com o de teste primeiro', async () => {
  const j = await (await enviar(semSintomas())).json();
  expect(j.avisos).toEqual([AVISO_TESTE, AVISO, AVISO_NAO_VALIDADA]);
});

test('respostas incompletas nunca dão verde', async () => {
  const { faltaDeAr: _omitido, ...incompleto } = semSintomas();
  const j = await (await enviar(incompleto)).json();
  expect(j.nivel).toBe('amarelo');
  expect(j.pendentes).toEqual(['faltaDeAr']);
});

test('menor de 18 anos: sem nível', async () => {
  const j = await (await enviar({ ...semSintomas(), idade: 16 })).json();
  expect(j.elegivel).toBe(false);
  expect(j.nivel).toBeNull();
});

test('campos desconhecidos são ignorados e não voltam na resposta', async () => {
  const j = await (await enviar({ ...semSintomas(), nome: 'Fulano', cpf: '000' })).json();
  expect(j.nivel).toBe('verde');
  expect(JSON.stringify(j)).not.toContain('Fulano');
});

test('JSON inválido: 400 com mensagem e aviso de teste', async () => {
  const r = await enviar('{ isto não é json');
  expect(r.status).toBe(400);
  const j = await r.json();
  expect(j.erro).toMatch(/JSON/);
  expect(j.avisos).toContain(AVISO_TESTE);
});

test('corpo que não é objeto: 400', async () => {
  expect((await enviar('[1,2]')).status).toBe(400);
  expect((await enviar('null')).status).toBe(400);
});

test('Content-Type diferente de JSON: 415', async () => {
  expect((await enviar('idade=40', 'text/plain')).status).toBe(415);
});

test('corpo acima de 16 KB: 413', async () => {
  expect((await enviar({ ...semSintomas(), localIrradiacao: 'x'.repeat(20000) })).status).toBe(413);
});

test('método errado: 405', async () => {
  expect((await rotaTriagem(new Request(`${URL_BASE}/triagem`))).status).toBe(405);
  expect(rotaSaude(new Request(`${URL_BASE}/saude`, { method: 'POST' })).status).toBe(405);
});

test('respostas não ficam em cache e CORS segue CORS_ORIGEM', async () => {
  const r = await enviar(semSintomas());
  expect(r.headers.get('cache-control')).toBe('no-store');
  expect(r.headers.get('access-control-allow-origin')).toBe('*');
  process.env.CORS_ORIGEM = 'https://exemplo.vercel.app';
  const r2 = await enviar(semSintomas());
  expect(r2.headers.get('access-control-allow-origin')).toBe('https://exemplo.vercel.app');
  delete process.env.CORS_ORIGEM;
});

test('CORS_ORIGEM com vários endereços devolve a origem do pedido só se ela estiver na lista', () => {
  process.env.CORS_ORIGEM = 'https://a.vercel.app, https://b.vercel.app';
  const origem = (o: string) =>
    rotaSaude(new Request(`${URL_BASE}/saude`, { headers: { Origin: o } })).headers.get(
      'access-control-allow-origin',
    );
  expect(origem('https://b.vercel.app')).toBe('https://b.vercel.app');
  expect(origem('https://a.vercel.app')).toBe('https://a.vercel.app');
  expect(origem('https://intruso.vercel.app')).toBe('https://a.vercel.app');
  delete process.env.CORS_ORIGEM;
});

test('preflight OPTIONS: 204', async () => {
  const r = await rotaTriagem(new Request(`${URL_BASE}/triagem`, { method: 'OPTIONS' }));
  expect(r.status).toBe(204);
});
