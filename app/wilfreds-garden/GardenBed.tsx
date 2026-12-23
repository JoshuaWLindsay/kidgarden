import Image from 'next/image';
import { Cloud, Droplet, Sun } from 'lucide-react';
import { crops, ripe, type Plot, type Plant, type Tool } from '@/lib/vegetable-garden';

const art = {
  can: 'can', carrot: 'carrot', lettuce: 'lettuce', basket: 'basket', trowel: 'trowel',
  tops: 'tops', head: 'head', seed: 'seed', seedling: 'seedling', root: 'root',
  munch: 'munch', snack: 'snack', front: 'front',
};
export function Picture({ name, alt = '' }: { name: keyof typeof art; alt?: string }) {
  const shared = ['front', 'carrot', 'lettuce', 'munch'].includes(name);
  return <Image src={`/${shared ? 'carrot-quest' : 'wilfreds-garden'}/${name}.webp`}
    alt={alt} className={`veg-${name}`} width={256} height={256} unoptimized draggable={false} />;
}

function Roots({ plant }: { plant: Plant }) {
  const size = plant.growth / crops[plant.kind].ripe;
  return (
    <svg className="veg-roots" viewBox="0 0 100 100" preserveAspectRatio="xMidYMin meet" aria-hidden="true"
      style={{ height: `${10 + 25 * size}%` }}>
      <g fill="none" stroke="#ffe6ae" strokeLinecap="round">
        <path d="M50 0Q47 32 52 48T48 98" strokeWidth="2.3" />
        {plant.growth >= 4 && <>
          <path d="M50 8Q29 19 26 45T10 76M50 12Q66 22 70 46T89 75M50 38Q34 58 34 82M52 49Q60 62 62 89" strokeWidth="1.5" />
          <path d="M30 28Q12 34 10 49M24 55L23 82M67 35Q81 39 84 54M40 61L27 90M58 67Q71 78 69 94M77 60L77 86" />
        </>}
      </g>
    </svg>
  );
}

function Vegetable({ plant }: { plant: Plant }) {
  const size = plant.growth / crops[plant.kind].ripe;
  return (
    <>
      {plant.growth < 4 && <Picture name="seed" />}
      {plant.growth > 0 && <Roots plant={plant} />}
      {plant.growth >= 4 && plant.growth < 8 && <Picture name="seedling" />}
      {plant.growth >= 8 && (
        <span className="veg-greens" style={{ height: `${(plant.kind === 'carrot' ? 37 : 32) * size}%` }}>
          <Picture name={plant.kind === 'carrot' ? 'tops' : 'head'} />
        </span>
      )}
      {plant.kind === 'carrot' && plant.growth >= 6 && (
        <span className="veg-taproot" style={{ height: `${32 * size}%` }}><Picture name="root" /></span>
      )}
    </>
  );
}

function describe(plot: Plot) {
  if (plot === 'soil') return 'Empty soil';
  if (plot === 'hole') return 'Hole ready for a seed';
  const stage = ripe(plot) ? 'ready to pick' : plot.growth === 0 ? 'seed'
    : plot.growth < 4 ? 'first root' : plot.growth < 8 ? 'sprout' : 'growing';
  return `${crops[plot.kind].name}, ${stage}, ${plot.shade ? 'in shade' : 'in sunlight'}, ${plot.water ? 'damp' : 'dry'} soil`;
}

type BedProps = {
  plots: Plot[];
  week: number;
  running: boolean;
  labels?: readonly string[];
  onTend: (index: number, tool: Tool) => void;
};

export default function GardenBed({ plots, week, running, labels, onTend }: BedProps) {
  return (
    <div className={`veg-bed${running ? ' veg-running' : ''}`}>
      <div className="veg-week" aria-live="off">Week {week}</div>
      {plots.map((plot, index) => {
        const plant = typeof plot !== 'string' ? plot : null;
        const ready = plant && ripe(plant);
        const wet = plant && plant.water > 0;
        const tool = ready ? 'pick' : plant ? 'water' : 'dig';
        const label = ready ? 'Pick' : wet ? 'Damp' : plant ? 'Water' : 'Dig';
        const name = `Plot ${index + 1}. ${describe(plot)}`;
        return (
          <div key={index} role="group" aria-label={name}
            className={`veg-plot${plant?.shade ? ' veg-shaded' : ''}${wet ? ' veg-damp' : ''}`}>
            {plant && !ready && !labels && (
              <button className="veg-sky" disabled={running} aria-pressed={plant.shade}
                title={plant.shade ? 'Bring back the sun' : 'Try some shade'}
                aria-label={`Shade plot ${index + 1}`} onClick={() => onTend(index, 'light')}>
                {plant.shade ? <Cloud fill="#cad8e8" /> : <Sun fill="#ffcb31" color="#b96212" />}
              </button>
            )}
            {labels && <span className="veg-sky">
              {plant?.shade ? <Cloud fill="#cad8e8" /> : <Sun fill="#ffcb31" color="#b96212" />}
            </span>}
            {plot === 'hole' && <span className="veg-hole" />}
            {plant && <Vegetable plant={plant} />}
            {wet && !labels && plant.water === 4 && <span className="veg-pour" aria-hidden="true">
              <Picture name="can" /> <i /><i /><i />
            </span>}
            {labels ? (
              <span className="veg-label">{labels[index]}</span>
            ) : plot === 'hole' ? (
              <div className="veg-seeds">
                {(['carrot', 'lettuce'] as const).map(kind => (
                  <button key={kind} onClick={() => onTend(index, kind)} disabled={running}
                    aria-label={`Plant ${kind} seeds in plot ${index + 1}`}>
                    <Picture name={kind} />{crops[kind].name}
                  </button>
                ))}
              </div>
            ) : (
              <button className={`veg-target${ready ? ' veg-ready' : ''}`}
                disabled={running || (!!wet && !ready)} aria-label={`${label}. ${name}`}
                onClick={() => onTend(index, tool)}>
                {plot === 'soil' && <span className="veg-marker"><Picture name="trowel" /></span>}
                <span className="veg-label">
                  {ready ? <Picture name="basket" /> : wet ? <Droplet fill="#67cdf5" />
                    : plant ? <Picture name="can" /> : null}
                  {label}
                </span>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
