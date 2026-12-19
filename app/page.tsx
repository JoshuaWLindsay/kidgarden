// The home page is the garden map: a self-contained static page in public/garden-hub/
// whose links open the games and activities at the top level.
// The title and description come from app/layout.tsx.
export default function Home() {
  return (
    <iframe
      title="Kid Garden interactive map"
      src="/garden-hub/index.html"
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        border: 0,
        background: '#698f54',
        zIndex: 50,
      }}
    />
  );
}
