import FieldGuide from '@/components/FieldGuide';

export const metadata = { title: 'Garden Habitats | Kid Garden' };

const entries = [
  {
    title: 'Garden pond',
    imageSrc: '/pond-habitat.png',
    imageAlt: 'Garden Pond with Wildlife',
    description: 'Frogs, newts and water beetles live in and around the pond. Birds stop by for a drink.',
    question: 'Where does a dragonfly grow up?',
    answer: 'Underwater! Its young live in the pond.'
  },
  {
    title: 'Woodpile',
    imageSrc: '/wood-pile-habitat.png',
    imageAlt: 'Garden Woodpile Habitat',
    description: 'The gaps between logs make cool, damp hiding places for beetles, spiders and other small animals.',
    question: 'Why hide under a log?',
    answer: 'It offers shade and shelter from hungry birds.'
  },
  {
    title: 'Compost heap',
    imageSrc: '/compost-heap-habitat.png',
    imageAlt: 'Compost Heap Habitat',
    description: 'Worms, beetles and snails help break down old leaves and vegetable scraps. The finished compost feeds the garden soil.',
    question: 'What happens to the old leaves?',
    answer: 'Little by little, they become part of the compost.'
  },
  {
    title: 'Wildflower meadow',
    imageSrc: '/flower-bed-habitat.png',
    imageAlt: 'Wildflower Meadow Habitat',
    description: 'Bees and butterflies visit flowers for nectar. Ladybugs and spiders hunt among the stems.',
    question: 'What sticks to a bee as it visits flowers?',
    answer: 'Tiny grains of pollen.'
  },
  {
    title: 'Shrubs and bushes',
    imageSrc: '/shrub-habitat.png',
    imageAlt: 'Garden Shrubs Habitat',
    description: 'A thicket of branches gives a bird a place to tuck away its nest. Small animals shelter under the leaves.',
    question: 'What hides a nest from view?',
    answer: 'All those leaves and branches!'
  },
  {
    title: 'Trees',
    imageSrc: '/tree-habitat.png',
    imageAlt: 'Garden Trees Habitat',
    description: 'Birds, squirrels, insects and bats share a tree. Some live high up in the branches. Others hide in holes in the trunk.',
    question: 'Where might a bat rest during the day?',
    answer: 'Inside a hollow tree.'
  },
  {
    title: 'Rock garden',
    imageSrc: '/rock-garden-habitat.png',
    imageAlt: 'Rock Garden Habitat',
    description: 'Lizards warm up on sunny stones. Cool cracks below them give insects and spiders a hiding place.',
    question: 'Where could a hot lizard cool down?',
    answer: 'In a shady gap between the rocks.'
  },
  {
    title: 'Tall grass',
    imageSrc: '/tall-grass-habitat.png',
    imageAlt: 'Tall Grass Habitat',
    description: 'Grasshoppers, moths and butterflies hide between tall stems. Small mammals make paths underneath.',
    question: 'Why might a green grasshopper be hard to see?',
    answer: 'It blends in with the grass.'
  },
  {
    title: 'Bird boxes',
    imageSrc: '/bird-box-habitat.png',
    imageAlt: 'Bird Boxes Habitat',
    description: 'A bird box gives some birds a sheltered place to build a nest. A nearby feeder can provide food.',
    question: 'What might a bird bring to its box?',
    answer: 'Soft grass, moss or feathers for its nest.'
  },
  {
    title: 'Bug hotel',
    imageSrc: '/bug-hotel-habitat.png',
    imageAlt: 'Insect Hotel Habitat',
    description: 'Little holes and hollow stems provide shelter for solitary bees, ladybugs and other garden helpers.',
    question: 'What could a bee do in a hollow stem?',
    answer: 'Some bees build tiny nests inside.'
  }
];

export default function GardenHabitats() {
  return <FieldGuide title="Garden Habitats" entries={entries} />;
}
