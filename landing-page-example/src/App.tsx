import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import {
  animate,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { CITIES } from "./cities";
import { SolarNavigator } from "./SolarNavigator";
import { WorldCanvas } from "./WorldCanvas";

type ThemeStyle = CSSProperties & {
  "--world-bg": string;
  "--world-lift": string;
  "--world-ink": string;
  "--world-accent": string;
  "--world-glow": string;
};

function App() {
  const reducedMotion = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll();
  const progressRef = useRef(0);
  const scrollAnimationRef = useRef<{ stop: () => void } | null>(null);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);

  const updateJourneyProgress = useCallback((latest: number) => {
    const nextProgress = Math.max(0, Math.min(1, latest));
    progressRef.current = nextProgress;
    setProgress(nextProgress);
    const nextIndex = Math.min(CITIES.length - 1, Math.floor(nextProgress * CITIES.length));
    setActiveIndex((current) => (current === nextIndex ? current : nextIndex));
  }, []);

  useMotionValueEvent(scrollYProgress, "change", updateJourneyProgress);

  const goToCity = useCallback((index: number) => {
    const maximumScroll = document.documentElement.scrollHeight - window.innerHeight;
    const insideCity = (index * 5 + 0.18) / 25;
    const target = maximumScroll * insideCity;
    scrollAnimationRef.current?.stop();
    if (reducedMotion) {
      window.scrollTo(0, target);
      return;
    }
    scrollAnimationRef.current = animate(window.scrollY, target, {
      duration: 1.15,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (value) => {
        window.scrollTo(0, value);
        updateJourneyProgress(maximumScroll ? value / maximumScroll : 0);
      },
    });
  }, [reducedMotion, updateJourneyProgress]);

  useEffect(() => {
    const maximumScroll = document.documentElement.scrollHeight - window.innerHeight;
    updateJourneyProgress(maximumScroll ? window.scrollY / maximumScroll : 0);
    const stopProgrammaticScroll = () => scrollAnimationRef.current?.stop();
    window.addEventListener("wheel", stopProgrammaticScroll, { passive: true });
    window.addEventListener("touchstart", stopProgrammaticScroll, { passive: true });
    return () => {
      scrollAnimationRef.current?.stop();
      window.removeEventListener("wheel", stopProgrammaticScroll);
      window.removeEventListener("touchstart", stopProgrammaticScroll);
    };
  }, [updateJourneyProgress]);

  const city = CITIES[activeIndex];
  const stageStyle: ThemeStyle = {
    "--world-bg": city.theme.background,
    "--world-lift": city.theme.backgroundLift,
    "--world-ink": city.theme.ink,
    "--world-accent": city.theme.accent,
    "--world-glow": city.theme.glow,
  };

  return (
    <main className="journey" style={stageStyle}>
      <div className="stage">
        <div className="atmosphere" aria-hidden="true" />
        <WorldCanvas
          progressRef={progressRef}
          reducedMotion={reducedMotion}
          onCitySelect={goToCity}
        />

        <header className="masthead">
          <h1>One Turning World</h1>
          <span aria-hidden="true">24 hours · 5 cities · 1 orbit</span>
        </header>

        <section className="city-copy" aria-live="polite" aria-atomic="true">
          <motion.div
            key={city.name}
            initial={reducedMotion ? false : { opacity: 0, y: 15, filter: "blur(5px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: reducedMotion ? 0.01 : 0.42, ease: [0.22, 1, 0.36, 1] }}
          >
            <h2>{city.name}</h2>
            <p>{city.copy}</p>
          </motion.div>
        </section>

        <SolarNavigator progress={progress} activeIndex={activeIndex} onSelect={goToCity} />
        <div className="journey-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${progress})` }} />
        </div>
      </div>

      <div className="scroll-space" aria-hidden="true">
        {Array.from({ length: 25 }, (_, index) => <div key={index} />)}
      </div>
    </main>
  );
}

export default App;
