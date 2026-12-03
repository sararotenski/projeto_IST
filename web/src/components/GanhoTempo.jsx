import { numero } from '../api.js';
import { Cartao, COR } from './ui.jsx';

/** Duração legível: segundos, minutos ou horas. */
export function duracao(segundos) {
  if (segundos === null || segundos === undefined) return '—';
  if (segundos < 1) return `${numero(Math.round(segundos * 100) / 100)} s`;
  if (segundos < 60) return `${numero(Math.round(segundos * 10) / 10)} s`;
  if (segundos < 3600) return `${numero(Math.round(segundos / 60))} min`;
  return `${numero(Math.round((segundos / 3600) * 10) / 10)} h`;
}

/**
 * Compara o tempo medido do sistema com a estimativa da conferência manual.
 * g: { resultados, segundosSistema, manualSegundosPorResultado, manualHoras }
 */
export default function GanhoTempo({ g, titulo = 'Ganho de tempo frente à conferência manual', contexto }) {
  if (!g || !g.resultados) return null;
  const s = g.manualSegundosPorResultado;
  const manualTipico = g.manualHoras.tipico * 3600;
  const manualMaximo = g.manualHoras.maximo * 3600;
  const economia = manualTipico - g.segundosSistema;
  // Barras na mesma escala (a do sistema fica com largura mínima para continuar visível)
  const largura = (seg) => `${Math.max(0.6, (seg / manualMaximo) * 100)}%`;
  const barras = [
    { rotulo: 'Manual: estimativa máxima', detalhe: `${s.maximo} s por resultado`, seg: manualMaximo, cor: COR.acima },
    { rotulo: 'Manual: estimativa típica', detalhe: `${s.tipico} s por resultado`, seg: manualTipico, cor: COR.abaixo },
    { rotulo: 'Manual: estimativa mínima', detalhe: `${s.minimo} s por resultado`, seg: g.manualHoras.minimo * 3600, cor: COR.texto2 },
    { rotulo: 'Sistema (medido)', detalhe: 'todas as legislações', seg: g.segundosSistema, cor: COR.ok },
  ];
  return (
    <Cartao titulo={titulo} largura="total">
      <div className="ganho-topo">
        <div>
          <span className="ganho-numero" style={{ color: COR.ok }}>≈ {duracao(economia)}</span>
          <span className="ganho-rotulo">de conferência economizados{contexto ? ` ${contexto}` : ''}</span>
        </div>
        <p className="nota">
          {numero(g.resultados)} resultados comparados pelo sistema em <strong>{duracao(g.segundosSistema)}</strong>.
          À mão, a mesma conferência levaria de {duracao(g.manualHoras.minimo * 3600)} a {duracao(manualMaximo)}.
        </p>
      </div>
      <ul className="ganho-barras" aria-label="Comparação de tempo entre a conferência manual e o sistema">
        {barras.map((b) => (
          <li key={b.rotulo}>
            <span className="ganho-legenda">{b.rotulo}<small>{b.detalhe}</small></span>
            <span className="ganho-trilho">
              <span style={{ width: largura(b.seg), background: b.cor }} />
            </span>
            <span className="ganho-valor" style={{ color: b.cor }}>{duracao(b.seg)}</span>
          </li>
        ))}
      </ul>
      <p className="nota">
        O tempo do sistema é medido agora, a cada vez que a página abre. O tempo manual é uma estimativa da equipe
        ({s.minimo} a {s.maximo} s por resultado para localizar o parâmetro na norma, conferir unidade e tipo de amostra
        e comparar), considerando uma única legislação por resultado. Não foi cronometrado com técnicos do laboratório.
      </p>
    </Cartao>
  );
}
