import FieldGuide from '@/components/FieldGuide';

export const metadata = { title: 'Guinea Pig Garden | Kid Garden' };

const entries = [
  {
    title: 'Parsley',
    imageSrc: '/guinea-pig-eating-parsley.webp',
    imageAlt: 'Guinea pig eating parsley',
    description: 'A guinea pig nibbles the leafy end and crunches through the stem. Parsley contains vitamin C.',
    question: 'What other colorful snack has vitamin C?',
    answer: 'A bell pepper! Look for it in the pictures below.'
  },
  {
    title: 'Dandelion',
    imageSrc: '/guinea-pig-eating-dandelion.webp',
    imageAlt: 'Guinea pig eating dandelion',
    description: 'Dandelions have bright yellow flowers and jagged leaves. A guinea pig can nibble the leaves.',
    question: 'What shape are the edges of the leaves?',
    answer: 'They have little points like teeth.'
  },
  {
    title: 'Mint',
    imageSrc: '/guinea-pig-eating-mint.webp',
    imageAlt: 'Guinea pig eating mint',
    description: 'Mint leaves have tiny ridges. Rub a leaf gently between your fingers and you can smell its fresh scent.',
    question: 'How could you recognize mint with your eyes closed?',
    answer: 'By its smell.'
  },
  {
    title: 'Lettuce',
    imageSrc: '/guinea-pig-eating-lettuce.webp',
    imageAlt: 'Guinea pig eating lettuce',
    description: 'Lettuce leaves have a crisp rib down the middle. They hold lots of water in every crunchy bite.',
    question: 'Which part of the leaf is the thickest?',
    answer: 'The rib running down the middle.'
  },
  {
    title: 'Bell pepper',
    imageSrc: '/guinea-pig-eating-bell-pepper.webp',
    imageAlt: 'Guinea pig eating bell pepper',
    description: 'Bell peppers can be red, orange, yellow or green. These crunchy vegetables are full of vitamin C.',
    question: 'What’s hiding inside a pepper?',
    answer: 'A cluster of small, pale seeds.'
  }
];

export default function GuineaPigGarden() {
  return <FieldGuide title="Guinea Pig Garden" entries={entries} />;
}
