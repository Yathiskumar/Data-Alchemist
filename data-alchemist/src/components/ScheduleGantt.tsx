"use client";

import { ResponsiveContainer, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar } from "recharts";

interface ScheduleGanttProps {
  data: any[];
}

export default function ScheduleGantt({ data }: ScheduleGanttProps) {
  if (!data || data.length === 0) return null;

  // Convert to chart-friendly format
  const chartData = data.map((item) => ({
    worker: `${item.WorkerName} (${item.WorkerID})`,
    start: item.StartPhase,
    duration: item.EndPhase - item.StartPhase,
    task: item.TaskName
  }));

  return (
    <div className="mt-6 bg-white p-4 rounded shadow">
      <h2 className="text-lg font-bold mb-4">📅 Gantt Chart</h2>
      <ResponsiveContainer width="100%" height={400}>
        <BarChart
          data={chartData}
          layout="vertical"
          margin={{ top: 20, right: 20, left: 100, bottom: 20 }}
        >
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis type="number" domain={[0, "dataMax + 1"]} />
          <YAxis type="category" dataKey="worker" width={200} />
          <Tooltip
            formatter={(value, name, props) => [`Duration: ${value} phases`, ""]}
            labelFormatter={(label) => `Worker: ${label}`}
          />
          <Bar dataKey="duration" stackId="a" fill="#4f46e5" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
