// Função da Vercel: /api/triagem
import { rotaTriagem } from '../src/http.js';

export default {
  fetch: rotaTriagem,
};
