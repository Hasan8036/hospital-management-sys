import { useState } from 'react';
import { USERS } from '../data';
import styles from './Login.module.css';

// Decorative bed board on the welcome panel: mirrors the real board's three states.
const PREVIEW = [
  ['ER', 'occupied'], ['101', 'vacant'], ['C1', 'prep'], ['C2', 'vacant'],
  ['201', 'occupied'], ['202', 'occupied'], ['203', 'vacant'], ['204', 'prep'],
  ['205', 'occupied'], ['206', 'vacant'], ['207', 'occupied'], ['C3', 'vacant'],
];

export default function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setTimeout(() => {
      const user = USERS.find(u => u.username === username.trim() && u.password === password);
      if (user) {
        onLogin(user);
      } else {
        setError('That username and password don’t match. Check them and try again.');
        setLoading(false);
      }
    }, 300);
  }

  return (
    <div className={styles.page}>
      <div className={styles.panel}>
        <div className={styles.brand}>
          <div className={styles.mark} aria-hidden="true">
            <svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" /></svg>
          </div>
          <div>
            <div className={styles.brandName}>Family Care Hospital</div>
            <div className={styles.brandCity}>Attock</div>
          </div>
        </div>

        <div className={styles.preview} aria-hidden="true">
          {PREVIEW.map(([id, s], i) => (
            <div key={i} className={`${styles.cell} ${styles[s]}`}>{id}</div>
          ))}
        </div>

        <p className={styles.tagline}>Every bed in the hospital, on one board.</p>
      </div>

      <div className={styles.formSide}>
        <form onSubmit={handleSubmit} className={styles.form} autoComplete="off">
          <h1 className={styles.title}>Sign in</h1>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              className="input"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              className="input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </div>
          {error && <p className={styles.error} role="alert">{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={loading || !username || !password}>
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <div className={styles.footer}>Software by Halik</div>
      </div>
    </div>
  );
}
