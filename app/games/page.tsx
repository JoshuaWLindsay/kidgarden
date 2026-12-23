import Image from 'next/image';
import Link from 'next/link';
import { Play } from 'lucide-react';
import GardenPage from '@/components/GardenPage';

export const metadata = { title: 'Garden Games | Kid Garden' };

const games = [
  ['wilfreds-garden', 'Wilfred’s Garden', '#247456'],
  ['carrot-quest', 'Carrot Quest', '#bd5b14'],
  ['falcon-racing', 'Falcon Racing', '#286caa'],
  ['memory-match', 'Memory Match', '#735bb7'],
  ['garden-game', 'Frog Invaders', '#087d81'],
  ['pollinator-path', 'Pollinator Path', '#b66412'],
  ['coloring-game', 'Coloring', '#cf5237'],
  ['shark-frenzy', 'Shark Frenzy', '#247897'],
  ['tic-tac-toe', 'Tic-Tac-Toe', '#b34d79'],
  ['hawk-garden', 'Hawk Garden', '#895332'],
];

export default function GamesPage() {
  return (
    <GardenPage title="Garden Games" directory>
      <div className="game-library">
        {games.map(([slug, name, color]) => (
          <Link key={slug} href={`/${slug}`} className="game-cover">
            <Image src={`/game-art/${slug}.webp`} alt="" width={506} height={334} unoptimized />
            <span>{name}<Play aria-hidden="true" fill="white" style={{ backgroundColor: color }} /></span>
          </Link>
        ))}
      </div>
    </GardenPage>
  );
}
