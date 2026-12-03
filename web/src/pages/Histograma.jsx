import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi, numero, faixaLimite, nomeCurto } from '../api.js';
import { Cartao, COR_CATEGORIA, Estado, Filtros, Kpi, COR, Secao, Seletor, SemDados, Tabela } from '../components/ui.jsx';

const eixo = { fill: '#8392b0', fontSize: 12 };
const CATEGORIAS = [
  ['Dentro dos limites', 'Dentro'],
  ['Acima do limite máximo', 'Acima'],
  ['Abaixo do limite mínimo', 'Abaixo'],
  ['Inconclusivo', 'Inconclusivo'],
  ['Pendente de validação', 'Pendente'],
  ['Sem limite aplicável identificado', 'Sem limite'],
];
// Arredonda os limites das classes para leitura (3 algarismos significativos)
const curto = (v) => numero(Number(v.toPrecision(3)));

export default function Histograma() {
  const [ensaio, setEnsaio] = useState('');
  const h = useApi('histograma', { ensaio });
  const opcoes = (h.dados?.ensaios ?? [])
    .filter((e) => e.medidos > 0)
    .map((e) => ({ valor: String(e.id), rotulo: `${e.nome} (${e.codigo}) · ${e.medidos} medidos` }));
  return (
    <Secao titulo="Histograma por parâmetro"
      descricao="Como os resultados de um ensaio se distribuem, em classes de mesma largura (regra de Sturges). A cor mostra a classificação de conformidade dos resultados em cada classe.">
      <Estado erro={h.erro} carregando={h.carregando && !h.dados}>
        {h.dados && (
          <>
            <Filtros aoLimpar={() => setEnsaio('')}>
              <Seletor rotulo="Ensaio" valor={ensaio || String(h.dados.ensaio?.id ?? '')} aoMudar={setEnsaio} todas={null} opcoes={opcoes} />
            </Filtros>
            {h.dados.ensaio ? <Conteudo d={h.dados} /> : (
              <SemDados titulo="Nenhum resultado medido">Importe resultados em <a href="#lancar">Lançar resultados</a>.</SemDados>
            )}
          </>
        )}
      </Estado>
    </Secao>
  );
}

function Conteudo({ d }) {
  const e = d.estatisticas;
  const u = d.unidade && d.unidade !== 'adimensional' ? ` ${d.unidade}` : '';
  if (!d.medidos) {
    return (
      <SemDados titulo="Sem valores medidos para este ensaio">
        Todos os {d.total} resultado(s) estão abaixo ou acima do limite de quantificação ("&lt;" ou "&gt;") e não têm valor exato.
      </SemDados>
    );
  }
  const presentes = CATEGORIAS.filter(([c]) => d.classes.some((k) => k.porCategoria[c]));
  const grafico = d.classes.map((k) => ({
    rotulo: d.classes.length === 1 ? curto(k.inicio) : `${curto(k.inicio)}–${curto(k.fim)}`,
    ...Object.fromEntries(presentes.map(([c]) => [c, k.porCategoria[c] ?? 0])),
    total: k.total,
  }));
  return (
    <>
      <div className="kpis">
        <Kpi rotulo="Resultados medidos" valor={numero(d.medidos)} detalhe={`de ${numero(d.total)} no banco`} cor={COR.neon} />
        <Kpi rotulo="Média" valor={numero(Number(e.media.toPrecision(4)))} detalhe={`mediana ${numero(Number(e.mediana.toPrecision(4)))}${u}`} cor={COR.ok} />
        <Kpi rotulo="Desvio-padrão" valor={e.desvioPadrao === null ? '—' : numero(Number(e.desvioPadrao.toPrecision(3)))}
          detalhe={e.coeficienteVariacao === null ? undefined : `CV ${numero(Math.round(e.coeficienteVariacao))}%`} cor={COR.tendencia} />
        <Kpi rotulo="Mínimo · máximo" valor={`${numero(e.minimo)} · ${numero(e.maximo)}`} detalhe={d.unidade || undefined} cor={COR.abaixo} />
        {d.foraDoLq > 0 && <Kpi rotulo='Com "<" ou ">"' valor={numero(d.foraDoLq)} detalhe="sem valor exato: fora do gráfico" cor={COR.neutro} />}
      </div>
      <Cartao largura="total" titulo={`${d.ensaio.nome} (${d.ensaio.codigo}) · frequência por faixa de valor${u ? ` (${u.trim()})` : ''}`}>
        <div role="img" aria-label={`Histograma: ${grafico.map((g) => `${g.rotulo}: ${g.total}`).join('; ')}`}>
          <ResponsiveContainer width="100%" height={340}>
            <BarChart data={grafico} margin={{ top: 16, right: 16, left: 0, bottom: 8 }} barCategoryGap={1}>
              <CartesianGrid strokeDasharray="2 6" vertical={false} />
              <XAxis dataKey="rotulo" tick={eixo} interval={0} angle={grafico.length > 7 ? -25 : 0} textAnchor={grafico.length > 7 ? 'end' : 'middle'} height={grafico.length > 7 ? 60 : 30} />
              <YAxis tick={eixo} allowDecimals={false} width={44} />
              <Tooltip cursor={{ fill: 'rgb(0 229 255 / 0.06)' }} />
              <Legend />
              {presentes.map(([c, nome]) => (
                <Bar key={c} dataKey={c} name={nome} stackId="a" fill={COR_CATEGORIA[c]} isAnimationActive={false} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
        {d.outraUnidade > 0 && <p className="nota">{d.outraUnidade} resultado(s) em outra unidade ficaram fora do gráfico.</p>}
        <p className="nota">Valores na unidade do limite legal quando houve conversão. Resultados com "&lt;" ou "&gt;" não entram, porque não têm valor exato.</p>
      </Cartao>
      {d.limites.length > 0 && (
        <div style={{ marginTop: '1.25rem' }}>
          <Tabela legenda="Limites deste ensaio" chaveLinha={(l) => `${l.legislacao}|${l.origem_amostra}|${l.valor_minimo}|${l.valor_maximo}`} linhas={d.limites}
            colunas={[
              { chave: 'legislacao', titulo: 'Portaria', render: (l) => nomeCurto(l.legislacao) },
              { chave: 'origem_amostra', titulo: 'Tipo de amostra' },
              { chave: 'valor_maximo', titulo: 'Limite', render: (l) => faixaLimite(l.valor_minimo, l.valor_maximo, l.unidade_medida) },
            ]} />
        </div>
      )}
    </>
  );
}
