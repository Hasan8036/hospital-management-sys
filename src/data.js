export const CHECKLIST_ITEMS = [
  { id: 'bedsheets',    label: 'Bedsheets and pillow covers changed' },
  { id: 'bed',          label: 'Bed cleaned and disinfected' },
  { id: 'furniture',    label: 'Furniture wiped' },
  { id: 'floor',        label: 'Floor mopped' },
  { id: 'disinfection', label: 'Room disinfected' },
  { id: 'dustbin',      label: 'Dustbin emptied and lined' },
  { id: 'toilet',       label: 'Toilet cleaned' },
  { id: 'soap',         label: 'Soap in toilet' },
  { id: 'water',        label: 'Water supply working' },
  { id: 'lights',       label: 'Lights and fans working' },
];

// Procedures offered when admitting to a room / cabin vs. an emergency bed.
export const ROOM_PROCEDURES = ['SVD', 'LSCS', 'DNC', 'HTX', 'Laparotomy', 'T.O.P'];
export const ER_PROCEDURES = ['McDonald stitch', 'Cervical stitch', 'SVD', 'Termination', 'T.O.P'];

export function proceduresFor(room) {
  return room?.ward === 'Emergency' ? ER_PROCEDURES : ROOM_PROCEDURES;
}

// Every procedure the app knows about (used for filters and analytics).
export const ALL_PROCEDURES = [...new Set([...ROOM_PROCEDURES, ...ER_PROCEDURES])];

export function freshChecklist() {
  const obj = {};
  CHECKLIST_ITEMS.forEach(c => (obj[c.id] = false));
  return obj;
}

export const FLOORS = [
  { id: 0, label: 'Ground floor' },
  { id: 1, label: 'First floor' },
];

export function floorLabel(floor) {
  return FLOORS.find(f => f.id === floor)?.label ?? `Floor ${floor}`;
}

// Layout of the hospital. `name`, `type`, `floor`, `ward` and `order` are kept
// in sync with Firestore on load, so editing them here updates the live app.
// Patient data in Firestore is never overwritten by this list.
const ROOM_LAYOUT = [
  { id: 'ER-1', name: 'ER bed 1', type: 'Emergency', floor: 0, ward: 'Emergency' },
  { id: 'ER-2', name: 'ER bed 2', type: 'Emergency', floor: 0, ward: 'Emergency' },
  { id: '101',  name: 'Room 101', type: 'Standard',  floor: 0, ward: 'Private' },
  { id: 'C1',   name: 'Cabin 1',  type: 'Cabin',     floor: 0, ward: 'Ward' },
  { id: 'C2',   name: 'Cabin 2',  type: 'Cabin',     floor: 0, ward: 'Ward' },
  { id: 'C3',   name: 'Cabin 3',  type: 'Cabin',     floor: 0, ward: 'Ward' },
  { id: 'C4',   name: 'Cabin 4',  type: 'Cabin',     floor: 0, ward: 'Ward' },
  { id: '201',  name: 'Room 201', type: 'VIP',       floor: 1, ward: 'Private' },
  { id: '202',  name: 'Room 202', type: 'VIP',       floor: 1, ward: 'Private' },
  { id: '203',  name: 'Room 203', type: 'Standard',  floor: 1, ward: 'Private' },
  { id: '204',  name: 'Room 204', type: 'Standard',  floor: 1, ward: 'Private' },
  { id: '205',  name: 'Room 205', type: 'Standard',  floor: 1, ward: 'Private' },
  { id: '206',  name: 'Room 206', type: 'Semi-VIP',  floor: 1, ward: 'Private' },
  { id: '207',  name: 'Room 207', type: 'Standard',  floor: 1, ward: 'Private' },
];

export const LAYOUT_FIELDS = ['name', 'type', 'floor', 'ward', 'order'];

export const INITIAL_ROOMS = ROOM_LAYOUT.map((r, i) => ({
  ...r,
  order: i,
  status: 'vacant',
  patient: null,
  mrNumber: null,
  contactNumber: null,
  admitDate: null,
  admitTime: null,
  procedure: null,
  transfers: [],
  checklist: freshChecklist(),
  allocations: 0,
  vacantDays: 0,
  history: [],
  turnarounds: [],
}));

export function displayName(room) {
  return room?.name || (/^\d/.test(room?.id) ? `Room ${room.id}` : room?.id);
}

// Short label shown on the bed board tile.
export function shortName(room) {
  if (room.ward === 'Emergency') return room.id.replace('ER-', 'Bed ');
  return room.id;
}

export const USERS = [
  { id: 1, username: 'admin',     password: 'admin123',     role: 'admin',     name: 'Admin',          avatar: 'AD' },
  { id: 2, username: 'reception', password: 'reception123', role: 'reception', name: 'Reception desk', avatar: 'RD' },
];

export const STATUS_CONFIG = {
  occupied: { label: 'Occupied' },
  vacant:   { label: 'Free' },
  prep:     { label: 'Cleaning' },
};

export const ROOM_TYPES = ['Emergency', 'VIP', 'Semi-VIP', 'Standard', 'Cabin'];

export function daysBetween(a, b) {
  if (!a || !b) return 0;
  return Math.max(0, Math.round((new Date(b) - new Date(a)) / 86400000));
}

export function todayISO() {
  const d = new Date();
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T00:00:00');
  if (isNaN(d)) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export function formatTime(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  if (isNaN(h)) return t;
  const ampm = h >= 12 ? 'pm' : 'am';
  const hh = h % 12 || 12;
  return `${hh}:${String(m).padStart(2, '0')} ${ampm}`;
}
