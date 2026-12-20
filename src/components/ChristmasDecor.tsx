// Tema natalino leve: neve + pisca-pisca só com CSS (sem imagem/GIF pesado).
const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37 + 11) % 100,
  size: 3 + (i % 4),
  duration: 9 + (i % 7) * 1.7,
  delay: -(i % 12) * 1.3,
  drift: (i % 5 - 2) * 14,
}));
const BULBS = Array.from({ length: 28 }, (_, i) => i);

export default function ChristmasDecor() {
  return (
    <>
      <div className="snow" aria-hidden="true">
        {FLAKES.map((f, i) => (
          <span
            key={i}
            style={{
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              ["--drift" as string]: `${f.drift}px`,
            }}
          />
        ))}
      </div>
      <div className="xmas-lights" aria-hidden="true">
        {BULBS.map((i) => (
          <span key={i} className={`bulb b${i % 5}`} style={{ animationDelay: `${(i % 5) * 0.22}s` }} />
        ))}
      </div>
    </>
  );
}
