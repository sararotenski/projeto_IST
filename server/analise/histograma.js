// Histograma de um parâmetro: classes de mesma largura (regra de Sturges) e contagem por
// classificação de conformidade dentro de cada classe.
import { estatisticas } from './tendencia.js';

/** Número de classes pela regra de Sturges: 1 + log2(n), arredondado para cima. */
export const classesSturges = (n) => (n <= 1 ? 1 : Math.ceil(1 + Math.log2(n)));

/**
 * pontos: [{ valor, categoria }]. Devolve as classes [inicio, fim) — a última inclui o fim —
 * com o total e a contagem por categoria.
 */
export function montarHistograma(pontos, k = classesSturges(pontos.length)) {
  const valores = pontos.map((p) => p.valor);
  if (!valores.length) return [];
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  if (min === max) {
    const porCategoria = {};
    for (const p of pontos) porCategoria[p.categoria] = (porCategoria[p.categoria] ?? 0) + 1;
    return [{ inicio: min, fim: max, total: pontos.length, porCategoria }];
  }
  const largura = (max - min) / k;
  const classes = Array.from({ length: k }, (_, i) => ({
    inicio: min + i * largura,
    fim: i === k - 1 ? max : min + (i + 1) * largura,
    total: 0,
    porCategoria: {},
  }));
  for (const p of pontos) {
    const i = Math.min(k - 1, Math.floor((p.valor - min) / largura));
    classes[i].total += 1;
    classes[i].porCategoria[p.categoria] = (classes[i].porCategoria[p.categoria] ?? 0) + 1;
  }
  return classes;
}

/** Mediana de uma lista de números. */
export function mediana(valores) {
  if (!valores.length) return null;
  const v = [...valores].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/**
 * linhas: resultados de um ensaio [{ valor, valor_comparado, qualificador, unidade_resultado,
 * unidade_limite, categoria }]. Usa o valor convertido para a unidade do limite quando existe.
 * Resultados com "<" ou ">" não têm valor exato e ficam fora do gráfico (só contados).
 * Se houver mais de uma unidade, usa a mais frequente e conta as demais.
 */
export function histogramaDoEnsaio(linhas) {
  const medidos = [];
  let foraDoLq = 0;
  for (const l of linhas) {
    if (l.qualificador === '<' || l.qualificador === '>') {
      foraDoLq += 1;
      continue;
    }
    const convertido = l.valor_comparado !== null && l.valor_comparado !== undefined;
    const valor = Number(convertido ? l.valor_comparado : l.valor);
    if (!Number.isFinite(valor)) continue;
    medidos.push({ valor, categoria: l.categoria, unidade: (convertido ? l.unidade_limite : l.unidade_resultado) || '' });
  }
  const porUnidade = new Map();
  for (const m of medidos) porUnidade.set(m.unidade, (porUnidade.get(m.unidade) ?? 0) + 1);
  const unidade = [...porUnidade.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  const pontos = medidos.filter((m) => m.unidade === unidade);
  const valores = pontos.map((p) => p.valor);
  return {
    unidade,
    total: linhas.length,
    medidos: pontos.length,
    foraDoLq,
    outraUnidade: medidos.length - pontos.length,
    estatisticas: { ...estatisticas(valores), mediana: mediana(valores) },
    classes: montarHistograma(pontos),
  };
}
