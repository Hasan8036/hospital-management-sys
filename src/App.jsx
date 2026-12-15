import { useEffect, useRef, useState } from 'react';
import Login from './components/Login';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import RoomsView from './components/RoomsView';
import RoomModal from './components/RoomModal';
import Analytics from './components/Analytics';
import HistoryView from './components/HistoryView';
import { freshChecklist, INITIAL_ROOMS, LAYOUT_FIELDS, daysBetween } from './data';
import styles from './App.module.css';

import { db } from './firebase';
import {
  collection,
  onSnapshot,
  doc,
  updateDoc,
  increment,
  runTransaction
} from 'firebase/firestore';

const LAYOUT_ORDER = Object.fromEntries(INITIAL_ROOMS.map((r, i) => [r.id, i]));

function sortRooms(list) {
  return [...list].sort((a, b) => {
    const oa = a.order ?? LAYOUT_ORDER[a.id] ?? 999;
    const ob = b.order ?? LAYOUT_ORDER[b.id] ?? 999;
    return oa - ob || a.id.localeCompare(b.id);
  });
}

function nowStamp() {
  return new Date().toISOString();
}

export default function App() {
  const [user, setUser] = useState(null);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [rooms, setRooms] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const syncedRef = useRef(false);

  function handleLogin(u) {
    setUser(u);
    setActiveTab('dashboard');
  }

  function handleLogout() {
    setUser(null);
    setSelectedRoom(null);
    setActiveTab('dashboard');
  }

  // ---------------------------
  // FIRESTORE REALTIME SYNC
  // ---------------------------
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'rooms'), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setRooms(sortRooms(data));
      setLoaded(true);

      // Keep Firestore in step with the room layout in data.js:
      // create rooms that don't exist yet (e.g. 101, ER beds) and update
      // name/type/floor/ward/order on existing ones. Patient data is never touched.
      if (!syncedRef.current && !snapshot.metadata.fromCache) {
        syncedRef.current = true;
        const byId = new Map(data.map(r => [r.id, r]));
        INITIAL_ROOMS.forEach(room => {
          const ref = doc(db, 'rooms', room.id);
          const current = byId.get(room.id);
          if (!current) {
            runTransaction(db, async (tx) => {
              const snap = await tx.get(ref);
              if (!snap.exists()) tx.set(ref, room);
            }).catch(err => console.error(`Could not create ${room.id}`, err));
            return;
          }
          const changes = {};
          LAYOUT_FIELDS.forEach(f => {
            if (current[f] !== room[f]) changes[f] = room[f];
          });
          if (Object.keys(changes).length) {
            updateDoc(ref, changes).catch(err => console.error(`Could not update ${room.id}`, err));
          }
        });
      }
    });

    return () => unsub();
  }, []);

  // ---------------------------
  // FIRESTORE ACTIONS
  // ---------------------------
  async function admitPatient(roomId, data) {
    if (!data.procedure) throw new Error('Choose a procedure before admitting.');
    await updateDoc(doc(db, 'rooms', roomId), {
      status: 'occupied',
      patient: data.patient,
      mrNumber: data.mrNumber,
      contactNumber: data.contactNumber,
      admitDate: data.admitDate,
      admitTime: data.admitTime,
      procedure: data.procedure,
      transfers: [],
      allocations: increment(1),
    });
  }

  // Move an admitted patient to a free room without re-admitting them.
  // The patient keeps their original admission date/time and procedure;
  // the old room goes to Cleaning so it is prepared for the next patient.
  async function transferPatient(fromId, toId, data) {
    const fromRef = doc(db, 'rooms', fromId);
    const toRef = doc(db, 'rooms', toId);

    await runTransaction(db, async (tx) => {
      const fromSnap = await tx.get(fromRef);
      const toSnap = await tx.get(toRef);
      if (!fromSnap.exists() || !toSnap.exists()) throw new Error('Room not found.');

      const from = fromSnap.data();
      const to = toSnap.data();
      if (from.status !== 'occupied') throw new Error(`${fromId} has no patient to move.`);
      if (to.status !== 'vacant') throw new Error(`${toId} is no longer free. Pick another room.`);

      const transfer = {
        from: fromId,
        to: toId,
        date: data.transferDate,
        time: data.transferTime,
      };

      tx.update(toRef, {
        status: 'occupied',
        patient: from.patient,
        mrNumber: from.mrNumber ?? null,
        contactNumber: from.contactNumber ?? null,
        admitDate: from.admitDate ?? null,
        admitTime: from.admitTime ?? null,
        procedure: from.procedure ?? null,
        transfers: [...(from.transfers || []), transfer],
        allocations: increment(1),
      });

      tx.update(fromRef, {
        status: 'prep',
        patient: null,
        mrNumber: null,
        contactNumber: null,
        admitDate: null,
        admitTime: null,
        procedure: null,
        transfers: [],
        prepSince: nowStamp(),
        checklist: freshChecklist(),
      });
    });
  }

  async function dischargePatient(roomId, data) {
    const r = rooms.find(x => x.id === roomId);
    if (!r) return;
    if (!data.procedure) throw new Error('Choose the procedure before discharging.');

    const entry = {
      patient: r.patient,
      mrNumber: r.mrNumber || '',
      contactNumber: r.contactNumber || '',
      from: r.admitDate || data.dischargeDate,
      admitTime: r.admitTime || '',
      to: data.dischargeDate,
      dischargeTime: data.dischargeTime,
      days: daysBetween(r.admitDate || data.dischargeDate, data.dischargeDate),
      procedure: data.procedure,
      transfers: r.transfers || [],
    };

    await updateDoc(doc(db, 'rooms', roomId), {
      status: 'prep',
      patient: null,
      mrNumber: null,
      contactNumber: null,
      admitDate: null,
      admitTime: null,
      procedure: null,
      transfers: [],
      prepSince: nowStamp(),
      checklist: freshChecklist(),
      history: [entry, ...(r.history || [])],
    });
  }

  async function toggleCheck(roomId, checkId) {
    const r = rooms.find(x => x.id === roomId);
    if (!r) return;

    await updateDoc(doc(db, 'rooms', roomId), {
      [`checklist.${checkId}`]: !r.checklist?.[checkId]
    });
  }

  async function markReady(roomId) {
    const r = rooms.find(x => x.id === roomId);
    const update = {
      status: 'vacant',
      checklist: freshChecklist(),
      prepSince: null,
    };
    // Record how long cleaning took, for the turnaround analytics.
    if (r?.prepSince) {
      const end = nowStamp();
      const hours = Math.round(((new Date(end) - new Date(r.prepSince)) / 3600000) * 10) / 10;
      update.turnarounds = [{ start: r.prepSince, end, hours }, ...(r.turnarounds || [])].slice(0, 100);
    }
    await updateDoc(doc(db, 'rooms', roomId), update);
  }

  // ---------------------------
  // LOGIN GATE
  // ---------------------------
  if (!user) return <Login onLogin={handleLogin} />;

  const room = selectedRoom ? rooms.find(r => r.id === selectedRoom) : null;
  const openRoom = (id) => setSelectedRoom(id);

  return (
    <div className={styles.layout}>
      <Sidebar
        user={user}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogout={handleLogout}
      />

      <main className={styles.main}>
        {!loaded ? (
          <div className={styles.loading}>Loading rooms…</div>
        ) : (
          <>
            {activeTab === 'dashboard' && (
              <Dashboard rooms={rooms} user={user} onNavigate={setActiveTab} onOpenRoom={openRoom} />
            )}

            {activeTab === 'rooms' && (
              <RoomsView rooms={rooms} role={user.role} onOpenRoom={openRoom} />
            )}

            {activeTab === 'analytics' && user.role === 'admin' && (
              <Analytics rooms={rooms} />
            )}

            {activeTab === 'history' && user.role === 'admin' && (
              <HistoryView rooms={rooms} />
            )}
          </>
        )}
      </main>

      {room && (
        <RoomModal
          key={room.id}
          room={room}
          rooms={rooms}
          role={user.role}
          onClose={() => setSelectedRoom(null)}
          onAdmit={admitPatient}
          onDischarge={dischargePatient}
          onTransfer={transferPatient}
          onToggleCheck={toggleCheck}
          onMarkReady={markReady}
        />
      )}
    </div>
  );
}
