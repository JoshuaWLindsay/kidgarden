import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Explore Garden | Kid Garden',
  description:
    'Meet six garden friends and discover how bees pollinate flowers.',
};

// The garden is a self-contained static page in public/garden-discoveries/.
// The iframe keeps its plain CSS and JS isolated from the rest of the app.
export default function ExploreGardenPage() {
  return (
    <iframe
      src="/garden-discoveries/index.html"
      title="Explore Garden"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        border: 0,
        background: '#133e2c',
        zIndex: 50,
      }}
    />
  );
}
