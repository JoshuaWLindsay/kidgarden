import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Tic-Tac-Toe | Kid Garden' };

// One static page in public/garden-play/ holds all three garden games;
// the part after # picks which one it shows.
export default function GamePage() {
  return (
    <iframe
      title="Tic-Tac-Toe"
      src="/garden-play/index.html#tic-tac-toe"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        border: 0,
        background: '#a9cc93',
        zIndex: 50,
      }}
    />
  );
}
