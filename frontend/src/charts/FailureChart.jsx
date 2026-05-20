import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

export default function FailureChart({ logs }) {
  const grouped = {};
  logs.forEach(l => {
    const time = format(new Date(l.timestamp), 'HH:mm');
    if (!grouped[time]) grouped[time] = { failures: 0, total: 0 };
    grouped[time].total++;
    if (!l.success) grouped[time].failures++;
  });

  const data = Object.entries(grouped).slice(-20).map(([time, v]) => ({ time, failures: v.failures, total: v.total }));

  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id="failGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#1e2d4d" />
        <XAxis dataKey="time" tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} />
        <YAxis tick={{ fill: '#6b7280', fontSize: 10 }} tickLine={false} axisLine={false} />
        <Tooltip contentStyle={{ background: '#0f1629', border: '1px solid #1e2d4d', borderRadius: 8, fontSize: 12 }} />
        <Area type="monotone" dataKey="failures" stroke="#ef4444" fill="url(#failGrad)" strokeWidth={2} name="Failures" />
      </AreaChart>
    </ResponsiveContainer>
  );
}
