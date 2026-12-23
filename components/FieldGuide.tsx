'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import GardenPage from './GardenPage';

type Entry = {
  title: string;
  imageSrc: string;
  imageAlt: string;
  description: string;
  question: string;
  answer: string;
};

const guides = [
  ['Garden Guardians', '/garden-guardians', '/garden-guardians.webp'],
  ['Garden Habitats', '/garden-habitats', '/pond-habitat.png'],
  ['Guinea Pig Garden', '/guinea-pig-garden', '/guinea-pig-garden.png'],
];

export default function FieldGuide({ title, entries }: { title: string; entries: Entry[] }) {
  const [index, setIndex] = useState(0);
  const entry = entries[index];

  function turnPage(delta: number) {
    setIndex(current => (current + delta + entries.length) % entries.length);
  }

  return (
    <GardenPage title={title}>
      <div className="garden-panel field-guide" onKeyDown={event => {
        if (event.key === 'ArrowRight') turnPage(1);
        if (event.key === 'ArrowLeft') turnPage(-1);
      }}>
        <div className="guide-spread">
          <div className="guide-art">
            <Image key={entry.imageSrc} src={entry.imageSrc} alt={entry.imageAlt}
              fill sizes="(max-width: 720px) 88vw, 460px" priority className="object-contain" />
          </div>
          <div className="guide-text">
            <article aria-live="polite" aria-atomic="true">
              <h2>{entry.title}</h2>
              <p>{entry.description}</p>
              <details key={entry.title}>
                <summary>{entry.question}</summary>
                {entry.answer}
              </details>
            </article>
            <div className="game-controls">
              <button className="garden-button soft" aria-label="Previous page" onClick={() => turnPage(-1)}><ChevronLeft /></button>
              <span>{index + 1} of {entries.length}</span>
              <button className="garden-button" aria-label="Next page" onClick={() => turnPage(1)}><ChevronRight /></button>
            </div>
          </div>
        </div>
        <div className="guide-thumbs" role="group" aria-label="Choose a page">
          {entries.map((item, i) => (
            <button key={item.imageSrc} onClick={() => setIndex(i)} aria-label={item.title}
              aria-pressed={i === index} title={item.title}>
              <Image src={item.imageSrc} alt="" width={72} height={72} />
            </button>
          ))}
        </div>
      </div>
      <nav aria-label="More nature guides" className="other-guides">
        {guides.filter(([name]) => name !== title).map(([name, href, image]) => (
          <Link key={href} href={href}>
            <Image src={image} alt="" width={44} height={44} />
            {name}
            <ChevronRight size={20} aria-hidden="true" />
          </Link>
        ))}
      </nav>
    </GardenPage>
  );
}
