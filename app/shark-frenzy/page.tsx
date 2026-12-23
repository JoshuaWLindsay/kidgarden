import SharkFrenzyGame from "@/components/SharkFrenzyGame";
import GardenPage from "@/components/GardenPage";

export const metadata = {
  title: "Shark Frenzy – Eat All the Fish!",
  description: "Control a hungry shark and catch the fish before they escape to the rainbow house.",
};

export default function SharkFrenzyPage() {
  return (
    <GardenPage title="Shark Frenzy">
      <SharkFrenzyGame />
    </GardenPage>
  );
}
