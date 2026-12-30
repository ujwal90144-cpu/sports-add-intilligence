const TEAM_PALETTES = {
  arsenal: ["#ef0107", "#9c0005"],
  "manchester city": ["#38bdf8", "#0284c7"],
  liverpool: ["#dc2626", "#991b1b"],
  chelsea: ["#2563eb", "#1e3a8a"],
  "real madrid": ["#eab308", "#a16207"],
  barcelona: ["#1d4ed8", "#991b1b"],
  "atletico madrid": ["#dc2626", "#1e3a8a"],
  valencia: ["#f97316", "#c2410c"],
  "bayern munich": ["#dc2626", "#7f1d1d"],
  "inter milan": ["#2563eb", "#0f172a"],
  "paris saint-germain": ["#1d4ed8", "#be123c"],
  "club brugge": ["#0284c7", "#0f172a"],
  "boston celtics": ["#16a34a", "#14532d"],
  "denver nuggets": ["#2563eb", "#ca8a04"],
  "los angeles lakers": ["#7e22ce", "#ca8a04"],
  "detroit pistons": ["#2563eb", "#dc2626"],
  india: ["#0284c7", "#1e40af"],
  australia: ["#eab308", "#15803d"],
  "edmonton oilers": ["#ea580c", "#1e3a8a"],
  "florida panthers": ["#dc2626", "#ca8a04"],
};

const FALLBACK_GRADIENTS = [
  ["#2563eb", "#0ea5e9"],
  ["#10b981", "#047857"],
  ["#6366f1", "#4338ca"],
  ["#f59e0b", "#b45309"],
  ["#ec4899", "#9d174d"],
];

function getTeamMonogram(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "TM";
  if (words.length === 1) return words[0].slice(0, 3).toUpperCase();
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

function getTeamColors(name = "") {
  const key = name.trim().toLowerCase();
  if (TEAM_PALETTES[key]) return TEAM_PALETTES[key];
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) % FALLBACK_GRADIENTS.length;
  }
  return FALLBACK_GRADIENTS[Math.abs(hash)];
}

export default function TeamLogo({ name, size = 40 }) {
  const [c1, c2] = getTeamColors(name);
  const monogram = getTeamMonogram(name);

  return (
    <div
      className="team-logo-crest"
      style={{
        width: size,
        height: size,
        background: `linear-gradient(145deg, ${c1}, ${c2})`,
      }}
      title={name}
      aria-hidden="true"
    >
      <span>{monogram}</span>
    </div>
  );
}
