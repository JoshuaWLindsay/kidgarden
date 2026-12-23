// One growth point is a week in shade. These are game speeds, not planting dates.
export const crops = {
  carrot: { name: 'Carrot', ripe: 20, part: 'root' },
  lettuce: { name: 'Lettuce', ripe: 12, part: 'leaves' },
} as const;
export type Crop = keyof typeof crops;
export type Plant = {
  kind: Crop;
  growth: number;
  water: number;
  shade: boolean;
};
export type Plot = 'soil' | 'hole' | Plant;
export type Garden = {
  week: number;
  plots: Plot[];
  basket: Crop | null;
  fed: Record<Crop, number>;
};

export function newGarden(): Garden {
  return { week: 0, plots: ['soil', 'soil', 'soil'], basket: null, fed: { carrot: 0, lettuce: 0 } };
}

export function ripe(plant: Plant) {
  return plant.growth >= crops[plant.kind].ripe;
}

export function grow(plant: Plant): Plant {
  if (ripe(plant) || !plant.water) return plant;
  // Seeds use stored energy to sprout. Light affects growth once leaves emerge.
  const gain = plant.shade && plant.growth >= 4 ? 1 : 2;
  return { ...plant, water: plant.water - 1, growth: Math.min(crops[plant.kind].ripe, plant.growth + gain) };
}

export type Tool = 'dig' | Crop | 'water' | 'light' | 'pick';
export type Action = { tool: Tool; index: number } | { tool: 'week' | 'feed' };

function tend(plot: Plot, tool: Tool): Plot {
  if (plot === 'soil') return tool === 'dig' ? 'hole' : plot;
  if (plot === 'hole') {
    if (tool !== 'carrot' && tool !== 'lettuce') return plot;
    return { kind: tool, growth: 0, water: 0, shade: false };
  }
  if (ripe(plot)) return tool === 'pick' ? 'soil' : plot;
  if (tool === 'light') return { ...plot, shade: !plot.shade };
  if (tool === 'water' && plot.water === 0) return { ...plot, water: 4 };
  return plot;
}

export function updateGarden(garden: Garden, action: Action): Garden {
  if (garden.basket) {
    if (action.tool !== 'feed') return garden;
    const crop = garden.basket;
    return { ...garden, basket: null, fed: { ...garden.fed, [crop]: garden.fed[crop] + 1 } };
  }
  if (action.tool === 'week') {
    return {
      ...garden,
      week: garden.week + 1,
      plots: garden.plots.map(plot => typeof plot === 'string' ? plot : grow(plot)),
    };
  }
  if (!('index' in action)) return garden;
  const plot = garden.plots[action.index];
  if (plot === undefined) return garden;
  const changed = tend(plot, action.tool);
  if (plot === changed) return garden;
  const plots = [...garden.plots];
  plots[action.index] = changed;
  const basket = changed === 'soil' && typeof plot !== 'string' ? plot.kind : null;
  return { ...garden, plots, basket };
}

export type Experiment = 'light' | 'water';

export function comparison(test: Experiment, weeks: number) {
  // Both start as identical seedlings. Change only the condition being tested.
  const start: Plant = { kind: 'carrot', growth: 4, shade: false, water: 4 };
  let plants = [start, { ...start, water: test === 'water' ? 0 : 4, shade: test === 'light' }];
  for (let week = 0; week < weeks; week++) plants = plants.map(grow);
  return plants;
}

function count(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

function validPlot(plot: Plot) {
  return plot === 'soil' || plot === 'hole' || (
    plot && (plot.kind === 'carrot' || plot.kind === 'lettuce') &&
    count(plot.growth) && plot.growth <= crops[plot.kind].ripe &&
    count(plot.water) && plot.water <= 4 && typeof plot.shade === 'boolean'
  );
}

export function restoreGarden(value: string | null): Garden {
  try {
    const state = JSON.parse(value ?? 'null');
    if (state && count(state.week) && count(state.fed?.carrot) && count(state.fed?.lettuce)
      && [null, 'carrot', 'lettuce'].includes(state.basket)
      && Array.isArray(state.plots) && state.plots.length === 3 && state.plots.every(validPlot)) {
      return state;
    }
  } catch { /* Ignore an incomplete local save. */ }
  return newGarden();
}
