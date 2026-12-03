import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classesSturges, histogramaDoEnsaio, mediana, montarHistograma } from '../server/analise/histograma.js';

test('Sturges: número de classes', () => {
  assert.equal(classesSturges(1), 1);
  assert.equal(classesSturges(8), 4);
  assert.equal(classesSturges(71), 8);
});

test('histograma: classes de mesma largura e o máximo na última classe', () => {
  const pontos = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((valor) => ({ valor, categoria: valor > 6 ? 'Acima do limite máximo' : 'Dentro dos limites' }));
  const classes = montarHistograma(pontos, 4);
  assert.equal(classes.length, 4);
  assert.deepEqual(classes.map((c) => c.total), [2, 2, 2, 3]);
  assert.equal(classes[3].fim, 8);
  assert.deepEqual(classes[3].porCategoria, { 'Dentro dos limites': 1, 'Acima do limite máximo': 2 });
  assert.equal(classes.reduce((s, c) => s + c.total, 0), pontos.length);
});

test('histograma: todos os valores iguais viram uma classe só', () => {
  const classes = montarHistograma([{ valor: 2, categoria: 'X' }, { valor: 2, categoria: 'X' }]);
  assert.equal(classes.length, 1);
  assert.equal(classes[0].total, 2);
});

test('mediana: n par e ímpar', () => {
  assert.equal(mediana([3, 1, 2]), 2);
  assert.equal(mediana([4, 1, 3, 2]), 2.5);
  assert.equal(mediana([]), null);
});

test('ensaio: "<" fica fora, usa valor convertido e a unidade mais frequente', () => {
  const r = histogramaDoEnsaio([
    { valor: '164.4', valor_comparado: '0.1644', qualificador: null, unidade_resultado: 'µg/L', unidade_limite: 'mg/L', categoria: 'Acima do limite máximo' },
    { valor: '0.05', valor_comparado: '0.05', qualificador: null, unidade_resultado: 'mg/L', unidade_limite: 'mg/L', categoria: 'Dentro dos limites' },
    { valor: '0.10', valor_comparado: '0.10', qualificador: '<', unidade_resultado: 'mg/L', unidade_limite: 'mg/L', categoria: 'Dentro dos limites' },
    { valor: '7', valor_comparado: null, qualificador: null, unidade_resultado: 'NTU', unidade_limite: null, categoria: 'Sem limite aplicável identificado' },
  ]);
  assert.equal(r.unidade, 'mg/L');
  assert.equal(r.total, 4);
  assert.equal(r.medidos, 2);
  assert.equal(r.foraDoLq, 1);
  assert.equal(r.outraUnidade, 1);
  assert.equal(r.estatisticas.maximo, 0.1644);
});
