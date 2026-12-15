import { usePortfolio } from '../../hooks/usePortfolio';

export const HEAT_COLORS = ['#f1ebe2', '#fde2d4', '#f8b9a4', '#f07c64', '#e0402f'];
const HEAT_LABEL = ['', 'Low', 'Med', 'High', 'V.high'];

export default function HeatMapPage({ onOpenProgram, onNavigate }) {
  const pf = usePortfolio();
  if (pf.loading || !pf.programs) {
    return <div className="cv-page"><p style={{ color: '#6b6f80' }}>Loading…</p></div>;
  }
  const { heat, heatDepts, heatTotals, load } = pf;
  const busiest = load[0];

  return (
    <div className="cv-page">
      <h1>Team heat map</h1>
      <p className="lede">How hard every program lands on every team. Darker means more impact.</p>

      {heatDepts.length === 0 ? (
        <div className="cv-empty">
          <span className="hand">nothing to map yet</span>
          <h2>Add impacts to see the heat</h2>
          <p>Each impact you record against a department shows up here, so you can see which teams are carrying the most change.</p>
          <button type="button" className="cv-pill" onClick={() => onNavigate({ section: 'initiatives' })}>Go to initiatives</button>
        </div>
      ) : (
        <div className="cv-card" style={{ overflowX: 'auto' }}>
          <div className="cv-heat" style={{ gridTemplateColumns: `170px repeat(${heatDepts.length}, minmax(80px, 1fr))`, minWidth: 170 + heatDepts.length * 90 }}>
            <div />
            {heatDepts.map((d) => <div key={d.id} className="h">{d.name}</div>)}
            {heat.map((row) => (
              <FragmentRow key={row.program.id} row={row} onOpenProgram={onOpenProgram} />
            ))}
            <div className="rn" style={{ cursor: 'default' }}>Total load</div>
            {heatTotals.map((t, i) => (
              <div key={heatDepts[i].id} className="c" style={{ background: '#1a2240', color: '#fff' }}>{t}</div>
            ))}
          </div>
          <div className="cv-legend">
            {HEAT_COLORS.map((c, i) => (
              <span key={c}><i style={{ background: c }} />{['None', 'Low', 'Medium', 'High', 'Very high'][i]}</span>
            ))}
          </div>
        </div>
      )}

      {busiest ? (
        <div className="hand cv-mt" style={{ fontSize: 24, color: '#ee4034' }}>
          {busiest.name} is carrying the most change right now, across {busiest.initiatives} initiative{busiest.initiatives === 1 ? '' : 's'}.
        </div>
      ) : null}
    </div>
  );
}

function FragmentRow({ row, onOpenProgram }) {
  return (
    <>
      <button type="button" className="rn" onClick={() => onOpenProgram(row.program.id)} title={`Open ${row.program.name}`}>
        {row.program.name}
      </button>
      {row.cells.map((c) => (
        <div
          key={c.departmentId}
          className="c"
          style={{ background: HEAT_COLORS[c.level], color: c.level >= 3 ? '#fff' : '#7a5a4a' }}
          title={c.count ? `${c.count} impact${c.count === 1 ? '' : 's'}` : 'No impacts'}
        >
          {HEAT_LABEL[c.level]}
        </div>
      ))}
    </>
  );
}
