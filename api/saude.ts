// Função da Vercel: /api/saude
import { rotaSaude } from '../src/http.js';

export default {
  fetch: rotaSaude,
};
