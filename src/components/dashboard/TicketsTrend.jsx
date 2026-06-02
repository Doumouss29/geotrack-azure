import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { format, subDays, startOfDay, isAfter } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function TicketsTrend({ tickets }) {
  const last30Days = Array.from({ length: 30 }, (_, i) => {
    const date = startOfDay(subDays(new Date(), 29 - i));
    const count = tickets.filter(t => {
      const created = startOfDay(new Date(t.created_date));
      return created.getTime() === date.getTime();
    }).length;
    return {
      date: format(date, 'dd/MM'),
      count,
    };
  });

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Tickets créés (30 jours)</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-52">
          <ResponsiveContainer>
            <AreaChart data={last30Days}>
              <defs>
                <linearGradient id="colorTickets" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(215, 58%, 26%)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(215, 58%, 26%)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: 'hsl(215, 20%, 46%)' }}
                interval={4}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 10, fill: 'hsl(215, 20%, 46%)' }}
                allowDecimals={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: '8px', border: '1px solid hsl(40, 15%, 88%)', fontSize: '12px' }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="hsl(215, 58%, 26%)"
                strokeWidth={2}
                fill="url(#colorTickets)"
                name="Tickets"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}