'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Droplet, FastForward, Sun, Volume2, VolumeX, X } from 'lucide-react';
import Ornament from '@/components/Ornament';
import Link from 'next/link';
import Image from 'next/image';
import {
  comparison, crops, newGarden, restoreGarden, ripe, updateGarden,
  type Crop, type Experiment, type Garden, type Tool,
} from '@/lib/vegetable-garden';
import GardenBed, { Picture } from './GardenBed';

const storageKey = 'kidgarden-wilfred-v1';

const experiments = {
  light: {
    name: 'Sunlight', labels: ['Sunshine', 'Shade'],
    question: 'Both carrots get the same water. Which will grow faster, the one in sunshine or the one in shade?',
    result: 'The sunny carrot grew faster. Leaves use light to make food for the plant.',
  },
  water: {
    name: 'Water', labels: ['Dry soil', 'Damp soil'],
    question: 'Both carrots get sunshine. Which will grow faster, the one in dry soil or the one in damp soil?',
    result: 'The carrot in damp soil grew. Roots take in water from the soil.',
  },
} as const;

type Trial = { test: Experiment; guess: number | null; weeks: number };

function guide(garden: Garden) {
  if (garden.basket) return 'Wilfred is hungry! Bring the snack to his nose or tap it to feed him.';
  const { plots } = garden;
  if (plots.includes('hole')) return 'Choose a carrot or lettuce seed for the hole.';
  if (plots.some(p => typeof p !== 'string' && ripe(p))) return 'Ready to pick! Tap a grown vegetable to pull it out.';
  if (plots.some(p => typeof p !== 'string' && !p.water)) {
    return 'The soil is dry. Tap Water to give your seeds and roots a drink.';
  }
  if (plots.some(p => typeof p !== 'string' && !p.growth)) {
    return 'What comes out first, a root or a leaf? Tap Grow and watch closely.';
  }
  if (plots.some(p => typeof p !== 'string' && p.shade)) {
    return 'Shade slows leaf growth. Tap the cloud to bring back the sunshine.';
  }
  if (plots.some(p => typeof p !== 'string' && p.growth === 4)) {
    return 'The root came first! Now the leaves can use sunlight to make food.';
  }
  if (plots.some(p => typeof p !== 'string')) return 'Tap Grow to watch the plants change. Tap a sun to try some shade.';
  return 'Let’s grow a snack for Wilfred! Tap a shovel to dig a hole.';
}

function TrialChoices({ choose, disabled }: { choose: (test: Experiment) => void; disabled?: boolean }) {
  return (
    <div className="veg-options" role="group" aria-label="Try an experiment">
      {(['light', 'water'] as const).map(test => (
        <button key={test} className="garden-button soft" disabled={disabled} onClick={() => choose(test)}>
          {test === 'light' ? <Sun size={20} /> : <Droplet size={20} />}
          Test {experiments[test].name.toLowerCase()}
        </button>
      ))}
    </div>
  );
}

