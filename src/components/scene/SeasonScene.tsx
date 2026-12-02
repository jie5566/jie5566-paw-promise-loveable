import type { CSSProperties } from 'react';
import type { Season } from '../../content/echo';
import type { WeatherKind } from '../../weather/smhi';

/**
 * The "Seasons" diorama, rebuilt live from the brand's layered paper artwork
 * (same composition as marketing/Paw_Promise_Motion_V4/make_animation.py).
 * Coordinates are on an 800 × 560 stage and expressed in %, so it scales to any width.
 *
 * Seasons crossfade (spring flowers, summer leaves, autumn leaves falling, winter snow).
 * pose="rest" swaps the walking pair for the quiet companionship pose.
 * `weather` (today only) adds the real moment: rain, sleet, snow, fog, more cloud — and the moon at night.
 * Weather is a layer ON the artwork; the artwork itself is never recoloured.
 * All motion is decorative and stops under prefers-reduced-motion.
 */

const ART = '/assets/paw-promise/art/';
const W = 800;
const H = 560;

interface Layer {
  src: string;
  x: number;
  y: number;
  w: number;
  visible: boolean;
  className?: string;
  z?: number;
}

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

function Img({ src, x, y, w, visible, className = '', z = 0 }: Layer) {
  const style: CSSProperties = {
    left: pct(x, W),
    top: pct(y, H),
    width: pct(w, W),
    opacity: visible ? 1 : 0,
    zIndex: z,
  };
  return (
    <img
      src={ART + src}
      alt=""
      draggable={false}
      className={`pp-layer absolute h-auto max-w-none select-none ${className}`}
      style={style}
    />
  );
}

interface SeasonSceneProps {
  season: Season;
  pose?: 'walk' | 'rest';
  /** Short visible caption, e.g. "Spring · Year 1". */
  caption?: string;
  /** Live weather for today (SMHI). */
  weather?: { kind: WeatherKind; night: boolean } | null;
  className?: string;
}

