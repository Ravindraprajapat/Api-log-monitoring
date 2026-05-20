import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { format } from 'date-fns';

export default function UptimeChart({ logs }) {
  const grouped = {};
  logs.forEach(l => {
    const hour = format(new Date(l.timestamp), 'HH:mm');
    if (!grouped[hour]) grouped[hour] = { total: 0, success: 0 };
    grouped[hour].total++;
    if (l.success) grouped[hour].success++;
  });

  const data = Object.entries(grouped).slice(-12).map(([time, v]) => ({
    time,
    uptime: parseFloat(((v.success / v.total) * 100).toFixed(1)),
  }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4d" />
        <XAxis dataKey="time" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} unit="%" />
        <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4d', borderRadius: 8, fontSize: 12 }} />
        <Bar dataKey="uptime" radius={[4, 4, 0, 0]}>
          {data.map((entry, i) => (
            <Cell key={i} fill={entry.uptime >= 90 ? '#10b981' : entry.uptime >= 70 ? '#f59e0b' : '#ef4444'} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
