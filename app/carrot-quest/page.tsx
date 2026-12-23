import GardenPage from '@/components/GardenPage';
import CarrotQuest from './CarrotQuest';
import './quest.css';

export const metadata = {
  title: 'Carrot Quest | Kid Garden',
  description: 'Pick Wilfred up in the treehouse, then peek over his ears to find the carrot in five magnetic tile mazes.',
};

export default function CarrotQuestPage() {
  return (
    <GardenPage title="Carrot Quest">
      <CarrotQuest />
    </GardenPage>
  );
}
