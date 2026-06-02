import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { STATUS_CONFIG } from '@/lib/constants';

const CHART_COLORS = {
  ouvert: '#3b82f6',
  en_cours: '#f97316',
  en_attente: '#eab308',
  resolu: '#10b981',
  cloture: '#9ca3af',
  suspendu: '#8b5cf6',
  abandonne: '#fca5a5',
};

export default function StatusDonut({ tickets }) {
  const statusCounts = Object.keys(STATUS_CONFIG).map(key => ({
    name: STATUS_CONFIG[key].label,
    value: tickets.filter(t => t.status === key).length,
    key,
  })).filter(s => s.value > 0);

  const total = tickets.length;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Répartition par statut</CardTitle>
      </CardHeader>
      <CardContent>
        {total === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Aucun ticket</p>
        ) : (
          <div className="flex items-center gap-6">
            <div className="w-40 h-40">
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={statusCounts}
                    innerRadius={45}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {statusCounts.map((entry) => (
                      <Cell key={entry.key} fill={CHART_COLORS[entry.key]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [value, 'Tickets']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {statusCounts.map(s => (
                <div key={s.key} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[s.key] }} />
                    <span className="text-muted-foreground">{s.name}</span>
                  </div>
                  <span className="font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}