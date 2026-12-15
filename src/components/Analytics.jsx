import { useMemo, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import {
  computeAnalytics, MONTHS, WEEKDAYS, TIME_BLOCKS,
} from '../analytics';
import { FLOORS, shortName, displayName, formatDate } from '../data';
import { printReport } from './PrintReport';
import styles from './Analytics.module.css';

const C_ROOMS = '#00897B';
const C_ER = '#F47230';
const AXIS = { fontSize: 13, fill: '#7A8B8B', fontFamily: 'Barlow' };

function pct(x) { return x === null || x === undefined ? '–' : `${Math.round(x * 100)}%`; }
function oneDp(x) { return x === null || x === undefined ? '–' : (Math.round(x * 10) / 10).toString(); }
function hoursText(h) {
  if (h === null || h === undefined) return '–';
  if (h < 1) return `${Math.round(h * 60)} min`;
  return `${oneDp(h)} h`;
}

function ChartTip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const total = payload.reduce((s, p) => s + (p.value || 0), 0);
  return (
    <div className={styles.tip}>
      <div className={styles.tipHead}>{label}</div>
      {payload.map(p => (
        <div key={p.dataKey} className={styles.tipRow}>
          <i style={{ background: p.color }} />{p.name}<b>{p.value}</b>
        </div>
      ))}
      {payload.length > 1 && <div className={`${styles.tipRow} ${styles.tipTotal}`}>Total<b>{total}</b></div>}
    </div>
  );
}

function HBar({ value, max, color = C_ROOMS }) {
  const w = max > 0 ? (value / max) * 100 : 0;
  return (
    <span className={styles.hbar}>
      <span style={{ width: `${w}%`, background: color }} />
    </span>
  );
}

