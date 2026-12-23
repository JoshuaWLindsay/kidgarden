import Image from 'next/image';
import Link from "next/link";
import { Download, Palette } from "lucide-react";
import GardenPage from "@/components/GardenPage";

const coloringPages = [
  {
    title: 'Bear Digging in the Garden',
    imageSrc: '/bear-digging-in-garden-coloring-page.png',
    imageAlt: 'Bear digging up soil in a garden coloring page',
  },
  {
    title: 'Chicken Hoeing in the Garden',
    imageSrc: '/chicken-hoeing-in-garden-coloring-page.png',
    imageAlt: 'Chicken using a hoe in a garden coloring page',
  },
  {
    title: 'Cow Harvesting in the Garden',
    imageSrc: '/cow-harvesting-in-garden-coloring-page.png',
    imageAlt: 'Cow harvesting vegetables in a garden coloring page',
  },
  {
    title: 'Deer Planting in the Garden',
    imageSrc: '/deer-planting-in-garden-coloring-page.png',
    imageAlt: 'Deer planting seeds in a garden coloring page',
  },
  {
    title: 'Goat Watering in the Garden',
    imageSrc: '/goat-watering-in-garden-coloring-page.png',
    imageAlt: 'Goat watering plants in a garden coloring page',
  },
  {
    title: 'Guinea Pig Farm Stand',
    imageSrc: '/guinea-pig-farm-coloring-page.png',
    imageAlt: 'Guinea pig farm stand coloring page',
  },
  {
    title: 'Guinea Pigs Selling Cold Brew',
    imageSrc: '/guinea-pigs-selling-cold-brew-and-plants-coloring-page.png',
    imageAlt: 'Guinea pigs selling cold brew and plants coloring page',
  },
  {
    title: 'Horse Weeding in the Garden',
    imageSrc: '/horse-weeding-in-garden-coloring-page.png',
    imageAlt: 'Horse weeding a garden coloring page',
  },
  {
    title: 'Plant Starters for Sale',
    imageSrc: '/plant-starters-for-sale-coloring-page.png',
    imageAlt: 'Plant starters for sale coloring page',
  },
];

export const metadata = { title: 'Coloring Pages | Kid Garden' };

export default function ColoringPages() {
  return (
    <GardenPage title="Coloring Pages">
      <section className="garden-panel print-gallery">
        <header>
          <p>Open a picture to print it or save a copy.</p>
          <Link className="garden-button gold" href="/coloring-game"><Palette /> Color online</Link>
        </header>
        <div>
          {coloringPages.map(page => (
            <article key={page.imageSrc}>
              <a href={page.imageSrc} target="_blank" rel="noopener" aria-label={`Open ${page.title} for printing`}>
                <Image src={page.imageSrc} alt={page.imageAlt} width={384} height={480}
                  sizes="(max-width: 640px) 84vw, 320px" />
              </a>
              <h2>{page.title}</h2>
              <a className="garden-button" href={page.imageSrc} download>
                <Download size={20} aria-hidden="true" /> Download PNG
              </a>
            </article>
          ))}
        </div>
      </section>
    </GardenPage>
  );
}
