import { useEffect, useRef, useState } from 'react';
import {
  CHECKLIST_ITEMS, STATUS_CONFIG, proceduresFor, displayName, shortName, floorLabel,
  formatDate, formatTime, todayISO,
} from '../data';
import { stayDay } from './RoomCard';
import styles from './RoomModal.module.css';

function nowTime() {
  return new Date().toTimeString().slice(0, 5);
}

function ProcedurePicker({ options, value, onChange, labelId }) {
  return (
    <div className="choices" role="group" aria-labelledby={labelId}>
      {options.map(p => (
        <button
          key={p}
          type="button"
          className="choice"
          aria-pressed={value === p}
          onClick={() => onChange(p)}
        >
          {p}
        </button>
      ))}
    </div>
  );
}

function Fact({ label, children, wide }) {
  if (children === null || children === undefined || children === '') return null;
  return (
    <div className={`${styles.fact} ${wide ? styles.wide : ''}`}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function transferText(transfers) {
  return transfers.map(t => `${t.from} to ${t.to} on ${formatDate(t.date)}${t.time ? `, ${formatTime(t.time)}` : ''}`).join('; ');
}

export default function RoomModal({ room, rooms = [], role, onClose, onAdmit, onDischarge, onTransfer, onToggleCheck, onMarkReady }) {
  const [view, setView] = useState('detail'); // detail | admit | transfer | discharge | record
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [record, setRecord] = useState(null);
  const closeRef = useRef(null);

  const today = todayISO();

  // Admit form
  const [patientName, setPatientName] = useState('');
  const [mrNumber, setMrNumber] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [admitDate, setAdmitDate] = useState(today);
  const [admitTime, setAdmitTime] = useState(nowTime());
  const [admitProcedure, setAdmitProcedure] = useState('');
  const [triedAdmit, setTriedAdmit] = useState(false);

  // Discharge form
  const [dischargeDate, setDischargeDate] = useState(today);
  const [dischargeTime, setDischargeTime] = useState(nowTime());
  const [dischargeProcedure, setDischargeProcedure] = useState(room.procedure || '');

  // Transfer form
  const [transferTo, setTransferTo] = useState('');
  const [transferDate, setTransferDate] = useState(today);
  const [transferTime, setTransferTime] = useState(nowTime());

  const isAdmin = role === 'admin';
  const isER = room.ward === 'Emergency';
  const procOptions = proceduresFor(room);
  const dischargeOptions = room.procedure && !procOptions.includes(room.procedure)
    ? [room.procedure, ...procOptions]
    : procOptions;
  const freeRooms = rooms.filter(r => r.id !== room.id && r.status === 'vacant');

  const checklist = room.checklist || {};
  const done = CHECKLIST_ITEMS.filter(c => checklist[c.id]).length;
  const total = CHECKLIST_ITEMS.length;
  const allDone = done === total;
  const day = stayDay(room);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // If the room changes state underneath us (another device), go back to details.
  useEffect(() => {
    if (busy) return;
    if (view === 'admit' && room.status !== 'vacant') setView('detail');
    if ((view === 'discharge' || view === 'transfer') && room.status !== 'occupied') setView('detail');
  }, [room.status, view, busy]);

  function go(v) { setError(''); setView(v); }

  async function run(fn) {
    setBusy(true);
    setError('');
    try {
      await fn();
      onClose();
    } catch (err) {
      setError(err?.message || 'That did not save. Check your connection and try again.');
      setBusy(false);
    }
  }

  function handleAdmit(e) {
    e.preventDefault();
    setTriedAdmit(true);
    if (!patientName.trim() || !admitProcedure) return;
    run(() => onAdmit(room.id, {
      patient: patientName.trim(),
      mrNumber: mrNumber.trim(),
      contactNumber: contactNumber.trim(),
      admitDate,
      admitTime,
      procedure: admitProcedure,
    }));
  }

  function handleDischarge(e) {
    e.preventDefault();
    if (!dischargeProcedure) return;
    run(() => onDischarge(room.id, { dischargeDate, dischargeTime, procedure: dischargeProcedure }));
  }

  function handleTransfer(e) {
    e.preventDefault();
    if (!transferTo) return;
    run(() => onTransfer(room.id, transferTo, { transferDate, transferTime }));
  }

  const titles = {
    detail: floorLabel(room.floor),
    admit: `Admit to ${displayName(room)}`,
    transfer: 'Move to another room',
    discharge: 'Discharge patient',
    record: 'Past stay',
  };

  return (
    <div className={styles.overlay} onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-labelledby="drawer-title">
        <header className={`${styles.head} ${styles['head_' + room.status] || ''}`}>
          <div className={styles.headTop}>
            {view !== 'detail' ? (
              <button className={styles.back} onClick={() => go('detail')}>Back</button>
            ) : <span />}
            <button ref={closeRef} className={styles.close} onClick={onClose} aria-label="Close">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
          <div className={styles.headMain}>
            <div className={styles.bigNum}>{shortName(room)}</div>
            <div className={styles.headText}>
              <h2 id="drawer-title" className={styles.title}>{titles[view]}</h2>
              <div className={styles.tags}>
                <span className={`tag ${isER ? 'tag-er' : ''}`}>{isER ? 'Emergency room' : room.type}</span>
                <span className={styles.stateTag}>
                  {room.status !== 'occupied' && <i className={`swatch swatch-${room.status}`} />}
                  {STATUS_CONFIG[room.status]?.label}
                </span>
              </div>
            </div>
          </div>
        </header>

        <div className={styles.body}>
          {/* ---------------- DETAIL ---------------- */}
          {view === 'detail' && (
            <>
              {room.status === 'occupied' && (
                <section className={styles.section}>
                  <div className={styles.patientName}>{room.patient}</div>
                  <dl className={styles.facts}>
                    <Fact label="Procedure">
                      {room.procedure
                        ? <span className="tag tag-proc">{room.procedure}</span>
                        : <span className={styles.missing}>Not recorded</span>}
                    </Fact>
                    <Fact label="Stay">{day ? `Day ${day}` : null}</Fact>
                    <Fact label="Admitted">{room.admitDate ? `${formatDate(room.admitDate)}${room.admitTime ? `, ${formatTime(room.admitTime)}` : ''}` : null}</Fact>
                    <Fact label="MR number">{room.mrNumber}</Fact>
                    <Fact label="Contact">{room.contactNumber}</Fact>
                    {room.transfers?.length > 0 && (
                      <Fact label="Moved" wide>{transferText(room.transfers)}</Fact>
                    )}
                  </dl>
                </section>
              )}

              {room.status === 'vacant' && (
                <section className={styles.section}>
                  <p className={styles.lead}>This {isER ? 'bed' : 'room'} is clean and free.</p>
                </section>
              )}

              {room.status === 'prep' && (
                <section className={styles.section}>
                  <div className={styles.checkHead}>
                    <h3 className={styles.h3}>Cleaning checklist</h3>
                    <span className={styles.checkCount}>{done} of {total}</span>
                  </div>
                  <ul className={styles.checklist}>
                    {CHECKLIST_ITEMS.map(item => (
                      <li key={item.id}>
                        <label className={`${styles.check} ${checklist[item.id] ? styles.checked : ''}`}>
                          <input
                            type="checkbox"
                            checked={!!checklist[item.id]}
                            disabled={!isAdmin}
                            onChange={() => onToggleCheck(room.id, item.id)}
                          />
                          <span>{item.label}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {(room.history || []).length > 0 && (
                <section className={styles.section}>
                  <h3 className={styles.h3}>Past patients in this {isER ? 'bed' : 'room'}</h3>
                  <ul className={styles.past}>
                    {room.history.slice(0, 6).map((h, i) => (
                      <li key={i}>
                        <button onClick={() => { setRecord(h); go('record'); }}>
                          <span className={styles.pastName}>{h.patient}</span>
                          <span className={styles.pastMeta}>{h.procedure || 'No procedure'}</span>
                          <span className={styles.pastDate}>{formatDate(h.to)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {room.history.length > 6 && (
                    <p className={styles.more}>
                      {room.history.length - 6} older stays are in Patient records.
                    </p>
                  )}
                </section>
              )}
            </>
          )}

          {/* ---------------- ADMIT ---------------- */}
          {view === 'admit' && (
            <form id="admit-form" className={styles.form} onSubmit={handleAdmit} noValidate>
              <div className="field">
                <label htmlFor="pname">Patient name <span className="req">*</span></label>
                <input id="pname" className="input" value={patientName} onChange={e => setPatientName(e.target.value)} autoFocus autoComplete="off" />
                {triedAdmit && !patientName.trim() && <span className="field-error">Enter the patient's name.</span>}
              </div>
              <div className="field">
                <span className="field-label" id="proc-label">Procedure <span className="req">*</span></span>
                <ProcedurePicker options={procOptions} value={admitProcedure} onChange={setAdmitProcedure} labelId="proc-label" />
                {triedAdmit && !admitProcedure && <span className="field-error">Choose a procedure. A patient can't be admitted without one.</span>}
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="mr">MR number</label>
                  <input id="mr" className="input" value={mrNumber} onChange={e => setMrNumber(e.target.value)} placeholder="MR-00123" autoComplete="off" />
                </div>
                <div className="field">
                  <label htmlFor="phone">Contact number</label>
                  <input id="phone" type="tel" className="input" value={contactNumber} onChange={e => setContactNumber(e.target.value)} placeholder="0300 1234567" autoComplete="off" />
                </div>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="adate">Admission date</label>
                  <input id="adate" type="date" className="input" value={admitDate} onChange={e => setAdmitDate(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="atime">Admission time</label>
                  <input id="atime" type="time" className="input" value={admitTime} onChange={e => setAdmitTime(e.target.value)} />
                </div>
              </div>
            </form>
          )}

          {/* ---------------- TRANSFER ---------------- */}
          {view === 'transfer' && (
            <form id="transfer-form" className={styles.form} onSubmit={handleTransfer}>
              <p className={styles.lead}>
                Moving <strong>{room.patient}</strong>. The admission date and procedure stay the same, and {shortName(room)} goes to cleaning.
              </p>
              {freeRooms.length > 0 ? (
                <>
                  <div className="field">
                    <span className="field-label" id="to-label">Move to <span className="req">*</span></span>
                    <div className="choices" role="group" aria-labelledby="to-label">
                      {freeRooms.map(r => (
                        <button
                          key={r.id}
                          type="button"
                          className="choice"
                          aria-pressed={transferTo === r.id}
                          onClick={() => setTransferTo(r.id)}
                        >
                          {r.ward === 'Emergency' ? `ER ${shortName(r)}` : r.id}{' '}
                          <small>{r.ward === 'Emergency' ? 'Emergency' : r.type}</small>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="field-row">
                    <div className="field">
                      <label htmlFor="tdate">Date</label>
                      <input id="tdate" type="date" className="input" value={transferDate} onChange={e => setTransferDate(e.target.value)} />
                    </div>
                    <div className="field">
                      <label htmlFor="ttime">Time</label>
                      <input id="ttime" type="time" className="input" value={transferTime} onChange={e => setTransferTime(e.target.value)} />
                    </div>
                  </div>
                </>
              ) : (
                <p className={styles.notice}>No room is free right now. A room becomes free once its cleaning checklist is complete.</p>
              )}
            </form>
          )}

          {/* ---------------- DISCHARGE ---------------- */}
          {view === 'discharge' && (
            <form id="discharge-form" className={styles.form} onSubmit={handleDischarge}>
              <p className={styles.lead}>
                Discharging <strong>{room.patient}</strong>{room.mrNumber ? ` (${room.mrNumber})` : ''}.
              </p>
              <div className="field">
                <span className="field-label" id="dproc-label">Procedure <span className="req">*</span></span>
                <ProcedurePicker options={dischargeOptions} value={dischargeProcedure} onChange={setDischargeProcedure} labelId="dproc-label" />
                <span className="field-hint">
                  {room.procedure ? 'Change this only if a different procedure was done.' : 'No procedure was recorded at admission. Choose one to discharge.'}
                </span>
              </div>
              <div className="field-row">
                <div className="field">
                  <label htmlFor="ddate">Discharge date</label>
                  <input id="ddate" type="date" className="input" value={dischargeDate} min={room.admitDate || undefined} onChange={e => setDischargeDate(e.target.value)} />
                </div>
                <div className="field">
                  <label htmlFor="dtime">Discharge time</label>
                  <input id="dtime" type="time" className="input" value={dischargeTime} onChange={e => setDischargeTime(e.target.value)} />
                </div>
              </div>
            </form>
          )}

          {/* ---------------- PAST RECORD ---------------- */}
          {view === 'record' && record && (
            <section className={styles.section}>
              <div className={styles.patientName}>{record.patient}</div>
              <dl className={styles.facts}>
                <Fact label="Procedure">{record.procedure ? <span className="tag tag-proc">{record.procedure}</span> : 'Not recorded'}</Fact>
                <Fact label="Length of stay">{record.days !== undefined ? `${record.days} day${record.days === 1 ? '' : 's'}` : null}</Fact>
                <Fact label="Admitted">{`${formatDate(record.from)}${record.admitTime ? `, ${formatTime(record.admitTime)}` : ''}`}</Fact>
                <Fact label="Discharged">{`${formatDate(record.to)}${record.dischargeTime ? `, ${formatTime(record.dischargeTime)}` : ''}`}</Fact>
                <Fact label="MR number">{record.mrNumber}</Fact>
                <Fact label="Contact">{record.contactNumber}</Fact>
                {record.transfers?.length > 0 && <Fact label="Moved" wide>{transferText(record.transfers)}</Fact>}
              </dl>
            </section>
          )}

          {error && <p className={styles.error} role="alert">{error}</p>}
        </div>

        {/* ---------------- ACTION BAR ---------------- */}
        {isAdmin && view !== 'record' && (
          <footer className={styles.foot}>
            {view === 'detail' && room.status === 'vacant' && (
              <button className="btn btn-primary btn-block" onClick={() => go('admit')}>Admit patient</button>
            )}
            {view === 'detail' && room.status === 'occupied' && (
              <>
                <button className="btn btn-quiet" onClick={() => go('transfer')}>Move to another room</button>
                <button className="btn btn-danger" onClick={() => go('discharge')}>Discharge</button>
              </>
            )}
            {view === 'detail' && room.status === 'prep' && (
              <button className="btn btn-primary btn-block" disabled={!allDone || busy} onClick={() => run(() => onMarkReady(room.id))}>
                {allDone ? 'Mark as ready' : `Tick all ${total} items to mark ready`}
              </button>
            )}

            {view === 'admit' && (
              <>
                <button type="submit" form="admit-form" className="btn btn-primary" disabled={busy}>
                  {busy ? 'Admitting…' : 'Admit patient'}
                </button>
              </>
            )}
            {view === 'transfer' && freeRooms.length > 0 && (
              <button type="submit" form="transfer-form" className="btn btn-primary" disabled={!transferTo || busy}>
                {busy ? 'Moving…' : transferTo ? `Move to ${transferTo}` : 'Choose a room'}
              </button>
            )}
            {view === 'discharge' && (
              <button type="submit" form="discharge-form" className="btn btn-danger" disabled={!dischargeProcedure || busy}>
                {busy ? 'Discharging…' : 'Discharge patient'}
              </button>
            )}
          </footer>
        )}
      </aside>
    </div>
  );
}
