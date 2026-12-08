// Receding terraces around the central shaft, drawn in an oblique projection.
export function Stepwell() {
  const project = (x: number, y: number, z: number) =>
    [148 + (x - y) * 13, 12 + (x + y) * 5 + z * 4].join(",");
  const loop = (lo: number, hi: number, z: number) =>
    [
      [lo, lo],
      [hi, lo],
      [hi, hi],
      [lo, hi],
      [lo, lo],
    ]
      .map(([x, y]) => project(x, y, z))
      .join(" ");
  return (
    <svg className="stepwell" aria-hidden="true" viewBox="0 0 300 152">
      <g fill="none" stroke="currentColor" strokeWidth=".85">
        {Array.from({ length: 9 }, (_, n) => {
          const s = n * 0.47,
            h = 11 - s;
          return (
            <g key={n}>
              <polyline points={loop(s, h, n * 0.55)} />
              <polyline points={loop(s, h, n * 0.55 + 0.34)} />
              {[0, 1, 2, 3].map((k) => {
                const x = k % 2 ? h : s,
                  y = k < 2 ? s : h;
                return (
                  <line
                    key={k}
                    x1={148 + (x - y) * 13}
                    x2={148 + (x - y) * 13}
                    y1={12 + (x + y) * 5 + n * 0.55 * 4}
                    y2={12 + (x + y) * 5 + (n * 0.55 + 0.34) * 4}
                  />
                );
              })}
            </g>
          );
        })}
      </g>
    </svg>
  );
}
