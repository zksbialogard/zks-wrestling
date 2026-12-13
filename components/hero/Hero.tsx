"use client";

import HeroBackground from "./HeroBackground";
import HeroContent, { type HomeNextEvent } from "./HeroContent";
import HeroShield from "./HeroShield";

export default function Hero({ nextEvent = null }: { nextEvent?: HomeNextEvent | null }) {
  return (
    <section className="relative overflow-hidden bg-zks-black">
      <HeroBackground />

      <div
        className="relative z-20 mx-auto w-full max-w-7xl pb-16 pt-28 sm:pb-20 lg:pt-32"
        style={{ paddingInline: "1.5rem" }}
      >
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-12 xl:gap-16">
          <HeroContent nextEvent={nextEvent} />
          <HeroShield />
        </div>
      </div>
    </section>
  );
}
