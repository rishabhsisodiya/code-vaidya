import Link from 'next/link';
import { LogoMark } from '@/components/LogoMark';
import styles from './page.module.css';

export default function ProjectsPage() {
  return (
    <>
      <div>
        <h1>All projects</h1>
        <p className="lede">Every client app, whether it&apos;s up, and what needs you.</p>
      </div>
      <section className={`panel ${styles.empty}`} aria-labelledby="empty-title">
        <LogoMark size={48} />
        <h2 id="empty-title">No projects yet</h2>
        <p>
          Projects arrive in the next release: add a client app with its repo, URLs and PM2
          processes, and it shows up here.
        </p>
        <Link href="/status" className="btn">
          Check system status
        </Link>
      </section>
    </>
  );
}
