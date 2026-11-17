import Link from 'next/link';
import styles from './Header.module.css';
import { LogoMark } from './LogoMark';

export function Header() {
  return (
    <header className={styles.topbar}>
      <Link href="/" className={styles.brand} aria-label="Code Vaidya home">
        <LogoMark />
        <span className={styles.wordmark}>
          <span className={styles.wmCode}>code</span>
          <span className={styles.wmName}>Vaidya</span>
        </span>
        <small className={styles.by}>by Rirote Global</small>
      </Link>
      <nav className={styles.nav} aria-label="Main">
        <Link href="/">Projects</Link>
        <Link href="/status">Status</Link>
      </nav>
    </header>
  );
}
