// Pure calculations behind the Analytics page. No React here, so it can be tested on its own.
import { todayISO } from './data';

const DAY = 86400000;

function toDate(iso) { return new Date(iso + 'T00:00:00'); }
function addDays(iso, n) {
  const d = toDate(iso);
  d.setDate(d.getDate() + n);
  const off = d.getTimezoneOffset();
  return new Date(d.getTime() - off * 60000).toISOString().slice(0, 10);
}
function diffDays(a, b) { return Math.round((toDate(b) - toDate(a)) / DAY); }

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
export const MONTHS_SHORT = MONTHS.map(m => m.slice(0, 3));
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const TIME_BLOCKS = [
  { label: '12–4 am', from: 0 },
  { label: '4–8 am', from: 4 },
  { label: '8 am–12', from: 8 },
  { label: '12–4 pm', from: 12 },
  { label: '4–8 pm', from: 16 },
  { label: '8 pm–12', from: 20 },
];
export const STAY_BUCKETS = [
  { label: 'Same day', test: d => d === 0 },
  { label: '1 day', test: d => d === 1 },
  { label: '2 days', test: d => d === 2 },
  { label: '3 days', test: d => d === 3 },
  { label: '4–5 days', test: d => d >= 4 && d <= 5 },
  { label: '6+ days', test: d => d >= 6 },
];

/** The period being analysed: a whole year, or one month of it. End is capped at today. */
export function periodBounds(year, month) {
  const start = month === null
    ? `${year}-01-01`
    : `${year}-${String(month + 1).padStart(2, '0')}-01`;
  const lastDay = month === null
    ? `${year}-12-31`
    : addDays(month === 11 ? `${year + 1}-01-01` : `${year}-${String(month + 2).padStart(2, '0')}-01`, -1);
  const today = todayISO();
  const end = lastDay < today ? lastDay : today;
  return { start, end, days: Math.max(0, diffDays(start, end) + 1), future: start > today };
}

/** Every stay, discharged or still in hospital, with the room it ended in. */
export function allStays(rooms) {
  const today = todayISO();
  const stays = [];
  rooms.forEach(r => {
    (r.history || []).forEach(h => {
      if (!h.from) return;
      stays.push({ ...h, roomId: r.id, room: r, ongoing: false, to: h.to || h.from });
    });
    if (r.status === 'occupied' && r.admitDate) {
      stays.push({
        patient: r.patient, mrNumber: r.mrNumber, contactNumber: r.contactNumber,
        from: r.admitDate, admitTime: r.admitTime, to: today, procedure: r.procedure,
        transfers: r.transfers || [], roomId: r.id, room: r, ongoing: true,
        days: diffDays(r.admitDate, today),
      });
    }
  });
  return stays;
}

/** Split a stay into the pieces spent in each room, using its transfers. */
export function segments(stay) {
  const t = [...(stay.transfers || [])].sort((a, b) => (a.date || '').localeCompare(b.date || ''));
  if (!t.length) return [{ roomId: stay.roomId, start: stay.from, end: stay.to }];
  const segs = [];
  let start = stay.from;
  t.forEach(tr => {
    segs.push({ roomId: tr.from, start, end: tr.date || start });
    start = tr.date || start;
  });
  segs.push({ roomId: stay.roomId, start, end: stay.to });
  return segs;
}

/** Bed-days a segment used inside the period. Nights count; a same-day stay counts as one. */
function occupiedDays(seg, start, end) {
  const s = seg.start > start ? seg.start : start;
  const eExclusive = seg.end < addDays(end, 1) ? seg.end : addDays(end, 1);
  if (s > end) return 0;
  const nights = diffDays(s, eExclusive);
  if (nights > 0) return nights;
  // same-day segment that falls inside the period
  return seg.start >= start && seg.start <= end && seg.start === seg.end ? 1 : 0;
}

const inRange = (iso, start, end) => iso && iso >= start && iso <= end;

