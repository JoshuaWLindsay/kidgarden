import Image from 'next/image';
import Link from 'next/link';
import { BookOpen, Play, Printer, Search } from 'lucide-react';
import GardenPage from '@/components/GardenPage';

export const metadata = { title: 'All Activities | Kid Garden' };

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

const guides = [
  ['guinea-pig-garden', 'Guinea Pig Garden', 'guinea-pig-eating-lettuce.webp'],
  ['garden-guardians', 'Garden Guardians', 'ladybug-guardian.webp'],
  ['garden-habitats', 'Garden Habitats', 'pond-habitat.png'],
  ['coloring-pages', 'Coloring Pages', 'guinea-pig-farm-coloring-page.png'],
];

export default function GamesPage() {
  return (
    <GardenPage title="All Activities" directory>
      <div className="game-library">
        {games.map(([slug, name, color]) => (
          <Link key={slug} href={`/${slug}`} className="game-cover">
            <Image src={`/game-art/${slug}.webp`} alt="" width={506} height={334} unoptimized />
            <span>{name}<Play aria-hidden="true" fill="white" style={{ backgroundColor: color }} /></span>
          </Link>
        ))}
        <Link href="/explore" className="game-cover garden-trail">
          <Image src="/garden-discoveries/garden.webp" alt="" fill sizes="(max-width: 860px) 96vw, 1160px" />
          <span><Search aria-hidden="true" /> Explore Garden</span>
        </Link>
        {guides.map(([slug, name, image]) => {
          const Icon = slug === 'coloring-pages' ? Printer : BookOpen;
          return (
            <Link key={slug} href={`/${slug}`} className="game-cover guide-cover">
              <Image src={`/${image}`} alt="" width={506} height={334} sizes="(max-width: 860px) 46vw, 280px" />
              <span>{name}<Icon aria-hidden="true" /></span>
            </Link>
          );
        })}
      </div>
    </GardenPage>
  );
}
