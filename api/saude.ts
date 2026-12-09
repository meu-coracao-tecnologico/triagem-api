// Função da Vercel: /api/saude
import { rotaSaude } from '../src/http';

export default {
  fetch: rotaSaude,
};
