import { useMemo, useState } from 'react';
import { ALL_PROCEDURES, displayName, shortName, formatDate, formatTime, floorLabel } from '../data';
import styles from './HistoryView.module.css';

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function HistoryView({ rooms }) {
  const [search, setSearch] = useState('');
  const [filterRoom, setFilterRoom] = useState('all');
  const [filterProc, setFilterProc] = useState('all');
  const [selected, setSelected] = useState(null);

  const allHistory = useMemo(() => rooms
    .flatMap(r => (r.history || []).map(h => ({ ...h, room: r })))
    .sort((a, b) => (b.from || '').localeCompare(a.from || '')), [rooms]);

  const procedures = [...new Set([...ALL_PROCEDURES, ...allHistory.map(h => h.procedure).filter(Boolean)])]
    .filter(p => allHistory.some(h => h.procedure === p));

  const q = search.trim().toLowerCase();
  const filtered = allHistory.filter(h => {
    const matchSearch = !q
      || (h.patient || '').toLowerCase().includes(q)
      || (h.mrNumber || '').toLowerCase().includes(q)
      || (h.contactNumber || '').replace(/\s|-/g, '').includes(q.replace(/\s|-/g, ''));
    const matchRoom = filterRoom === 'all' || h.room.id === filterRoom;
    const matchProc = filterProc === 'all'
      || (filterProc === 'none' ? !h.procedure : h.procedure === filterProc);
    return matchSearch && matchRoom && matchProc;
  });

  const isFiltered = q || filterRoom !== 'all' || filterProc !== 'all';

  function downloadCSV() {
    const head = ['Room', 'Patient', 'MR number', 'Contact', 'Admitted', 'Admit time', 'Discharged', 'Discharge time', 'Days', 'Procedure', 'Moved'];
    const rows = filtered.map(h => [
      h.room.id, h.patient, h.mrNumber, h.contactNumber, h.from, h.admitTime, h.to, h.dischargeTime, h.days, h.procedure,
      (h.transfers || []).map(t => `${t.from} to ${t.to}`).join('; '),
    ]);
    const csv = [head, ...rows].map(r => r.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `patient-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (selected) {
    const h = selected;
    return (
      <div className="page">
        <button className={styles.back} onClick={() => setSelected(null)}>Back to records</button>
        <div className={`panel ${styles.detail}`}>
          <div className={styles.detailHead}>
            <div>
              <h1 className={styles.detailName}>{h.patient}</h1>
              {h.mrNumber && <div className={styles.detailMr}>MR number {h.mrNumber}</div>}
            </div>
            <div className={styles.detailRoom}>
              <span className="num">{shortName(h.room)}</span>
              <span>{displayName(h.room)}, {floorLabel(h.room.floor)}</span>
            </div>
          </div>
          <dl className={styles.detailGrid}>
            <div><dt>Procedure</dt><dd>{h.procedure ? <span className="tag tag-proc">{h.procedure}</span> : 'Not recorded'}</dd></div>
            <div><dt>Length of stay</dt><dd>{h.days !== undefined ? `${h.days} day${h.days === 1 ? '' : 's'}` : 'Not recorded'}</dd></div>
            <div><dt>Admitted</dt><dd>{formatDate(h.from)}{h.admitTime ? `, ${formatTime(h.admitTime)}` : ''}</dd></div>
            <div><dt>Discharged</dt><dd>{formatDate(h.to)}{h.dischargeTime ? `, ${formatTime(h.dischargeTime)}` : ''}</dd></div>
            <div><dt>Contact</dt><dd>{h.contactNumber || 'Not recorded'}</dd></div>
            <div><dt>Room type</dt><dd>{h.room.type}</dd></div>
            {h.transfers?.length > 0 && (
              <div className={styles.wide}>
                <dt>Moved</dt>
                <dd>{h.transfers.map(t => `${t.from} to ${t.to} on ${formatDate(t.date)}`).join('; ')}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Patient records</h1>
          <p className="page-sub">
            {allHistory.length} discharged {allHistory.length === 1 ? 'stay' : 'stays'}. Patients still admitted are on the Rooms page.
          </p>
        </div>
        <button className="btn btn-quiet" onClick={downloadCSV} disabled={!filtered.length}>
          Download CSV
        </button>
      </div>

      <div className={styles.filters}>
        <input
          type="search"
          className={`input ${styles.search}`}
          placeholder="Search name, MR number or phone"
          value={search}
          onChange={e => setSearch(e.target.value)}
          aria-label="Search records"
        />
        <select className="select" value={filterRoom} onChange={e => setFilterRoom(e.target.value)} aria-label="Room">
          <option value="all">All rooms</option>
          {rooms.map(r => <option key={r.id} value={r.id}>{displayName(r)}</option>)}
        </select>
        <select className="select" value={filterProc} onChange={e => setFilterProc(e.target.value)} aria-label="Procedure">
          <option value="all">All procedures</option>
          {procedures.map(p => <option key={p} value={p}>{p}</option>)}
          {allHistory.some(h => !h.procedure) && <option value="none">No procedure recorded</option>}
        </select>
      </div>

      {isFiltered && (
        <p className={styles.resultCount}>
          {filtered.length} of {allHistory.length} shown
          <button className="btn btn-text" onClick={() => { setSearch(''); setFilterRoom('all'); setFilterProc('all'); }}>Clear filters</button>
        </p>
      )}

      {filtered.length > 0 ? (
        <div className={`panel ${styles.tableWrap}`}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Room</th>
                <th>Patient</th>
                <th>Procedure</th>
                <th>Admitted</th>
                <th>Discharged</th>
                <th className={styles.right}>Days</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((h, i) => (
                <tr key={i} onClick={() => setSelected(h)} tabIndex={0} onKeyDown={e => e.key === 'Enter' && setSelected(h)}>
                  <td className={styles.roomCell}>{shortName(h.room)}</td>
                  <td>
                    <div className={styles.name}>{h.patient}</div>
                    {h.mrNumber && <div className={styles.sub}>{h.mrNumber}</div>}
                  </td>
                  <td>{h.procedure ? <span className="tag tag-proc">{h.procedure}</span> : <span className={styles.sub}>Not recorded</span>}</td>
                  <td>
                    <div>{formatDate(h.from)}</div>
                    {h.admitTime && <div className={styles.sub}>{formatTime(h.admitTime)}</div>}
                  </td>
                  <td>
                    <div>{formatDate(h.to)}</div>
                    {h.dischargeTime && <div className={styles.sub}>{formatTime(h.dischargeTime)}</div>}
                  </td>
                  <td className={`${styles.right} num`}>{h.days ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={styles.empty}>
          {isFiltered
            ? 'No records match. Try a shorter search or clear the filters.'
            : 'No discharges yet. When a patient is discharged, their stay is saved here.'}
        </div>
      )}
    </div>
  );
}
