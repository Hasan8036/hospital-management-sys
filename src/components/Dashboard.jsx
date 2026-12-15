import BedBoard from './BedBoard';
import { stayDay } from './RoomCard';
import { CHECKLIST_ITEMS, displayName, formatShortDate, shortName } from '../data';
import styles from './Dashboard.module.css';

export default function Dashboard({ rooms, user, onNavigate, onOpenRoom }) {
  const occupied = rooms.filter(r => r.status === 'occupied');
  const vacant = rooms.filter(r => r.status === 'vacant');
  const prep = rooms.filter(r => r.status === 'prep');
  const erFree = rooms.filter(r => r.ward === 'Emergency' && r.status === 'vacant').length;
  const erTotal = rooms.filter(r => r.ward === 'Emergency').length;

  const inHospital = [...occupied].sort((a, b) => (stayDay(b) || 0) - (stayDay(a) || 0));

  const recent = rooms
    .flatMap(r => (r.history || []).map(h => ({ ...h, room: r })))
    .filter(h => h.to)
    .sort((a, b) => (b.to + (b.dischargeTime || '')).localeCompare(a.to + (a.dischargeTime || '')))
    .slice(0, 5);

  const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Today</h1>
          <p className="page-sub">{today}</p>
        </div>
        {user.role === 'admin' && vacant.length > 0 && (
          <button className="btn btn-primary" onClick={() => onNavigate('rooms')}>Admit a patient</button>
        )}
      </div>

      <div className={styles.counts}>
        <div className={styles.count}>
          <span className={styles.countNum}>{vacant.length}</span>
          <span className={styles.countLabel}><i className="swatch swatch-vacant" />Free</span>
        </div>
        <div className={styles.count}>
          <span className={styles.countNum}>{occupied.length}</span>
          <span className={styles.countLabel}><i className="swatch swatch-occupied" />Occupied</span>
        </div>
        <div className={styles.count}>
          <span className={styles.countNum}>{prep.length}</span>
          <span className={styles.countLabel}><i className="swatch swatch-prep" />Cleaning</span>
        </div>
        {erTotal > 0 && (
          <div className={`${styles.count} ${styles.erCount}`}>
            <span className={styles.countNum}>{erFree}<span className={styles.of}>/{erTotal}</span></span>
            <span className={styles.countLabel}>ER beds free</span>
          </div>
        )}
      </div>

      <div className={styles.grid}>
        <section className={`panel ${styles.boardPanel}`}>
          <div className={styles.panelHead}>
            <h2 className="panel-title">Bed board</h2>
            <button className="btn btn-text" onClick={() => onNavigate('rooms')}>Open rooms</button>
          </div>
          <BedBoard rooms={rooms} onOpenRoom={onOpenRoom} compact />
        </section>

        <div className={styles.side}>
          {prep.length > 0 && (
            <section className={`panel ${styles.list}`}>
              <h2 className="panel-title">Being cleaned</h2>
              <ul>
                {prep.map(r => {
                  const done = Object.values(r.checklist || {}).filter(Boolean).length;
                  return (
                    <li key={r.id}>
                      <button className={styles.row} onClick={() => onOpenRoom(r.id)}>
                        <span className={styles.rowRoom}>{shortName(r)}</span>
                        <span className={styles.rowMain}>
                          <span className={styles.rowBar}><span style={{ width: `${(done / CHECKLIST_ITEMS.length) * 100}%` }} /></span>
                        </span>
                        <span className={styles.rowEnd}>{done} of {CHECKLIST_ITEMS.length}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className={`panel ${styles.list}`}>
            <h2 className="panel-title">In hospital now</h2>
            {inHospital.length ? (
              <ul>
                {inHospital.map(r => (
                  <li key={r.id}>
                    <button className={styles.row} onClick={() => onOpenRoom(r.id)}>
                      <span className={styles.rowRoom}>{shortName(r)}</span>
                      <span className={styles.rowMain}>
                        <span className={styles.rowName}>{r.patient}</span>
                        <span className={styles.rowSub}>{r.procedure || 'No procedure recorded'}</span>
                      </span>
                      <span className={styles.rowEnd}>Day {stayDay(r) || 1}</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>No patients admitted.</p>
            )}
          </section>

          <section className={`panel ${styles.list}`}>
            <h2 className="panel-title">Recent discharges</h2>
            {recent.length ? (
              <ul>
                {recent.map((h, i) => (
                  <li key={i} className={styles.row} title={displayName(h.room)}>
                    <span className={styles.rowRoom}>{shortName(h.room)}</span>
                    <span className={styles.rowMain}>
                      <span className={styles.rowName}>{h.patient}</span>
                      <span className={styles.rowSub}>{h.procedure || 'No procedure recorded'}</span>
                    </span>
                    <span className={styles.rowEnd}>{formatShortDate(h.to)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>Discharged patients will show here.</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