export function SeasonScene({ season, pose = 'walk', caption, weather, className = '' }: SeasonSceneProps) {
  const winter = season === 'winter';
  const walk = pose === 'walk';
  const k = weather?.kind;
  const wet = k === 'rain' || k === 'storm' || k === 'sleet';
  const grey = Boolean(k && k !== 'clear');
  const snowing = k ? k === 'snow' || k === 'sleet' : winter;

  return (
    <div
      className={`pp-scene relative w-full overflow-hidden ${className}`}
      style={{ aspectRatio: `${W} / ${H}` }}
      aria-hidden="true"
    >
      {/* Sky */}
      <Img src="cloud.webp" x={82} y={20} w={195} visible={!winter || grey} className="pp-drift-a" z={1} />
      {/* Summer keeps a clearer sky; autumn and grey days bring more cloud. */}
      <Img src="striped-cloud.webp" x={520} y={79} w={185} visible={season !== 'summer' || grey} className="pp-drift-b" z={1} />
      <Img src="cloud.webp" x={300} y={8} w={170} visible={(grey && !wet && k !== 'fog') || (!k && season === 'autumn')} className="pp-drift-b" z={1} />
      <Img src="rain-cloud.webp" x={300} y={8} w={190} visible={wet} className="pp-drift-b" z={1} />
      <Img src="moon-stars.webp" x={560} y={6} w={120} visible={weather ? weather.night : winter} z={1} />
      {/* Sun: summer days, and any clear day today */}
      <Img src="sun.webp" x={566} y={8} w={104} visible={weather ? !weather.night && (k === 'clear' || (season === 'summer' && k === 'cloudy')) : season === 'summer'} className="pp-drift-a" z={1} />

      {/* Land: summer/spring/autumn and winter versions crossfade */}
      <Img src="pine-trees.webp" x={70} y={141} w={215} visible={!winter} z={2} />
      <Img src="pine-trees-winter.webp" x={70} y={141} w={215} visible={winter} z={2} />
      <Img src="hills-spring.webp" x={70} y={251} w={660} visible={season === 'spring'} z={3} />
      <Img src="hills.webp" x={70} y={251} w={660} visible={season === 'summer'} z={3} />
      <Img src="hills-autumn.webp" x={70} y={251} w={660} visible={season === 'autumn'} z={3} />
      <Img src="hills-winter.webp" x={70} y={251} w={660} visible={winter} z={3} />
      <Img src="winding-path.webp" x={245} y={326} w={350} visible z={4} />

      {/* Seasonal details — the brand's own pieces, placed more generously per season */}
      <Img src="mustard-flowers.webp" x={112} y={345} w={100} visible={season === 'spring'} className="pp-sway" z={5} />
      <Img src="blossom-branch.webp" x={610} y={366} w={98} visible={season === 'spring'} className="pp-sway-late" z={5} />
      <Img src="mustard-flowers.webp" x={196} y={430} w={58} visible={season === 'spring'} className="pp-sway" z={5} />
      <Img src="leaf-branch.webp" x={105} y={358} w={105} visible={season === 'summer'} className="pp-sway" z={5} />
      <Img src="leaf-branch.webp" x={612} y={372} w={92} visible={season === 'summer'} className="pp-sway-late" z={5} />

      {/* Autumn: leaves resting on the ground */}
      {[
        [150, 432, 26, 30],
        [214, 474, 22, -40],
        [560, 458, 24, 70],
        [644, 418, 20, 12],
        [486, 502, 22, -22],
        [330, 492, 18, 55],
      ].map(([x, y, w, r], i) => (
        <img
          key={`ground-${i}`}
          src={ART + 'autumn-leaf.webp'}
          alt=""
          draggable={false}
          className="pp-layer absolute h-auto max-w-none select-none"
          style={{ left: pct(x!, W), top: pct(y!, H), width: pct(w!, W), rotate: `${r}deg`, opacity: season === 'autumn' ? 1 : 0, zIndex: 5 }}
        />
      ))}

      {/* People and dog */}
      <Img src="person-standing.webp" x={304} y={115} w={124} visible={walk} className="pp-breath" z={6} />
      <Img src="dog-standing.webp" x={414} y={272} w={167} visible={walk} z={7} />
      <Img src="companionship-step.webp" x={296} y={190} w={245} visible={!walk} z={6} />

      {/* Autumn: falling leaves */}
      <div className={`pp-season-fx absolute inset-0 ${season === 'autumn' ? 'opacity-100' : 'opacity-0'}`} style={{ zIndex: 8 }}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
          <img
            key={i}
            src={ART + 'autumn-leaf.webp'}
            alt=""
            className="pp-leaf absolute h-auto"
            style={
              {
                left: `${8 + ((i * 37) % 84)}%`,
                width: `${2.6 + (i % 3) * 0.9}%`,
                animationDelay: `${i * -1.1}s`,
                animationDuration: `${7.5 + (i % 4) * 1.4}s`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* Snow: winter, or snowing / sleet today */}
      <div className={`pp-season-fx pp-snow absolute inset-0 ${snowing ? 'opacity-100' : 'opacity-0'}`} style={{ zIndex: 8 }} />
      <div className={`pp-season-fx pp-snow pp-snow-near absolute inset-0 ${snowing ? 'opacity-100' : 'opacity-0'}`} style={{ zIndex: 9 }} />

      {/* Today's weather: rain (heavier in a storm) and fog */}
      <div className={`pp-season-fx pp-rain absolute -inset-[10%] ${k === 'storm' ? 'pp-rain-heavy' : ''} ${wet ? 'opacity-100' : 'opacity-0'}`} style={{ zIndex: 9 }} />
      <div className={`pp-season-fx pp-fog absolute inset-0 ${k === 'fog' ? 'opacity-100' : 'opacity-0'}`} style={{ zIndex: 9 }} />

      {caption && (
        <p className="absolute left-3 top-3 z-10 rounded-full bg-white/85 px-3 py-1 text-sm font-semibold tracking-wide">
          {caption}
        </p>
      )}
    </div>
  );
}
