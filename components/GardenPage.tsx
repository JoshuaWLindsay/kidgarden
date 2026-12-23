import type { ReactNode } from 'react';
import GardenWorld from './GardenWorld';
import Link from 'next/link';
import { Gamepad2, House, Search } from 'lucide-react';

function Leaves() {
  return (
    <svg aria-hidden="true" viewBox="0 0 55 46">
      <path d="M53 40C35 36 16 23 8 10M36 33Q25 21 33 4Q47 13 36 33M24 26Q8 28 2 15Q17 13 24 26M48 38Q30 48 20 38Q34 30 48 38" />
    </svg>
  );
}

export default function GardenPage({ title, children, directory = false }: {
  title: string;
  children: ReactNode;
  directory?: boolean;
}) {
  return (
    <GardenWorld>
      <header className="garden-header">
        <Link className="garden-home" href="/" aria-label="Kid Garden home">
          <House fill="#acd36b" aria-hidden="true" /> Kid Garden
        </Link>
        <h1><Leaves />{title}<Leaves /></h1>
        <nav aria-label="Activities">
          {!directory && (
            <Link href="/games"><Gamepad2 fill="#d9cbff" aria-hidden="true" /> Games</Link>
          )}
          <Link href="/explore"><Search aria-hidden="true" /> Explore</Link>
        </nav>
      </header>
      <main>{children}</main>
    </GardenWorld>
  );
}
