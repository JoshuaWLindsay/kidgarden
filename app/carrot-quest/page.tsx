import GardenPage from '@/components/GardenPage';
import CarrotQuest from './CarrotQuest';
import './quest.css';

export const metadata = {
  title: 'Carrot Quest | Kid Garden',
  description: 'Guide Wilfred the guinea pig through five magnetic tile mazes in the treehouse to find a carrot.',
};

export default function CarrotQuestPage() {
  return (
    <GardenPage title="Carrot Quest">
      <CarrotQuest />
    </GardenPage>
  );
}