export function computeAnalytics(rooms, year, month) {
  const { start, end, days } = periodBounds(year, month);
  const stays = allStays(rooms);
  const admitted = stays.filter(s => inRange(s.from, start, end));
  const discharged = stays.filter(s => !s.ongoing && inRange(s.to, start, end));
  const byId = Object.fromEntries(rooms.map(r => [r.id, r]));

  // ----- Headline figures -----
  const avgStay = discharged.length
    ? discharged.reduce((s, x) => s + (x.days || 0), 0) / discharged.length
    : null;

  const roomDays = Object.fromEntries(rooms.map(r => [r.id, 0]));
  stays.forEach(st => segments(st).forEach(seg => {
    if (roomDays[seg.roomId] !== undefined) roomDays[seg.roomId] += occupiedDays(seg, start, end);
  }));
  const capacity = rooms.length * days;
  const usedDays = Object.values(roomDays).reduce((a, b) => a + b, 0);
  const occupancy = capacity ? Math.min(1, usedDays / capacity) : null;

  const turnarounds = rooms.flatMap(r => (r.turnarounds || [])
    .filter(t => t.end && inRange(t.end.slice(0, 10), start, end))
    .map(t => ({ ...t, roomId: r.id })));
  const avgTurnaround = turnarounds.length
    ? turnarounds.reduce((s, t) => s + t.hours, 0) / turnarounds.length
    : null;

  // ----- Admissions by month (always the whole year) -----
  const monthly = MONTHS_SHORT.map((m, i) => ({ month: m, index: i, rooms: 0, er: 0 }));
  stays.forEach(s => {
    const d = toDate(s.from);
    if (d.getFullYear() !== year) return;
    const firstRoom = segments(s)[0].roomId;
    const isER = byId[firstRoom]?.ward === 'Emergency';
    monthly[d.getMonth()][isER ? 'er' : 'rooms'] += 1;
  });

  // ----- Procedures -----
  const procMap = {};
  admitted.forEach(s => {
    const key = s.procedure || 'Not recorded';
    procMap[key] ||= { name: key, count: 0, stayDays: 0, staysDone: 0, missing: !s.procedure };
    procMap[key].count += 1;
    if (!s.ongoing) { procMap[key].stayDays += s.days || 0; procMap[key].staysDone += 1; }
  });
  const procedures = Object.values(procMap)
    .map(p => ({ ...p, avgStay: p.staysDone ? p.stayDays / p.staysDone : null }))
    .sort((a, b) => (a.missing - b.missing) || b.count - a.count);

  // ----- Occupancy per room -----
  const roomOccupancy = rooms.map(r => ({
    id: r.id, room: r, days: roomDays[r.id],
    rate: days ? Math.min(1, roomDays[r.id] / days) : 0,
    admissions: admitted.filter(s => segments(s)[0].roomId === r.id).length,
  }));

  // ----- Room type demand -----
  const typeMap = {};
  rooms.forEach(r => {
    typeMap[r.type] ||= { type: r.type, rooms: 0, days: 0, admissions: 0 };
    typeMap[r.type].rooms += 1;
    typeMap[r.type].days += roomDays[r.id];
  });
  admitted.forEach(s => {
    const t = byId[segments(s)[0].roomId]?.type;
    if (t && typeMap[t]) typeMap[t].admissions += 1;
  });
  const roomTypes = Object.values(typeMap).map(t => ({ ...t, rate: days ? t.days / (t.rooms * days) : 0 }));

  // ----- Arrival pattern (weekday x time of day) -----
  const heat = WEEKDAYS.map(() => TIME_BLOCKS.map(() => 0));
  let withTime = 0;
  admitted.forEach(s => {
    if (!s.admitTime) return;
    const h = parseInt(s.admitTime.split(':')[0], 10);
    if (isNaN(h)) return;
    const wd = (toDate(s.from).getDay() + 6) % 7;
    heat[wd][Math.min(5, Math.floor(h / 4))] += 1;
    withTime += 1;
  });
  const heatMax = Math.max(0, ...heat.flat());

  // ----- Length of stay distribution -----
  const stayDist = STAY_BUCKETS.map(b => ({ label: b.label, count: discharged.filter(s => b.test(s.days || 0)).length }));

  // ----- Readmissions: same MR number admitted again within 30 days of a discharge -----
  const byMR = {};
  stays.forEach(s => {
    const mr = (s.mrNumber || '').trim().toUpperCase();
    if (!mr) return;
    (byMR[mr] ||= []).push(s);
  });
  const readmissions = [];
  Object.values(byMR).forEach(list => {
    list.sort((a, b) => a.from.localeCompare(b.from));
    for (let i = 1; i < list.length; i++) {
      const prev = list[i - 1];
      const cur = list[i];
      if (prev.ongoing) continue;
      const gap = diffDays(prev.to, cur.from);
      if (gap >= 0 && gap <= 30 && inRange(cur.from, start, end)) readmissions.push({ ...cur, gap, prev });
    }
  });

  const transfers = stays.flatMap(s => (s.transfers || []).filter(t => inRange(t.date, start, end)).map(t => ({ ...t, patient: s.patient })));

  const slowestTurnaround = Object.values(turnarounds.reduce((m, t) => {
    m[t.roomId] ||= { roomId: t.roomId, total: 0, n: 0 };
    m[t.roomId].total += t.hours; m[t.roomId].n += 1;
    return m;
  }, {})).map(x => ({ ...x, avg: x.total / x.n })).sort((a, b) => b.avg - a.avg)[0] || null;

  return {
    start, end, days,
    admissions: admitted.length,
    dischargesCount: discharged.length,
    inHospital: stays.filter(s => s.ongoing).length,
    avgStay, occupancy, avgTurnaround, turnaroundCount: turnarounds.length, slowestTurnaround,
    monthly, procedures, roomOccupancy, roomTypes,
    heat, heatMax, withTime, stayDist,
    readmissions, transfers,
    missingProcedure: admitted.filter(s => !s.procedure).length,
    discharged,
  };
}
