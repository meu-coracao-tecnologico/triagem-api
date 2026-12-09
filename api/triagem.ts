// Função da Vercel: /api/triagem
import { rotaTriagem } from '../src/http';

export default {
  fetch: rotaTriagem,
};
