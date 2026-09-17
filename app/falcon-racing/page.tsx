import Link from 'next/link';
import FalconRacingGame from '@/components/FalconRacingGame';

export const metadata = {
  title: 'Falcon Racing – Kidgarden',
  description: 'Fly Pip the peregrine through a floating-ring course and race your best time.',
};

export default function FalconRacingPage() {
  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/games" className="text-sm font-semibold text-sky-200 hover:text-white">← All games</Link>
        <header className="my-6 flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-lime-300">Pip’s sky trails · Racing demo</p><h1 className="mt-2 text-4xl font-black sm:text-5xl">Falcon Racing</h1></div>
          <p className="max-w-sm text-sm text-slate-300">A little falcon. A big sky. Fly through every golden ring and find your fastest line.</p>
        </header>
        <FalconRacingGame />
      </div>
    </main>
  );
}
