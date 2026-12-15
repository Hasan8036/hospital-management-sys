import styles from './Sidebar.module.css';

const ICONS = {
  dashboard: (
    <path d="M4 5h7v7H4zM13 5h7v4h-7zM13 11h7v8h-7zM4 14h7v5H4z" />
  ),
  rooms: (
    <path d="M3 18v-7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v7M3 14h18M7 9V6h4v3M3 18v2M21 18v2" />
  ),
  analytics: (
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  ),
  history: (
    <path d="M12 7v5l3 2M3.5 12a8.5 8.5 0 1 0 2.5-6M3 4v4h4" />
  ),
};

const NAV_ADMIN = [
  { id: 'dashboard', label: 'Today' },
  { id: 'rooms',     label: 'Rooms' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'history',   label: 'Patient records' },
];

const NAV_RECEPTION = [
  { id: 'dashboard', label: 'Today' },
  { id: 'rooms',     label: 'Rooms' },
];

function Icon({ name }) {
  return (
    <svg className={styles.icon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}

export default function Sidebar({ user, activeTab, onTabChange, onLogout }) {
  const nav = user.role === 'admin' ? NAV_ADMIN : NAV_RECEPTION;

  return (
    <>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.mark} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" /></svg>
          </div>
          <div>
            <div className={styles.brandName}>Family Care Hospital</div>
            <div className={styles.brandCity}>Attock</div>
          </div>
        </div>

        <nav className={styles.nav} aria-label="Main">
          {nav.map(item => (
            <button
              key={item.id}
              className={styles.navItem}
              aria-current={activeTab === item.id ? 'page' : undefined}
              onClick={() => onTabChange(item.id)}
            >
              <Icon name={item.id} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className={styles.foot}>
          <div className={styles.user}>
            <div className={styles.avatar}>{user.avatar}</div>
            <div className={styles.userText}>
              <div className={styles.userName}>{user.name}</div>
              <div className={styles.userRole}>{user.role === 'admin' ? 'Full access' : 'View only'}</div>
            </div>
          </div>
          <button className={styles.signOut} onClick={onLogout}>Sign out</button>
          <div className={styles.credit}>Software by Halik</div>
        </div>
      </aside>

      {/* Mobile: top bar + bottom tabs */}
      <header className={styles.topbar}>
        <div className={styles.brand}>
          <div className={styles.mark} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" /></svg>
          </div>
          <div className={styles.brandName}>Family Care Hospital</div>
        </div>
        <button className={styles.signOutSmall} onClick={onLogout}>Sign out</button>
      </header>

      <nav className={styles.tabbar} aria-label="Main">
        {nav.map(item => (
          <button
            key={item.id}
            className={styles.tab}
            aria-current={activeTab === item.id ? 'page' : undefined}
            onClick={() => onTabChange(item.id)}
          >
            <Icon name={item.id} />
            <span>{item.id === 'history' ? 'Records' : item.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
