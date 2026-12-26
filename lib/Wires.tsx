// Dark cables behind everything, one of them pink: the back of the rack, as on the 2027 website. Still, and quiet
// enough to sit behind words and faces.

const CABLES: [string, string, number][] = [
  ['M-60 560 C 40 590, 90 740, 100 960', '#1d1d20', 9],
  ['M-60 610 C 20 640, 50 780, 56 960', '#323236', 6],
  ['M1500 60 C 1400 90, 1372 330, 1410 960', '#29292c', 9],
  ['M1500 130 C 1430 170, 1410 420, 1446 960', '#7a1d4b', 5],
  ['M880 -60 C 900 40, 1180 60, 1200 -60', '#242427', 8],
  ['M820 -60 C 850 20, 1010 30, 1030 -60', '#202023', 6],
];

export function Wires() {
  return (
    <div className="wd-wires" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <g fill="none" strokeLinecap="round">
          {CABLES.map(([d, colour, w]) => (
            <g key={d}>
              <path d={d} stroke={colour} strokeWidth={w} />
              <path
                d={d}
                stroke="#fff"
                strokeOpacity="0.09"
                strokeWidth="1"
                transform="translate(-1.5 -1.5)"
              />
            </g>
          ))}
        </g>
      </svg>
    </div>
  );
}
