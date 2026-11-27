// Modo demonstração (MODO_DEMO=1), usado na versão publicada do site.
// - Só arquivos fictícios: a interface avisa e oferece os arquivos de exemplo.
// - Limite de tamanho e de frequência nos envios.
// - Os lotes enviados são desfeitos e apagados depois de HORAS_RETENCAO horas,
//   para que o banco público volte sempre ao estado inicial (só limites legais).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { desfazerLote } from './registro.js';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const modoDemo = () => process.env.MODO_DEMO === '1';
export const HORAS_RETENCAO = 24;

// Arquivos fictícios que o visitante pode baixar e enviar.
export const EXEMPLOS = {
  'demonstracao.csv': { caminho: path.join(raiz, 'data', 'exemplos', 'resultados_DEMONSTRACAO_ficticios.csv'), descricao: 'Modelo do site: 53 resultados com tendências e valores fora do limite' },
  'gerencia_amostra_FICTICIO.csv': { caminho: path.join(raiz, 'tests', 'fixtures', 'gerencia_FICTICIO.csv'), descricao: 'Formato "Gerência de Amostra" do laboratório' },
  'expedicao_FICTICIO.csv': { caminho: path.join(raiz, 'tests', 'fixtures', 'expedicao_FICTICIO.csv'), descricao: 'Formato "Expedição" do laboratório (envie junto com a Gerência)' },
};

/** Limite simples de envios por IP: no máximo `max` requisições por `janelaMs`. */
export function limitarEnvios({ max = 20, janelaMs = 10 * 60 * 1000 } = {}) {
  const contagem = new Map();
  return (req, res, next) => {
    const agora = Date.now();
    const chave = req.ip;
    const registro = contagem.get(chave);
    if (!registro || agora - registro.inicio > janelaMs) {
      contagem.set(chave, { inicio: agora, n: 1 });
    } else if (++registro.n > max) {
      return res.status(429).json({ erro: 'Muitos envios em pouco tempo. Aguarde alguns minutos.' });
    }
    if (contagem.size > 5000) contagem.clear();
    return next();
  };
}

/** Desfaz e apaga os lotes mais antigos que HORAS_RETENCAO. */
export async function limparLotesAntigos(pool) {
  const { rows } = await pool.query(
    `SELECT id_lote, desfeito_em FROM etl.lote_resultados WHERE criado_em < now() - make_interval(hours => $1)`,
    [HORAS_RETENCAO],
  );
  for (const l of rows) {
    if (!l.desfeito_em) await desfazerLote(pool, l.id_lote);
    await pool.query('DELETE FROM etl.lote_resultados WHERE id_lote = $1', [l.id_lote]);
  }
  return rows.length;
}
