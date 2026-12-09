// Função da Vercel: /api/matriz
import { rotaMatriz } from '../src/http.js';

export default {
  fetch: rotaMatriz,
};
