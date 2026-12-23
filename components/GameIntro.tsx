import Image from 'next/image';
import type { ReactNode } from 'react';

export default function GameIntro({ game, title, instructions, children }: {
  game: string;
  title: string;
  instructions: string;
  children: ReactNode;
}) {
  return (
    <section className="garden-panel game-intro">
      <Image src={`/game-art/${game}.webp`} width={506} height={334} alt="" unoptimized priority />
      <div>
        <h2>{title}</h2>
        <p>{instructions}</p>
        {children}
      </div>
    </section>
  );
}
