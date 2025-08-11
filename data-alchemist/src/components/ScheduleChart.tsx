"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";

interface ScheduleChartProps {
  data: any[];
}

export default function ScheduleChart({ data }: ScheduleChartProps) {
  if (!data || data.length === 0) return null;

  // Create unique colors for each task
  const colors: Record<string, string> = {};
  const colorPalette = [
    "#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#3b82f6",
    "#8b5cf6", "#ec4899", "#14b8a6", "#84cc16", "#f97316"
  ];

  let colorIndex = 0;
  data.forEach((item) => {
    if (!colors[item.TaskName]) {
      colors[item.TaskName] = colorPalette[colorIndex % colorPalette.length];
      colorIndex++;
    }
  });

  // Transform schedule for Gantt-like horizontal bar chart
  const chartData = data.map((item) => ({
    worker: `${item.WorkerName} (${item.WorkerID})`,
    phase: item.Phase,
    task: item.TaskName,
  }));

  return (
    <div style={{ width: "100%", height: 500 }} className="mt-6 bg-white p-4 rounded shadow">
      <h2 className="text-lg font-bold mb-4">📊 Gantt Chart - Worker Schedule</h2>
      <ResponsiveContainer>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 20, right: 30, left: 80, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" dataKey="phase" domain={["dataMin", "dataMax"]} />
          <YAxis type="category" dataKey="worker" width={150} />
          <Tooltip
            formatter={(value, name, props: any) => [
              `Phase ${value}`,
              `Task: ${props.payload.task}`
            ]}
          />
          <Legend />
          <Bar dataKey="phase" name="Phase">
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={colors[entry.task]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
