// components/AMMVisualizer.jsx — визуализация кривой x*y=k
import { useMemo } from "react";

export function AMMVisualizer({ ethReserve, tokenReserve }) {
  const ethR = Number(ethReserve) || 10;
  const tokenR = Number(tokenReserve) || 10000;
  const k = ethR * tokenR;

  // Генерируем точки кривой для SVG
  const points = useMemo(() => {
    const pts = [];
    const xMin = ethR * 0.2;
    const xMax = ethR * 3;
    const steps = 80;
    for (let i = 0; i <= steps; i++) {
      const x = xMin + (i / steps) * (xMax - xMin);
      const y = k / x;
      pts.push({ x, y });
    }
    return pts;
  }, [ethR, tokenR, k]);

  // SVG viewport
  const W = 300, H = 200;
  const PAD = 30;
  const xMin = ethR * 0.2, xMax = ethR * 3;
  const yMin = k / xMax, yMax = k / xMin;

  const toSvgX = (x) => PAD + ((x - xMin) / (xMax - xMin)) * (W - PAD * 2);
  const toSvgY = (y) => H - PAD - ((y - yMin) / (yMax - yMin)) * (H - PAD * 2);

  const pathD = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${toSvgX(p.x).toFixed(1)},${toSvgY(p.y).toFixed(1)}`)
    .join(" ");

  const currentX = toSvgX(ethR);
  const currentY = toSvgY(tokenR);

  return (
    <div className="amm-visualizer">
      <div className="amm-title">Кривая AMM: x · y = k</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="amm-svg">
        {/* Grid lines */}
        <line x1={PAD} y1={H - PAD} x2={W - PAD} y2={H - PAD} className="axis" />
        <line x1={PAD} y1={PAD} x2={PAD} y2={H - PAD} className="axis" />

        {/* Axis labels */}
        <text x={W / 2} y={H - 5} className="axis-label" textAnchor="middle">ETH reserve</text>
        <text x={8} y={H / 2} className="axis-label" textAnchor="middle"
          transform={`rotate(-90, 8, ${H / 2})`}>Token reserve</text>

        {/* Curve */}
        <path d={pathD} className="amm-curve" fill="none" />

        {/* Current point */}
        <line x1={currentX} y1={H - PAD} x2={currentX} y2={currentY} className="current-line" />
        <line x1={PAD} y1={currentY} x2={currentX} y2={currentY} className="current-line" />
        <circle cx={currentX} cy={currentY} r="6" className="current-dot" />

        {/* k label */}
        <text x={W - PAD - 5} y={PAD + 15} className="k-label" textAnchor="end">
          k = {k.toFixed(0)}
        </text>
      </svg>

      <div className="amm-legend">
        <span className="legend-dot current" />
        <span>Текущее состояние пула</span>
      </div>
    </div>
  );
}
