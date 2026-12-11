/**
 * Servidor local para desenvolver sem conta na Vercel: npm run dev
 * Atende as mesmas rotas de api/ em http://localhost:3000/api/...
 * Não registra o corpo das requisições (LGPD).
 */
import { createServer } from 'node:http';
import { Readable } from 'node:stream';
import { rotaSaude, rotaMatriz, rotaTriagem } from '../src/http';

const rotas: Record<string, (req: Request) => Response | Promise<Response>> = {
  '/api/saude': rotaSaude,
  '/api/matriz': rotaMatriz,
  '/api/triagem': rotaTriagem,
};

const porta = Number(process.env.PORT) || 3000;

createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://localhost:${porta}`);
  const rota = rotas[url.pathname];
  const resposta = rota
    ? await rota(
        new Request(url, {
          method: req.method,
          headers: req.headers as HeadersInit,
          body:
            req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS'
              ? undefined
              : (Readable.toWeb(req) as ReadableStream),
          duplex: 'half',
        } as RequestInit),
      )
    : Response.json(
        { erro: 'Rota não encontrada. Use /api/saude, /api/matriz ou /api/triagem.' },
        { status: 404 },
      );

  res.writeHead(resposta.status, Object.fromEntries(resposta.headers));
  res.end(Buffer.from(await resposta.arrayBuffer()));
}).listen(porta, () => {
  console.log(`triagem-api (modo teste) em http://localhost:${porta}/api/saude`);
});
