import { formatDate, formatTime } from '../data';

function esc(v) {
  return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const pct = x => (x === null || x === undefined ? '–' : `${Math.round(x * 100)}%`);
const oneDp = x => (x === null || x === undefined ? '–' : (Math.round(x * 10) / 10).toString());

/** Opens a printable report for the period shown on the Analytics page. */
export function printReport(a, rooms, periodName) {
  const log = [...a.discharged].sort((x, y) => x.to.localeCompare(y.to));

  const procRows = a.procedures.map(p => `
    <tr><td>${esc(p.name)}</td><td class="r">${p.count}</td><td class="r">${p.avgStay === null ? '–' : oneDp(p.avgStay) + ' d'}</td></tr>`).join('');

  const roomRows = a.roomOccupancy.map(r => `
    <tr><td><b>${esc(r.id)}</b></td><td>${esc(r.room.type)}</td><td class="r">${r.admissions}</td><td class="r">${r.days}</td><td class="r">${pct(r.rate)}</td></tr>`).join('');

  const logRows = log.map((e, i) => `
    <tr>
      <td>${i + 1}</td><td><b>${esc(e.roomId)}</b></td><td>${esc(e.patient)}</td><td>${esc(e.mrNumber || '–')}</td>
      <td>${esc(formatDate(e.from))} ${esc(formatTime(e.admitTime))}</td>
      <td>${esc(formatDate(e.to))} ${esc(formatTime(e.dischargeTime))}</td>
      <td class="r">${e.days ?? ''}</td><td>${esc(e.procedure || '–')}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html><head><meta charset="UTF-8" />
<title>Family Care Hospital report, ${esc(periodName)}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, sans-serif; font-size: 12px; color: #17282A; padding: 28px 32px; }
  h1 { font-size: 20px; }
  .sub { color: #4A5C5D; margin: 4px 0 20px; }
  .kpis { display: flex; gap: 28px; padding: 12px 0 16px; border-bottom: 2px solid #17282A; margin-bottom: 20px; }
  .kpi b { display: block; font-size: 24px; }
  .kpi span { color: #4A5C5D; }
  h2 { font-size: 13px; margin: 18px 0 8px; }
  table { width: 100%; border-collapse: collapse; }
  th { text-align: left; font-size: 11px; color: #4A5C5D; border-bottom: 1px solid #B9C6C0; padding: 6px 8px; }
  td { padding: 6px 8px; border-bottom: 1px solid #E3E9E6; vertical-align: top; }
  .r { text-align: right; }
  .cols { display: grid; grid-template-columns: 1fr 1.4fr; gap: 24px; }
  .foot { margin-top: 24px; color: #7A8B8B; font-size: 10px; }
</style></head>
<body>
  <h1>Family Care Hospital, Attock</h1>
  <p class="sub">Patient report for ${esc(periodName)} (${esc(formatDate(a.start))} to ${esc(formatDate(a.end))}). Printed ${esc(new Date().toLocaleString('en-GB'))}.</p>
  <div class="kpis">
    <div class="kpi"><b>${a.admissions}</b><span>Admissions</span></div>
    <div class="kpi"><b>${a.dischargesCount}</b><span>Discharges</span></div>
    <div class="kpi"><b>${pct(a.occupancy)}</b><span>Bed occupancy</span></div>
    <div class="kpi"><b>${oneDp(a.avgStay)} d</b><span>Average stay</span></div>
    <div class="kpi"><b>${a.readmissions.length}</b><span>Readmitted within 30 days</span></div>
  </div>
  <div class="cols">
    <div>
      <h2>Procedures</h2>
      <table><thead><tr><th>Procedure</th><th class="r">Patients</th><th class="r">Avg stay</th></tr></thead><tbody>${procRows || '<tr><td colspan="3">None</td></tr>'}</tbody></table>
    </div>
    <div>
      <h2>Rooms</h2>
      <table><thead><tr><th>Room</th><th>Type</th><th class="r">Admissions</th><th class="r">Days in use</th><th class="r">Occupancy</th></tr></thead><tbody>${roomRows}</tbody></table>
    </div>
  </div>
  <h2>Discharged patients</h2>
  ${log.length ? `<table><thead><tr><th>#</th><th>Room</th><th>Patient</th><th>MR</th><th>Admitted</th><th>Discharged</th><th class="r">Days</th><th>Procedure</th></tr></thead><tbody>${logRows}</tbody></table>` : '<p>No patients were discharged in this period.</p>'}
  <p class="foot">Family Care Hospital Attock. Software by Halik. Confidential.</p>
</body></html>`;

  const win = window.open('', '_blank', 'width=960,height=720');
  if (!win) {
    alert('Allow pop-ups for this site to print the report.');
    return;
  }
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