export default function Analytics({ rooms }) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(now.getMonth()); // null = whole year
  const [showTable, setShowTable] = useState(false);

  const a = useMemo(() => computeAnalytics(rooms, year, month), [rooms, year, month]);

  const years = useMemo(() => {
    const ys = new Set([currentYear]);
    rooms.forEach(r => (r.history || []).forEach(h => h.from && ys.add(Number(h.from.slice(0, 4)))));
    return [...ys].filter(Boolean).sort((x, y) => y - x);
  }, [rooms, currentYear]);

  const periodName = month === null ? `${year}` : `${MONTHS[month]} ${year}`;
  const isCurrentMonth = month === now.getMonth() && year === currentYear;
  const hasER = rooms.some(r => r.ward === 'Emergency');
  const procMax = Math.max(1, ...a.procedures.map(p => p.count));
  const stayMax = Math.max(1, ...a.stayDist.map(s => s.count));
  const monthlyHasData = a.monthly.some(m => m.rooms + m.er > 0);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-sub">
            {a.days > 0
              ? `${formatDate(a.start)} to ${formatDate(a.end)}${isCurrentMonth ? ' (so far)' : ''}`
              : 'This period hasn’t started yet.'}
          </p>
        </div>
        <div className={styles.controls}>
          <select className="select" value={month === null ? 'all' : month} onChange={e => setMonth(e.target.value === 'all' ? null : Number(e.target.value))} aria-label="Month">
            <option value="all">Whole year</option>
            {MONTHS.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
          <select className="select" value={year} onChange={e => setYear(Number(e.target.value))} aria-label="Year">
            {years.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="btn btn-quiet" onClick={() => printReport(a, rooms, periodName)}>Print report</button>
        </div>
      </div>

      {/* ---------- Headline ---------- */}
      <div className={styles.headline}>
        <div className={styles.kpi}>
          <span className={styles.kpiNum}>{a.admissions}</span>
          <span className={styles.kpiLabel}>Admissions</span>
          <span className={styles.kpiSub}>{a.dischargesCount} discharged in this period</span>
        </div>
        <div className={styles.kpi}>
          <span className={styles.kpiNum}>{pct(a.occupancy)}</span>
          <span className={styles.kpiLabel}>Bed occupancy</span>
          <span className={styles.kpiSub}>Share of bed-days in use across {rooms.length} beds</span>
        </div>
        <div className={styles.kpi}>
          <span className={styles.kpiNum}>{oneDp(a.avgStay)}<small> days</small></span>
          <span className={styles.kpiLabel}>Average stay</span>
          <span className={styles.kpiSub}>For patients discharged in this period</span>
        </div>
        <div className={styles.kpi}>
          <span className={styles.kpiNum}>{hoursText(a.avgTurnaround)}</span>
          <span className={styles.kpiLabel}>Cleaning time</span>
          <span className={styles.kpiSub}>
            {a.turnaroundCount
              ? `Average from discharge to ready, ${a.turnaroundCount} cleanings`
              : 'Recorded from now on, each time a room is marked ready'}
          </span>
        </div>
      </div>

      {/* ---------- Monthly admissions ---------- */}
      <section className={`panel ${styles.block}`}>
        <div className={styles.blockHead}>
          <h2 className="panel-title">Admissions by month, {year}</h2>
          <div className={styles.blockTools}>
            {hasER && (
              <div className={styles.legend}>
                <span><i style={{ background: C_ROOMS }} />Rooms and cabins</span>
                <span><i style={{ background: C_ER }} />Emergency</span>
              </div>
            )}
            <button className="btn btn-text" onClick={() => setShowTable(t => !t)}>{showTable ? 'Show chart' : 'Show table'}</button>
          </div>
        </div>
        {!monthlyHasData ? (
          <p className={styles.noData}>No admissions recorded in {year} yet.</p>
        ) : showTable ? (
          <table className={styles.table}>
            <thead><tr><th>Month</th><th className={styles.r}>Rooms and cabins</th>{hasER && <th className={styles.r}>Emergency</th>}<th className={styles.r}>Total</th></tr></thead>
            <tbody>
              {a.monthly.map(m => (
                <tr key={m.month}><td>{MONTHS[m.index]}</td><td className={styles.r}>{m.rooms}</td>{hasER && <td className={styles.r}>{m.er}</td>}<td className={styles.r}><b>{m.rooms + m.er}</b></td></tr>
              ))}
            </tbody>
          </table>
        ) : (
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={a.monthly} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
              <CartesianGrid stroke="#E3E9E6" vertical={false} />
              <XAxis dataKey="month" tick={AXIS} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={AXIS} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(23,40,42,.05)' }} />
              <Bar isAnimationActive={false} dataKey="rooms" name="Rooms and cabins" stackId="a" fill={C_ROOMS} stroke="#fff" strokeWidth={1}
                onClick={(d) => setMonth(d.index)} style={{ cursor: 'pointer' }}>
                {a.monthly.map(m => <Cell key={m.month} fillOpacity={month === null || month === m.index ? 1 : 0.35} />)}
              </Bar>
              {hasER && (
                <Bar isAnimationActive={false} dataKey="er" name="Emergency" stackId="a" fill={C_ER} radius={[4, 4, 0, 0]} stroke="#fff" strokeWidth={1}
                  onClick={(d) => setMonth(d.index)} style={{ cursor: 'pointer' }}>
                  {a.monthly.map(m => <Cell key={m.month} fillOpacity={month === null || month === m.index ? 1 : 0.35} />)}
                </Bar>
              )}
            </BarChart>
          </ResponsiveContainer>
        )}
        {monthlyHasData && !showTable && <p className={styles.note}>Click a month to look at it in detail.</p>}
      </section>

      <div className={styles.two}>
        {/* ---------- Procedures ---------- */}
        <section className={`panel ${styles.block}`}>
          <div className={styles.blockHead}>
            <h2 className="panel-title">Procedures</h2>
            <span className={styles.colHint}>Patients, average stay</span>
          </div>
          {a.procedures.length ? (
            <ul className={styles.rows}>
              {a.procedures.map(p => (
                <li key={p.name} className={`${styles.row} ${p.missing ? styles.rowWarn : ''}`}>
                  <span className={styles.rowName}>{p.name}</span>
                  <HBar value={p.count} max={procMax} color={p.missing ? '#B9C6C0' : C_ROOMS} />
                  <span className={styles.rowVal}>{p.count}</span>
                  <span className={styles.rowVal2}>{p.avgStay === null ? '–' : `${oneDp(p.avgStay)} d`}</span>
                </li>
              ))}
            </ul>
          ) : <p className={styles.noData}>No admissions in {periodName}.</p>}
        </section>

        {/* ---------- Length of stay ---------- */}
        <section className={`panel ${styles.block}`}>
          <div className={styles.blockHead}>
            <h2 className="panel-title">Length of stay</h2>
            <span className={styles.colHint}>Discharged patients</span>
          </div>
          {a.dischargesCount ? (
            <ul className={styles.rows}>
              {a.stayDist.map(s => (
                <li key={s.label} className={styles.row}>
                  <span className={styles.rowName}>{s.label}</span>
                  <HBar value={s.count} max={stayMax} />
                  <span className={styles.rowVal}>{s.count}</span>
                  <span className={styles.rowVal2}>{a.dischargesCount ? pct(s.count / a.dischargesCount) : ''}</span>
                </li>
              ))}
            </ul>
          ) : <p className={styles.noData}>No discharges in {periodName}.</p>}
        </section>
      </div>

      {/* ---------- Occupancy by room ---------- */}
      <section className={`panel ${styles.block}`}>
        <div className={styles.blockHead}>
          <h2 className="panel-title">Bed occupancy by room</h2>
          <span className={styles.colHint}>Share of days in use, admissions</span>
        </div>
        {a.days > 0 ? (
          <div className={styles.occFloors}>
            {FLOORS.map(f => {
              const list = a.roomOccupancy.filter(r => r.room.floor === f.id);
              if (!list.length) return null;
              return (
                <div key={f.id}>
                  <h3 className={styles.floorName}>{f.label}</h3>
                  <ul className={styles.rows}>
                    {list.map(r => (
                      <li key={r.id} className={styles.row} title={`${displayName(r.room)}: ${r.days} of ${a.days} days in use`}>
                        <span className={`${styles.rowName} ${styles.roomNum}`}>{r.room.ward === 'Emergency' ? `ER ${shortName(r.room).replace('Bed ', '')}` : r.id}</span>
                        <HBar value={r.rate} max={1} color={r.room.ward === 'Emergency' ? C_ER : C_ROOMS} />
                        <span className={styles.rowVal}>{pct(r.rate)}</span>
                        <span className={styles.rowVal2}>{r.admissions}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : <p className={styles.noData}>This period hasn’t started yet.</p>}
      </section>

      <div className={styles.two}>
        {/* ---------- Arrival pattern ---------- */}
        <section className={`panel ${styles.block}`}>
          <div className={styles.blockHead}>
            <h2 className="panel-title">When patients arrive</h2>
            <span className={styles.colHint}>{a.withTime} admissions by day and time</span>
          </div>
          {a.withTime ? (
            <>
              <div className={styles.heat} role="table" aria-label="Admissions by weekday and time of day">
                <div role="row" className={styles.heatRow}>
                  <span />
                  {TIME_BLOCKS.map(b => <span key={b.label} role="columnheader" className={styles.heatCol}>{b.label}</span>)}
                </div>
                {WEEKDAYS.map((d, i) => (
                  <div role="row" key={d} className={styles.heatRow}>
                    <span role="rowheader" className={styles.heatDay}>{d}</span>
                    {a.heat[i].map((n, j) => {
                      const t = a.heatMax ? n / a.heatMax : 0;
                      return (
                        <span
                          key={j}
                          role="cell"
                          className={styles.heatCell}
                          title={`${d}, ${TIME_BLOCKS[j].label}: ${n} admission${n === 1 ? '' : 's'}`}
                          style={{
                            background: n ? `color-mix(in oklab, #00695F ${Math.round(15 + t * 85)}%, #EAF3F1)` : 'var(--surface-sunk)',
                            color: t > 0.5 ? '#fff' : 'var(--ink-2)',
                          }}
                        >
                          {n || ''}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p className={styles.note}>Darker cells mean more admissions. Use this to plan staff on busy shifts.</p>
            </>
          ) : <p className={styles.noData}>No admission times recorded in {periodName}.</p>}
        </section>

        {/* ---------- Room type demand ---------- */}
        <section className={`panel ${styles.block}`}>
          <div className={styles.blockHead}>
            <h2 className="panel-title">Demand by room type</h2>
          </div>
          <table className={styles.table}>
            <thead>
              <tr><th>Type</th><th className={styles.r}>Beds</th><th className={styles.r}>Admissions</th><th className={styles.r}>Occupancy</th></tr>
            </thead>
            <tbody>
              {a.roomTypes.map(t => (
                <tr key={t.type}>
                  <td>{t.type}</td>
                  <td className={styles.r}>{t.rooms}</td>
                  <td className={styles.r}>{t.admissions}</td>
                  <td className={styles.r}><b>{pct(t.rate)}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={styles.note}>A type that's always full while others sit empty is a sign to re-price or convert a room.</p>
        </section>
      </div>

      {/* ---------- Things to look at ---------- */}
      <section className={`panel ${styles.block}`}>
        <h2 className="panel-title">Worth a look</h2>
        <ul className={styles.checks}>
          <li>
            <span className={styles.checkNum}>{a.readmissions.length}</span>
            <div>
              <b>Readmitted within 30 days</b>
              <p>
                {a.readmissions.length
                  ? a.readmissions.slice(0, 4).map(r => `${r.patient} (${r.gap === 0 ? 'same day' : `${r.gap} day${r.gap === 1 ? '' : 's'} later`})`).join(', ') + (a.readmissions.length > 4 ? ', and more' : '')
                  : 'Matched by MR number. Patients without one can’t be tracked.'}
              </p>
            </div>
          </li>
          <li>
            <span className={styles.checkNum}>{a.transfers.length}</span>
            <div>
              <b>Room changes</b>
              <p>{a.transfers.length ? 'Patients moved without being re-admitted.' : 'No patients were moved between rooms.'}</p>
            </div>
          </li>
          <li>
            <span className={styles.checkNum}>{a.missingProcedure}</span>
            <div>
              <b>Admissions with no procedure</b>
              <p>{a.missingProcedure ? 'From before the procedure became required at admission.' : 'Every admission has a procedure.'}</p>
            </div>
          </li>
          <li>
            <span className={styles.checkNum}>{a.slowestTurnaround ? shortName(rooms.find(r => r.id === a.slowestTurnaround.roomId) || { id: a.slowestTurnaround.roomId }) : '–'}</span>
            <div>
              <b>Slowest room to clean</b>
              <p>{a.slowestTurnaround ? `Averages ${hoursText(a.slowestTurnaround.avg)} from discharge to ready.` : 'Shows once rooms have been marked ready a few times.'}</p>
            </div>
          </li>
        </ul>
      </section>
    </div>
  );
}

