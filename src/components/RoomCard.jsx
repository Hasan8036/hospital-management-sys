import { CHECKLIST_ITEMS, shortName, daysBetween, todayISO } from '../data';
import styles from './RoomCard.module.css';

export function stayDay(room) {
  if (!room.admitDate) return null;
  return daysBetween(room.admitDate, todayISO()) + 1;
}

export default function RoomCard({ room, onClick, compact = false }) {
  const done = Object.values(room.checklist || {}).filter(Boolean).length;
  const total = CHECKLIST_ITEMS.length;
  const day = stayDay(room);
  const isER = room.ward === 'Emergency';

  let label;
  if (room.status === 'occupied') label = `${room.patient}, occupied`;
  else if (room.status === 'prep') label = `being cleaned, ${done} of ${total} done`;
  else label = 'free';

  return (
    <button
      type="button"
      className={`${styles.tile} ${styles[room.status]} ${compact ? styles.compact : ''}`}
      onClick={onClick}
      aria-label={`${isER ? 'Emergency ' : ''}${shortName(room)}, ${room.type}, ${label}`}
    >
      <span className={styles.top}>
        <span className={styles.number}>{shortName(room)}</span>
        {!compact && <span className={styles.type}>{isER ? 'ER' : room.type}</span>}
      </span>

      {room.status === 'occupied' && (
        <span className={styles.body}>
          <span className={styles.patient}>{room.patient}</span>
          {!compact && (
            <span className={styles.meta}>
              {[room.procedure, day ? `Day ${day}` : null].filter(Boolean).join(', ')}
            </span>
          )}
        </span>
      )}

      {room.status === 'vacant' && (
        <span className={styles.body}>
          <span className={styles.state}>Free</span>
        </span>
      )}

      {room.status === 'prep' && (
        <span className={styles.body}>
          <span className={styles.state}>Cleaning</span>
          {!compact && (
            <span className={styles.progress}>
              <span className={styles.bar}><span style={{ width: `${(done / total) * 100}%` }} /></span>
              <span className={styles.progressText}>{done}/{total}</span>
            </span>
          )}
        </span>
      )}
    </button>
  );
}
