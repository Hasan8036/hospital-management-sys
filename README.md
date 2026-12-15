# Family Care Hospital Attock — Room Management System

A React app for private ward room management with role-based access control.

## Quick Start

Requirements: **Node.js 18+** → download from https://nodejs.org

```bash
cd hospital-app
npm install
npm run dev
```

Open http://localhost:5173

## Login

| Role      | Username    | Password       |
|-----------|-------------|----------------|
| Admin     | `admin`     | `admin123`     |
| Reception | `reception` | `reception123` |

**Admin** — full access: admit, discharge, checklist, analytics, history  
**Reception** — view only: see room status, no controls

## Features

- Bed board for the whole hospital, by floor: free (white), occupied (solid blue) and cleaning (striped)
- Admit with name, MR number, contact, date and time. A procedure is required
- Move a patient to any free room without re-admitting them (admission date and procedure carry over; the old room goes to cleaning)
- Discharge with date and time; the procedure can be corrected at discharge
- 10-item cleaning checklist after every discharge or move; cleaning time is recorded
- Patient records: search by name, MR number or phone, filter by room or procedure, download as CSV
- Analytics (admin): admissions by month, bed occupancy per room, average stay, procedures, length of stay,
  arrival times by day and hour, demand by room type, 30-day readmissions, room changes, cleaning time, printable report
- Works on phones: bottom tab bar, room details open as a bottom sheet

## Procedures

| Where          | Procedures                                          |
|----------------|-----------------------------------------------------|
| Rooms, cabins  | SVD, LSCS, DNC, HTX                                 |
| Emergency beds | Laparotomy, T.O.P, McDonald stitch, Cervical stitch |

Edit `ROOM_PROCEDURES` and `ER_PROCEDURES` in `src/data.js` to change them.

## Rooms

| Room       | Type      | Floor  |
|------------|-----------|--------|
| ER bed 1   | Emergency | Ground |
| ER bed 2   | Emergency | Ground |
| 101        | Standard  | Ground |
| C1 to C4   | Cabin     | Ground |
| 201, 202   | VIP       | First  |
| 203 to 205 | Standard  | First  |
| 206        | Semi-VIP  | First  |
| 207        | Standard  | First  |

The room list lives in `ROOM_LAYOUT` in `src/data.js`. When the app loads, it creates any room
that is missing in Firestore and updates each room's name, type, floor and ward to match.
Patient data is never overwritten.

## Cloud Storage + Deployment

See **FIREBASE_SETUP.md** for step-by-step instructions to:
- Connect to Firebase Firestore (free tier, works globally)
- Deploy to Vercel via GitHub (same workflow you already use)

---

Software by **Halik**
