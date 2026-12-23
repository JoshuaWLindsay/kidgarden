import FieldGuide from '@/components/FieldGuide';

export const metadata = { title: 'Garden Guardians | Kid Garden' };

const entries = [
  {
    title: 'Lizards',
    imageSrc: '/lizard-guardian.webp',
    imageAlt: 'Lizard guardian hunting insects',
    description: 'Lizards slip into small spaces between leaves and rocks. With sharp eyes and a quick snap, they catch bugs hiding there.',
    question: 'What helps a lizard spot a tiny bug?',
    answer: 'Its sharp eyesight!'
  },
  {
    title: 'Frogs and toads',
    imageSrc: '/frog-guardian.webp',
    imageAlt: 'Frog guardian catching insects',
    description: 'When the garden gets dark, many frogs and toads start hunting. Damp hiding places keep their skin moist during the day.',
    question: 'When might you hear a frog calling?',
    answer: 'Listen near a pond at dusk.'
  },
  {
    title: 'Birds',
    imageSrc: '/bird-guardian.webp',
    imageAlt: 'Bird guardian eating pests',
    description: 'Birds search branches and leaves for insects to eat. Native shrubs give them places to rest and build nests.',
    question: 'What could a bird find under a leaf?',
    answer: 'A juicy caterpillar!'
  },
  {
    title: 'Praying mantises',
    imageSrc: '/mantis-guardian.webp',
    imageAlt: 'Praying mantis hunting',
    description: 'A mantis can wait without moving until a flying insect comes close. Then it grabs its meal with its front legs.',
    question: 'Why stay so still?',
    answer: 'So the insect won’t spot the mantis coming.'
  },
  {
    title: 'Spiders',
    imageSrc: '/spider-guardian.webp',
    imageAlt: 'Spider with its web',
    description: 'Some spiders weave sticky webs that catch flying insects. Others hunt on foot among the plants.',
    question: 'Do all spiders use webs to catch food?',
    answer: 'No. A jumping spider can leap onto its prey!'
  },
  {
    title: 'Ladybugs',
    imageSrc: '/ladybug-guardian.webp',
    imageAlt: 'Ladybug eating aphids',
    description: 'Ladybugs and their young eat tiny insects called aphids. Aphids drink sap from plants, so hungry ladybugs can help a garden grow.',
    question: 'Who else eats aphids?',
    answer: 'Baby ladybugs, called larvae, eat them too.'
  }
];

export default function GardenGuardians() {
  return <FieldGuide title="Garden Guardians" entries={entries} />;
}
