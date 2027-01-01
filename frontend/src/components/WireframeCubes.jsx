export default function WireframeCubes() {
  return (
    <svg
      viewBox="0 0 320 150"
      className="w-64 h-32 text-zinc-400 select-none shrink-0"
      fill="none"
      aria-hidden="true"
    >
      {/* Subtle architectural grid lines */}
      <line x1="10" y1="125" x2="310" y2="125" stroke="currentColor" strokeOpacity="0.2" strokeDasharray="3 3" />
      <line x1="65" y1="75" x2="155" y2="75" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="2 3" />
      <line x1="175" y1="75" x2="255" y2="75" stroke="#ffffff" strokeOpacity="0.4" strokeDasharray="2 3" />

      {/* Left Cube: S3 Standard */}
      <g transform="translate(28, 32)">
        <polygon points="32,0 64,18 32,36 0,18" stroke="#e4e4e7" strokeWidth="1.2" fill="#ffffff" fillOpacity="0.06" />
        <polygon points="0,18 32,36 32,74 0,56" stroke="#a1a1aa" strokeWidth="1.2" fill="#ffffff" fillOpacity="0.02" />
        <polygon points="64,18 32,36 32,74 64,56" stroke="#71717a" strokeWidth="1.2" />
      </g>

      {/* Middle Cube: Access Classifier */}
      <g transform="translate(128, 22)">
        <polygon points="28,0 56,16 28,32 0,16" stroke="#38bdf8" strokeWidth="1.3" fill="#38bdf8" fillOpacity="0.1" />
        <polygon points="0,16 28,32 28,66 0,50" stroke="#38bdf8" strokeOpacity="0.7" strokeWidth="1.2" />
        <polygon points="56,16 28,32 28,66 56,50" stroke="#38bdf8" strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Inner node */}
        <circle cx="28" cy="32" r="2.5" fill="#ffffff" />
      </g>

      {/* Right Cube: S3 Glacier Archive */}
      <g transform="translate(226, 38)">
        <polygon points="28,0 56,16 28,32 0,16" stroke="#ffffff" strokeWidth="1.4" fill="#ffffff" fillOpacity="0.14" />
        <polygon points="0,16 28,32 28,64 0,48" stroke="#d4d4d8" strokeWidth="1.2" fill="#ffffff" fillOpacity="0.04" />
        <polygon points="56,16 28,32 28,64 56,48" stroke="#71717a" strokeWidth="1.2" />
      </g>

      {/* Small floating telemetry nodes */}
      <rect x="98" y="24" width="4" height="4" stroke="#71717a" strokeWidth="1" />
      <rect x="202" y="18" width="4" height="4" fill="#ffffff" fillOpacity="0.8" />
      <rect x="206" y="106" width="4" height="4" stroke="#71717a" strokeWidth="1" />
      <rect x="114" y="106" width="4" height="4" stroke="#38bdf8" strokeWidth="1" />

      {/* Technical labels */}
      <text x="60" y="142" textAnchor="middle" fill="#71717a" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
        STANDARD
      </text>
      <text x="156" y="142" textAnchor="middle" fill="#38bdf8" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
        LIFECYCLE (90D)
      </text>
      <text x="254" y="142" textAnchor="middle" fill="#e4e4e7" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
        GLACIER
      </text>
    </svg>
  );
}
