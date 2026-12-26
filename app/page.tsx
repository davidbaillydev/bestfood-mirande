import BurgerHero from "@/components/BurgerHero";
import Finale from "@/components/Finale";
import Header from "@/components/Header";
import Infos from "@/components/Infos";
import Motion from "@/components/Motion";
import Orbit from "@/components/Orbit";

export default function Page() {
  return (
    <>
      <Motion />
      <Header />
      <main>
        <BurgerHero />
        <Orbit />
        <Infos />
      </main>
      <Finale />
    </>
  );
}
