import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, Legend } from 'recharts';

export default function ForecastChart({ forecast, actualLogs }) {
  if (!forecast?.length) return <div className="text-gray-500 text-sm text-center py-8">No forecast data</div>;

  const actualCount = forecast.length - 5;
  const data = forecast.map((val, i) => ({
    index: i + 1,
    actual: i < actualCount ? val : null,
    predicted: i >= actualCount - 1 ? val : null,
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4d" />
        <XAxis dataKey="index" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} unit="ms" />
        <Tooltip
          contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4d', borderRadius: 8, fontSize: 12 }}
          formatter={(val, name) => [`${val}ms`, name]}
        />
        <Legend wrapperStyle={{ fontSize: 11, color: '#9ca3af' }} />
        <ReferenceLine x={actualCount} stroke="#8b5cf6" strokeDasharray="4 4" label={{ value: 'Now', fill: '#8b5cf6', fontSize: 10 }} />
        <Line type="monotone" dataKey="actual" stroke="#3b82f6" strokeWidth={2} dot={false} name="Actual" connectNulls={false} />
        <Line type="monotone" dataKey="predicted" stroke="#8b5cf6" strokeWidth={2} strokeDasharray="5 5" dot={false} name="Forecast" connectNulls={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
