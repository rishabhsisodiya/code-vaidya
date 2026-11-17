import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="panel">
      <h1>Page not found</h1>
      <p className="lede">There is nothing at this address.</p>
      <p>
        <Link href="/" className="btn">
          Back to projects
        </Link>
      </p>
    </section>
  );
}
