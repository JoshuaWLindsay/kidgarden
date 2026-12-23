import GardenPage from '@/components/GardenPage';
import VegetableGarden from './VegetableGarden';
import './vegetables.css';

export const metadata = {
  title: 'Wilfred’s Vegetable Garden | Kid Garden',
  description: 'Plant carrots and lettuce, watch roots grow underground, and feed Wilfred the guinea pig.',
};

export default function WilfredsGarden() {
  return (
    <GardenPage title="Wilfred’s Garden">
      <VegetableGarden />
    </GardenPage>
  );
}
