const RACKS = [40, 124, 208, 292];
const UNITS = 9;

/**
 * Flat-mode ICICI server room: blinking rack lights and an engineer who walks
 * between two racks, working at each. SVG and CSS only, so it plays without
 * WebGL.
 */
export function ExperienceFallbackArt() {
  return (
    <svg
      data-allow-motion
      viewBox="0 0 400 320"
      preserveAspectRatio="xMidYMid meet"
      className="experience-flat h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="24" y="276" width="352" height="4" fill="#34322e" />
      <rect x="32" y="30" width="336" height="6" fill="#34322e" />
      <rect
        className="experience-flat__packet"
        x="40"
        y="28"
        width="24"
        height="3"
        fill="var(--color-ember)"
      />
      {RACKS.map((x, r) => (
        <g key={x}>
          <rect x={x} y="48" width="68" height="228" rx="3" fill="#1b1a19" />
          {Array.from({ length: UNITS }, (_, u) => (
            <g key={u} transform={`translate(${x + 6} ${56 + u * 24})`}>
              <rect width="56" height="18" rx="1" fill="#2b2a28" />
              {[0, 1, 2].map((l) => (
                <rect
                  key={l}
                  className="experience-flat__led"
                  x={6 + l * 9}
                  y="7"
                  width="4"
                  height="4"
                  fill={(r + u + l) % 7 === 0 ? "#ff8a4a" : "#5fd27a"}
                  style={{
                    animationDelay: `${((r * 7 + u * 3 + l) % 11) * -0.23}s`,
                  }}
                />
              ))}
            </g>
          ))}
        </g>
      ))}
      <g className="experience-flat__walker">
        <g className="experience-flat__leg">
          <rect x="147" y="214" width="12" height="62" rx="4" fill="#4a4640" />
        </g>
        <g className="experience-flat__leg experience-flat__leg--b">
          <rect x="163" y="214" width="12" height="62" rx="4" fill="#3d3a36" />
        </g>
        <rect x="143" y="150" width="36" height="68" rx="8" fill="#8d857b" />
        <rect x="159" y="156" width="3" height="20" fill="var(--color-ember)" />
        <rect x="154" y="174" width="13" height="16" rx="1" fill="#e9e7e2" />
        <circle cx="161" cy="132" r="15" fill="#a98f7c" />
        <path d="M146 130a15 15 0 0 1 30 0z" fill="#2a2623" />
        <g className="experience-flat__arm">
          <rect x="166" y="156" width="42" height="11" rx="5" fill="#8d857b" />
          <circle cx="210" cy="161" r="6" fill="#a98f7c" />
        </g>
      </g>
    </svg>
  );
}
