import Link from 'next/link';
import { Wires } from '@/lib/Wires';

export default function NotFound() {
  return (
    <main className="wd-home">
      <Wires />
      <section className="wd-card">
        <p className="wd-prompt">
          <b>$</b> call <span>→</span> 404
        </p>
        <h1 className="wd-h1">
          WRONG <span className="wd-sticker">WIRE.</span>
        </h1>
        <p className="wd-sub">That call link doesn&apos;t look right. Double-check it, or start fresh.</p>
        <div className="wd-row" style={{ marginTop: '1.5rem' }}>
          <Link className="wd-btn wd-btn-pink" href="/" style={{ textDecoration: 'none' }}>
            CALL HOME <span aria-hidden>→</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
