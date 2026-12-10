interface TopViewCarSvgProps {
  className?: string;
  bodyColor?: string;
  trimColor?: string;
  muted?: boolean;
}

/**
 * Clean unbranded top-view car SVG silhouette styled for light garage surfaces.
 */
export function TopViewCarSvg({
  className = 'w-16 h-28',
  bodyColor = '#141A3C',
  trimColor = '#4166E0',
  muted = false,
}: TopViewCarSvgProps) {
  const opacity = muted ? 0.55 : 1;

  return (
    <svg
      viewBox="0 0 120 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={{ opacity }}
      aria-hidden="true"
    >
      {/* Subtle contact shadow */}
      <ellipse cx="60" cy="112" rx="44" ry="96" fill="#141A3C" fillOpacity="0.12" />

      {/* Four wheels */}
      <rect x="11" y="38" width="11" height="30" rx="4" fill="#141A3C" />
      <rect x="98" y="38" width="11" height="30" rx="4" fill="#141A3C" />
      <rect x="11" y="148" width="11" height="32" rx="4" fill="#141A3C" />
      <rect x="98" y="148" width="11" height="32" rx="4" fill="#141A3C" />

      {/* Side mirrors */}
      <path d="M18 72 L9 76 L11 82 L20 79 Z" fill={bodyColor} />
      <path d="M102 72 L111 76 L109 82 L100 79 Z" fill={bodyColor} />

      {/* Main car body */}
      <path
        d="M60 12
           C82 12 96 22 99 42
           L101 82
           C102 104 102 132 100 162
           C98 188 86 204 60 206
           C34 204 22 188 20 162
           C18 132 18 104 19 82
           L21 42
           C24 22 38 12 60 12 Z"
        fill={bodyColor}
        stroke="#141A3C"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* Hood lines */}
      <path
        d="M37 28 C44 46 45 60 44 68"
        stroke="#FFFFFF"
        strokeOpacity="0.25"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M83 28 C76 46 75 60 76 68"
        stroke="#FFFFFF"
        strokeOpacity="0.25"
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      {/* Front windscreen */}
      <path
        d="M31 73 C40 66 80 66 89 73 L84 96 C72 93 48 93 36 96 Z"
        fill="#E3E7F2"
        stroke="#141A3C"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />

      {/* Roof */}
      <path
        d="M36 100 C48 97 72 97 84 100 L82 142 C70 144 50 144 38 142 Z"
        fill="#F5F7FD"
        fillOpacity="0.18"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1"
      />

      {/* Rear windscreen */}
      <path
        d="M38 146 C50 148 70 148 82 146 L77 174 C66 177 54 177 43 174 Z"
        fill="#E3E7F2"
        stroke="#141A3C"
        strokeOpacity="0.25"
        strokeWidth="1.2"
      />

      {/* Headlight accents */}
      <path
        d="M27 25 C32 20 39 18 44 18"
        stroke="#FFFFFF"
        strokeOpacity="0.9"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M93 25 C88 20 81 18 76 18"
        stroke="#FFFFFF"
        strokeOpacity="0.9"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Tail light bar */}
      <path
        d="M32 197 C48 202 72 202 88 197"
        stroke={trimColor}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
