import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Falcon Racing | Kid Garden',
  description:
    'Race Pip the peregrine against a golden eagle and a common swift over Alpine Lake.',
};

// The race is a self-contained static page in public/alpine-race/, with its own
// "All games" link. The earlier 3D race (components/FalconRacingGame.tsx) is kept
// in the project but not shown here, so only one race ever runs.
export default function FalconRacingPage() {
  return (
    <iframe
      title="Falcon Racing at Alpine Lake"
      src="/alpine-race/index.html"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        border: 0,
        background: '#0b3552',
        zIndex: 50,
      }}
    />
  );
}
