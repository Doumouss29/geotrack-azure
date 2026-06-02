import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

function StatCard({ title, value, icon: Icon, trend, color, gradient }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-6 shadow-md hover:shadow-lg transition-all group ${gradient || 'bg-white'}`}>
      {/* Decorative circle */}
      <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full opacity-10 bg-white" />
      <div className="absolute -bottom-6 -right-1 w-16 h-16 rounded-full opacity-10 bg-white" />

      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest opacity-80">{title}</p>
          <p className="text-4xl font-bold mt-2">{value}</p>
          {trend && (
            <div className="flex items-center gap-1 mt-2 opacity-90">
              {trend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
              <span className="text-xs font-semibold">{Math.abs(trend)}%</span>
              <span className="text-xs opacity-70">vs mois dernier</span>
            </div>
          )}
        </div>
        <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white/25 backdrop-blur-sm">
          <Icon className="w-7 h-7" />
        </div>
      </div>
    </div>
  );
}

export default function StatsGrid({ stats }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => (
        <StatCard key={i} {...stat} />
      ))}
    </div>
  );
}