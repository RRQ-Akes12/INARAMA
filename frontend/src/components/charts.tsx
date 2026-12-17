import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { Tooltip } from "recharts"; // alias src/lib/recharts.tsx — memulihkan typing generik callback
import { STATUS_CHART_COLORS } from "@/components/status-badge";
import { shortChartDate } from "@/lib/format";
import type { CategoryCount, DailyCount, StatusTotals } from "@/lib/types";

export function TrendAreaChart({ data }: { data: DailyCount[] }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="inaramaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#0f2544" stopOpacity={0.04} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
        <XAxis dataKey="date" tickFormatter={(v: string) => shortChartDate(v)} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} width={36} />
        <Tooltip
          formatter={(value: number) => [`${value} aduan`, "Pengaduan masuk"]}
          labelFormatter={(label: string) => shortChartDate(label)}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13 }}
        />
        <Area type="monotone" dataKey="count" stroke="#0f2544" strokeWidth={2} fill="url(#inaramaFill)" />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CategoryBarChart({ data }: { data: CategoryCount[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="category"
          width={118}
          tick={{ fontSize: 11, fill: "#334155" }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          formatter={(value: number) => [`${value} aduan`, "Jumlah"]}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13 }}
        />
        <Bar dataKey="count" fill="#1b3b6f" radius={[0, 4, 4, 0]} barSize={16} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function StatusDonut({ totals }: { totals: StatusTotals }) {
  const data = [
    { name: "Baru", value: totals.baru, color: STATUS_CHART_COLORS["Baru"] },
    { name: "Ditugaskan", value: totals.ditugaskan, color: STATUS_CHART_COLORS["Ditugaskan"] },
    { name: "Dalam Proses", value: totals.diproses, color: STATUS_CHART_COLORS["Dalam Proses"] },
    { name: "Selesai", value: totals.selesai, color: STATUS_CHART_COLORS["Selesai"] },
    { name: "Ditolak", value: totals.ditolak, color: STATUS_CHART_COLORS["Ditolak"] },
  ];
  return (
    <ResponsiveContainer width="100%" height={280}>
      <PieChart>
        <Pie data={data} dataKey="value" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={2} strokeWidth={2}>
          {data.map((entry) => (
            <Cell key={entry.name} fill={entry.color} />
          ))}
        </Pie>
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Tooltip
          formatter={(value: number, name: string) => [`${value} aduan`, name]}
          contentStyle={{ borderRadius: 8, border: "1px solid #e2e8f0", fontSize: 13 }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
