import { CITIES, SOLAR_POSITIONS } from "./cities";

type SolarNavigatorProps = {
  progress: number;
  activeIndex: number;
  onSelect: (index: number) => void;
};

const START = { x: 52, y: 106 };
const CONTROL = { x: 500, y: -76 };
const END = { x: 948, y: 106 };

function bezierPoint(t: number) {
  const inverse = 1 - t;
  return {
    x: inverse * inverse * START.x + 2 * inverse * t * CONTROL.x + t * t * END.x,
    y: inverse * inverse * START.y + 2 * inverse * t * CONTROL.y + t * t * END.y,
  };
}

function arcFraction(t: number) {
  const sampleCount = 80;
  let travelled = 0;
  let total = 0;
  let previous = bezierPoint(0);
  for (let index = 1; index <= sampleCount; index += 1) {
    const currentT = index / sampleCount;
    const current = bezierPoint(currentT);
    const segment = Math.hypot(current.x - previous.x, current.y - previous.y);
    total += segment;
    if (currentT <= t) travelled += segment;
    previous = current;
  }
  return total ? travelled / total : 0;
}

function solarPosition(progress: number) {
  const cityFloat = Math.max(0, Math.min(4, progress * 5 - 0.5));
  const index = Math.min(3, Math.floor(cityFloat));
  const local = cityFloat >= 4 ? 1 : cityFloat - index;
  return SOLAR_POSITIONS[index] + (SOLAR_POSITIONS[index + 1] - SOLAR_POSITIONS[index]) * local;
}

function RaySet({ x, y }: { x: number; y: number }) {
  return (
    <g className="zenith-rays" aria-hidden="true">
      {Array.from({ length: 12 }, (_, index) => {
        const angle = (index / 12) * Math.PI * 2;
        return (
          <line
            key={index}
            x1={x + Math.cos(angle) * 11}
            y1={y + Math.sin(angle) * 11}
            x2={x + Math.cos(angle) * 17}
            y2={y + Math.sin(angle) * 17}
          />
        );
      })}
    </g>
  );
}

export function SolarNavigator({ progress, activeIndex, onSelect }: SolarNavigatorProps) {
  const sunT = solarPosition(progress);
  const movingSun = bezierPoint(sunT);
  const cityPoints = SOLAR_POSITIONS.map(bezierPoint);
  const travelled = arcFraction(sunT);
  const tokyo = cityPoints[0];
  const paris = cityPoints[2];
  const ushuaia = cityPoints[4];

  return (
    <nav className="solar-nav" aria-label="Travel between cities">
      <div className="solar-track">
        <svg
          className="solar-svg"
          viewBox="0 0 1000 126"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path className="solar-arc solar-arc--base" d="M 52 106 Q 500 -76 948 106" pathLength="1" />
          <path
            className="solar-arc solar-arc--travelled"
            d="M 52 106 Q 500 -76 948 106"
            pathLength="1"
            style={{ strokeDasharray: `${travelled} 1` }}
          />

          <g className="horizon-sun horizon-sun--rise">
            <path d={`M ${tokyo.x - 9} ${tokyo.y} A 9 9 0 0 1 ${tokyo.x + 9} ${tokyo.y}`} />
            <line x1={tokyo.x - 13} y1={tokyo.y} x2={tokyo.x + 13} y2={tokyo.y} />
          </g>

          <g className="zenith-sun">
            <circle cx={paris.x} cy={paris.y} r="8" />
            <RaySet x={paris.x} y={paris.y} />
          </g>

          <g className="horizon-sun horizon-sun--set">
            <path d={`M ${ushuaia.x - 9} ${ushuaia.y} A 9 9 0 0 0 ${ushuaia.x + 9} ${ushuaia.y}`} />
            <line x1={ushuaia.x - 13} y1={ushuaia.y} x2={ushuaia.x + 13} y2={ushuaia.y} />
          </g>
        </svg>

        <span
          className="moving-sun"
          aria-hidden="true"
          style={{ left: `${(movingSun.x / 1000) * 100}%`, top: `${(movingSun.y / 126) * 100}%` }}
        />

        {CITIES.map((city, index) => {
          const point = cityPoints[index];
          return (
            <button
              key={city.name}
              className="city-step"
              data-active={index === activeIndex}
              data-edge={index === 0 ? "start" : index === CITIES.length - 1 ? "end" : undefined}
              style={{ left: `${(point.x / 1000) * 100}%`, top: `${(point.y / 126) * 100}%` }}
              type="button"
              onClick={() => onSelect(index)}
              aria-current={index === activeIndex ? "step" : undefined}
              aria-label={`${city.name}, ${city.season}`}
            >
              <span className="city-dot" aria-hidden="true" />
              <span className="city-label">{city.name}</span>
              <span className="season-label">{city.season}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