export default function VegetableGarden() {
  const [garden, setGarden] = useState(newGarden);
  const [loaded, setLoaded] = useState(false);
  const [canSave, setCanSave] = useState(true);
  const [remaining, setRemaining] = useState(0);
  const [snack, setSnack] = useState<Crop | null>(null);
  const [answer, setAnswer] = useState<'root' | 'leaves' | null>(null);
  const [trial, setTrial] = useState<Trial | null>(null);
  const [canRead, setCanRead] = useState(false);
  const [read, setRead] = useState(false);
  const firstAction = useRef<HTMLButtonElement>(null);
  const pet = useRef<HTMLDivElement>(null);
  const dragged = useRef(false);
  const [bite, setBite] = useState<{ x: number; y: number } | null>(null);
  const growing = remaining > 0;
  const testing = !!trial && trial.guess !== null && trial.weeks < 4;
  const experiment = trial && experiments[trial.test];
  const food = garden.basket ?? snack;
  const total = garden.fed.carrot + garden.fed.lettuce;
  const hasWater = garden.plots.some(p => typeof p !== 'string' && p.water && !ripe(p));

  useEffect(() => {
    try {
      setGarden(restoreGarden(localStorage.getItem(storageKey)));
    } catch { setCanSave(false); }
    setCanRead('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || !canSave) return;
    try { localStorage.setItem(storageKey, JSON.stringify(garden)); }
    catch { setCanSave(false); }
  }, [garden, loaded, canSave]);

  useEffect(() => {
    if (!remaining) return;
    const timer = setTimeout(() => {
      setGarden(previous => updateGarden(previous, { tool: 'week' }));
      setRemaining(remaining - 1);
    }, 850);
    return () => clearTimeout(timer);
  }, [remaining]);

  useEffect(() => {
    if (!testing || !trial) return;
    const timer = setTimeout(() => setTrial({ ...trial, weeks: trial.weeks + 1 }), 950);
    return () => clearTimeout(timer);
  }, [trial, testing]);

  const predicting = trial?.guess === null;
  useEffect(() => {
    if (food || predicting) firstAction.current?.focus({ preventScroll: true });
  }, [food, snack, predicting]);

  const correct = snack && answer === crops[snack].part;
  let message = guide(garden);
  if (growing) message = 'Watch the roots below and the leaves above!';
  if (snack) {
    message = correct
      ? snack === 'carrot' ? 'Yes! The orange carrot is a root. It stores food underground.'
        : 'Yes! Lettuce leaves catch sunlight above the soil.'
      : answer ? 'Try again. Think about where that bite grew.'
        : `Wilfred ate the ${snack}! Did he eat a root or leaves?`;
  }
  if (trial && experiment) {
    const right = trial.guess === (trial.test === 'water' ? 1 : 0);
    message = trial.guess === null ? experiment.question
      : testing ? 'Watch both plants for four garden weeks.'
        : (right ? 'You predicted it! ' : 'Look at the difference! ') + experiment.result;
  }

  // The device reads the same changing instructions that appear on screen.
  useEffect(() => {
    if (!read || !canRead) return;
    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = 'en-US';
    speech.rate = .9;
    window.speechSynthesis.speak(speech);
    return () => window.speechSynthesis.cancel();
  }, [read, canRead, message]);

  function tend(index: number, tool: Tool) {
    if (!loaded || trial || food || growing) return;
    setGarden(previous => updateGarden(previous, { tool, index }));
  }

  function feed() {
    if (!garden.basket) return;
    setSnack(garden.basket);
    setGarden(previous => updateGarden(previous, { tool: 'feed' }));
  }

  function tryExperiment(test: Experiment) {
    setTrial({ test, guess: null, weeks: 0 });
  }

  // In the water experiment the drier seedling is on the left.
  const samples = trial && comparison(trial.test, trial.weeks);
  if (samples && trial?.test === 'water') samples.reverse();

  return (
    <section className={food ? 'veg-game veg-visit' : 'veg-game garden-panel'} aria-label="Wilfred’s vegetable garden">
      <header className="veg-story">
        <Picture name="front" alt="Wilfred the guinea pig" />
        <Ornament color="blue" />
        <p role="status">{message}</p>
        {canRead && (
          <button className="garden-button soft veg-listen" onClick={() => setRead(!read)}
            aria-label="Read instructions aloud" title="Read instructions aloud" aria-pressed={read}>
            {read ? <Volume2 /> : <VolumeX />}
          </button>
        )}
      </header>

      {food ? (
        <div className="veg-meal">
          <div className="veg-picnic">
            <div className="veg-cage treehouse-prop">
              <Image src="/carrot-quest/cage.webp" width={915} height={582} alt="Wilfred’s open cage" unoptimized draggable={false} />
              <div ref={pet} className="veg-pet">
                <Picture name={snack ? (food === 'carrot' ? 'munch' : 'snack') : 'front'}
                  alt={snack ? `Wilfred enjoying his ${food}` : 'Wilfred waiting for a snack'} />
              </div>
            </div>
            {!snack ? (
              <button ref={firstAction} className="veg-feed garden-button gold"
                onPointerDown={event => {
                  if (!event.isPrimary || event.button !== 0) return;
                  event.currentTarget.setPointerCapture(event.pointerId);
                  dragged.current = false;
                  setBite({ x: event.clientX, y: event.clientY });
                }}
                onPointerMove={event => {
                  if (!bite || !event.isPrimary) return;
                  const button = event.currentTarget.getBoundingClientRect();
                  if (event.clientX < button.left || event.clientX > button.right
                    || event.clientY < button.top || event.clientY > button.bottom) dragged.current = true;
                  setBite({ x: event.clientX, y: event.clientY });
                }}
                onPointerCancel={() => setBite(null)}
                onPointerUp={event => {
                  if (!event.isPrimary || !bite) return;
                  setBite(null);
                  const target = pet.current!.getBoundingClientRect();
                  if (event.clientX >= target.left && event.clientX <= target.right
                    && event.clientY >= target.top && event.clientY <= target.bottom) feed();
                }}
                // A tap feeds on click, so the same tap cannot also press an answer.
                onClick={event => { if (!event.detail || !dragged.current) feed(); }}>
                <Picture name={food} /> Feed Wilfred
                {bite && <span className="veg-bite" style={{ left: bite.x, top: bite.y }}><Picture name={food} /></span>}
              </button>
            ) : correct ? (
              <button className="garden-button gold" onClick={event => {
                // Skip the second click of a double tap on the answer that was here.
                if (event.detail > 1) return;
                setSnack(null);
                setAnswer(null);
              }}>
                Back to the garden <ArrowRight />
              </button>
            ) : (
              <div className="veg-options">
                <button ref={firstAction} className="garden-button" onClick={() => setAnswer('root')}>
                  <Picture name="root" /> Root
                </button>
                <button className="garden-button" onClick={() => setAnswer('leaves')}>
                  <Picture name="head" /> Leaves
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <GardenBed plots={samples ?? garden.plots} week={trial?.weeks ?? garden.week}
          running={growing || testing || !loaded} labels={experiment?.labels} onTend={tend} />
      )}

      <footer className="veg-footer">
        {trial && experiment ? (
          <>
            <button className="garden-button soft" onClick={() => setTrial(null)}><X size={20} /> My garden</button>
            {trial.guess === null ? (
              <div className="veg-options">
                {experiment.labels.map((label, guess) => (
                  <button key={label} ref={guess === 0 ? firstAction : null}
                    className="garden-button gold" onClick={() => setTrial({ ...trial, guess })}>{label}</button>
                ))}
              </div>
            ) : testing ? <span>Week {trial.weeks} of 4</span> : <TrialChoices choose={tryExperiment} />}
          </>
        ) : (
          <>
            <span className="veg-tally">
              <Picture name="basket" /> {total} {total === 1 ? 'snack' : 'snacks'}
            </span>
            {food ? (
              snack && (correct ? <Link className="garden-button soft" href="/carrot-quest">Play Carrot Quest <ArrowRight /></Link> :
                <button className="garden-button soft" onClick={() => {
                  setSnack(null);
                  setAnswer(null);
                }}>Return to garden</button>)
            ) : (
              <>
                <TrialChoices choose={tryExperiment} disabled={growing || !loaded} />
                <button className="garden-button gold veg-grow" disabled={!hasWater || growing}
                  onClick={() => setRemaining(2)}>
                  <FastForward size={22} fill="currentColor" /> {growing ? 'Growing…' : 'Grow 2 weeks'}
                </button>
              </>
            )}
          </>
        )}
      </footer>
      {!canSave && <p className="veg-warning">Your garden lasts until this tab closes. Saving is off on this device.</p>}
    </section>
  );
}
