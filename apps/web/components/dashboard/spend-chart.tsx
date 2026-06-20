"use client"

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

type Point = { day: string; costUsd: number }

export function SpendChart({ data }: { data: Point[] }) {
  if (data.length === 0) {
    return (
      <div className="flex h-48 items-center justify-center text-sm text-[var(--color-ink-muted)]">
        No usage yet — make your first gateway call to see spend here.
      </div>
    )
  }
  return (
    <div className="h-48 w-full" data-testid="spend-chart">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="spend" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.25} />
              <stop offset="100%" stopColor="var(--color-accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
            tickFormatter={(d: string) => d.slice(5)}
            stroke="var(--color-ink-faint)"
          />
          <YAxis
            tick={{ fontSize: 10, fontFamily: "var(--font-mono)" }}
            tickFormatter={(v: number) => `$${v.toFixed(2)}`}
            stroke="var(--color-ink-faint)"
            width={52}
          />
          <Tooltip
            formatter={(v: number) => [`$${v.toFixed(4)}`, "spend"]}
            contentStyle={{
              fontFamily: "var(--font-mono)",
              fontSize: 12,
              border: "1px solid var(--color-rule-strong)",
              borderRadius: 4,
            }}
          />
          <Area
            type="monotone"
            dataKey="costUsd"
            stroke="var(--color-accent)"
            strokeWidth={2}
            fill="url(#spend)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
