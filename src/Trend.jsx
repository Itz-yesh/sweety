import React, { useState, useEffect } from "react";
import { api, format, shift } from "./api";

function Graph({ points, size }) {
  const [active, focus] = useState(null);
  const values = points.filter((p) => p.average != null).map((p) => p.average);
  if (!values.length)
    return <p className="empty">Log a reading to see your trend here.</p>;
  const step = Math.max(
    10,
    Math.ceil((Math.max(...values) - Math.min(...values)) / 30) * 10,
  );
  const base = Math.floor(Math.min(...values) / step) * step;
  const coords = points.map(({ date, average }, i) => ({
    date,
    average,
    x: 42 + (i * 462) / (size - 1),
    y: 192 - ((average - base) * 42) / step,
  }));
  // Keep gaps where no readings were logged.
  const lines = [];
  for (const [i, point] of coords.entries()) {
    if (point.average == null) continue;
    if (!coords[i - 1]?.average) lines.push([]);
    lines.at(-1).push(point);
  }
  return (
    <svg
      className="chart"
      viewBox="0 0 530 230"
      aria-label="Daily average glucose in mg/dl"
      onMouseLeave={() => focus(null)}
    >
      <defs>
        <linearGradient id="shade" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#20bca2" stopOpacity=".26" />
          <stop offset="1" stopColor="#20bca2" stopOpacity=".01" />
        </linearGradient>
      </defs>
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i} transform={"translate(0 " + (192 - i * 42) + ")"}>
          <text x="26" y="4" textAnchor="end">
            {base + i * step}
          </text>
          <path d="M42 0H504" stroke="#dce6eb" strokeDasharray="4 4" />
        </g>
      ))}
      {lines.map((line) => {
        let path = "M" + line[0].x + " " + line[0].y;
        for (let i = 1; i < line.length; i++) {
          const a = line[i - 1],
            b = line[i],
            mid = (a.x + b.x) / 2;
          path +=
            " C" +
            mid +
            " " +
            a.y +
            " " +
            mid +
            " " +
            b.y +
            " " +
            b.x +
            " " +
            b.y;
        }
        return (
          <g key={line[0].date}>
            <path d={path + " V192 H" + line[0].x + " Z"} fill="url(#shade)" />
            <path d={path} fill="none" stroke="#009787" strokeWidth="3" />
          </g>
        );
      })}
      {coords.map((p, i) => (
        <g key={p.date}>
          {(size === 7 || i % 6 === 0 || i === 29) && (
            <text textAnchor="middle" x={p.x} y="220">
              {format(p.date, { month: "short", day: "numeric" })}
            </text>
          )}
          {p.average != null && (
            <g
              tabIndex={0}
              aria-label={format(p.date) + ", " + p.average + " mg/dl"}
              onFocus={() => focus(p)}
              onBlur={() => focus(null)}
              onMouseEnter={() => focus(p)}
              onClick={() => focus(p)}
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={size === 7 ? 5 : 3}
                fill="white"
                stroke="#009787"
                strokeWidth="2.7"
              />
              <circle cx={p.x} cy={p.y} r="10" fill="transparent" />
            </g>
          )}
        </g>
      ))}
      {active && (
        <g
          pointerEvents="none"
          transform={
            "translate(" +
            Math.max(66, Math.min(464, active.x)) +
            " " +
            (active.y - 30) +
            ")"
          }
        >
          <rect x="-65" y="-14" width="130" height="29" rx="7" fill="#163f40" />
          <text textAnchor="middle" y="5" style={{ fill: "white" }}>
            {format(active.date, { month: "short", day: "numeric" })} ·{" "}
            {active.average.toFixed(1)}
          </text>
        </g>
      )}
    </svg>
  );
}
export default function Trend({ date }) {
  const [size, setSize] = useState(7),
    [rows, setRows] = useState(null);
  useEffect(() => {
    api("trend?date=" + date)
      .then(setRows)
      .catch(() => setRows(false));
  }, [date]);
  const points = Array.from({ length: size }, (_, i) => {
    const day = shift(date, i - size + 1);
    return {
      date: day,
      average: rows && rows.find((row) => row.date === day)?.average,
    };
  });
  return (
    <section className="trend">
      <div className="row">
        <h2>Glucose trend</h2>
        <select
          aria-label="Trend period"
          value={size}
          onChange={(e) => setSize(Number(e.target.value))}
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      <p>Daily average (mg/dl)</p>
      {rows ? (
        <Graph key={size} points={points} size={size} />
      ) : (
        <p className="empty">
          {rows === false ? "Could not load trend." : "Loading trend…"}
        </p>
      )}
    </section>
  );
}
