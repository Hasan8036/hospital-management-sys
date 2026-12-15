import { useState } from 'react';
import BedBoard, { Legend } from './BedBoard';
import { ROOM_TYPES } from '../data';
import styles from './RoomsView.module.css';

const STATUS_FILTERS = [
  { id: 'all',      label: 'All' },
  { id: 'vacant',   label: 'Free' },
  { id: 'occupied', label: 'Occupied' },
  { id: 'prep',     label: 'Cleaning' },
];

export default function RoomsView({ rooms, role, onOpenRoom }) {
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType] = useState('all');

  const filtered = rooms.filter(r =>
    (filterStatus === 'all' || r.status === filterStatus) &&
    (filterType === 'all' || r.type === filterType)
  );

  const countOf = (s) => s === 'all' ? rooms.length : rooms.filter(r => r.status === s).length;
  const types = ROOM_TYPES.filter(t => rooms.some(r => r.type === t));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Rooms</h1>
          <p className="page-sub">
            {role === 'admin'
              ? 'Open a room to admit, move or discharge a patient.'
              : 'Open a room to see who is in it. You have view-only access.'}
          </p>
        </div>
        <Legend />
      </div>

      <div className={styles.filters}>
        <div className="seg" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map(f => (
            <button key={f.id} aria-pressed={filterStatus === f.id} onClick={() => setFilterStatus(f.id)}>
              {f.label} <span className="count">{countOf(f.id)}</span>
            </button>
          ))}
        </div>
        <select className={`select ${styles.typeSelect}`} value={filterType} onChange={e => setFilterType(e.target.value)} aria-label="Filter by room type">
          <option value="all">All room types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      <BedBoard rooms={filtered} onOpenRoom={onOpenRoom} />
    </div>
  );
}
