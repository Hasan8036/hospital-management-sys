import RoomCard from './RoomCard';
import { FLOORS } from '../data';
import styles from './BedBoard.module.css';

const GROUPS = [
  { ward: 'Emergency', label: 'Emergency room' },
  { ward: 'Private',   label: 'Rooms' },
  { ward: 'Ward',      label: 'Cabins' },
];

export default function BedBoard({ rooms, onOpenRoom, compact = false, emptyText = 'No rooms match these filters.' }) {
  const floors = FLOORS
    .map(f => ({ ...f, rooms: rooms.filter(r => r.floor === f.id) }))
    .filter(f => f.rooms.length > 0);

  // Rooms on a floor not listed in FLOORS still get shown.
  const known = new Set(FLOORS.map(f => f.id));
  const stray = rooms.filter(r => !known.has(r.floor));
  if (stray.length) floors.push({ id: 'other', label: 'Other', rooms: stray });

  if (rooms.length === 0) return <div className={styles.empty}>{emptyText}</div>;

  return (
    <div className={`${styles.board} ${compact ? styles.compact : ''}`}>
      {floors.map(floor => (
        <section key={floor.id} className={styles.floor} aria-label={floor.label}>
          <h2 className={styles.floorName}>{floor.label}</h2>
          <div className={styles.groups}>
            {GROUPS.map(g => {
              const list = floor.rooms.filter(r => r.ward === g.ward);
              if (!list.length) return null;
              return (
                <div key={g.ward} className={`${styles.group} ${g.ward === 'Emergency' ? styles.er : ''}`}>
                  <div className={styles.groupName}>{g.label}</div>
                  <div className={styles.grid}>
                    {list.map(r => (
                      <RoomCard key={r.id} room={r} compact={compact} onClick={() => onOpenRoom(r.id)} />
                    ))}
                  </div>
                </div>
              );
            })}
            {(() => {
              const other = floor.rooms.filter(r => !GROUPS.some(g => g.ward === r.ward));
              if (!other.length) return null;
              return (
                <div className={styles.group}>
                  <div className={styles.grid}>
                    {other.map(r => <RoomCard key={r.id} room={r} compact={compact} onClick={() => onOpenRoom(r.id)} />)}
                  </div>
                </div>
              );
            })()}
          </div>
        </section>
      ))}
    </div>
  );
}

export function Legend() {
  return (
    <div className={styles.legend}>
      <span><i className="swatch swatch-vacant" />Free</span>
      <span><i className="swatch swatch-occupied" />Occupied</span>
      <span><i className="swatch swatch-prep" />Cleaning</span>
    </div>
  );
}
