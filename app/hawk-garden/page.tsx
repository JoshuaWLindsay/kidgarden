import HawkGardenGame from "@/components/HawkGardenGame";
import GardenPage from "@/components/GardenPage";

export const metadata = {
  title: "Hawk Garden – Protect the Carrots!",
  description: "Fly your hawk to scare and catch rabbits before they eat the carrot patch.",
};

export default function HawkGardenPage() {
  return (
    <GardenPage title="Hawk Garden">
      <HawkGardenGame />
    </GardenPage>
  );
}
