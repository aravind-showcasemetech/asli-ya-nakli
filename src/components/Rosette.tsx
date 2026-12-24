/** The engraved rosette from a banknote, drawn from sine waves. Decorative. */
const POINTS = 220;

function ring(radius: number, depth: number, petals: number, phase: number): string {
  let path = "";
  for (let i = 0; i < POINTS; i++) {
    const angle = (i / POINTS) * Math.PI * 2;
    const r = radius + depth * Math.sin(petals * angle + phase);
    path += `${i ? "L" : "M"}${(r * Math.cos(angle)).toFixed(1)} ${(r * Math.sin(angle)).toFixed(1)}`;
  }
  return `${path}Z`;
}

const RINGS = [
  ...[0, 1, 2, 3].map((i) => ring(76, 20, 12, (i * Math.PI) / 2)),
  ...[0, 1, 2].map((i) => ring(48, 13, 9, (i * Math.PI * 2) / 3)),
  ...[0, 1].map((i) => ring(24, 9, 6, i * Math.PI)),
];

export function Rosette({ className }: { className?: string }) {
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true" focusable="false">
      {RINGS.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth="0.6" />
      ))}
    </svg>
  );
}
