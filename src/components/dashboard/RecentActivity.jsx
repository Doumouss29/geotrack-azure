import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Clock } from 'lucide-react';

export default function RecentActivity({ tickets }) {
  const recent = [...tickets]
    .sort((a, b) => new Date(b.last_activity || b.updated_date || b.created_date) - new Date(a.last_activity || a.updated_date || a.created_date))
    .slice(0, 8);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold">Activité récente</CardTitle>
      </CardHeader>
      <CardContent>
        {recent.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">Aucune activité récente</p>
        ) : (
          <div className="space-y-3">
            {recent.map(ticket => (
              <Link
                key={ticket.id}
                to={`/tickets/${ticket.id}`}
                className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[11px] font-mono text-muted-foreground">{ticket.ticket_id}</span>
                    <PriorityBadge priority={ticket.priority} />
                  </div>
                  <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">
                    {ticket.title}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[11px] text-muted-foreground">{ticket.company_name}</span>
                    <span className="text-muted-foreground/30">·</span>
                    <Clock className="w-3 h-3 text-muted-foreground" />
                    <span className="text-[11px] text-muted-foreground">
                      {format(new Date(ticket.last_activity || ticket.updated_date || ticket.created_date), 'dd MMM HH:mm', { locale: fr })}
                    </span>
                  </div>
                </div>
                <StatusBadge status={ticket.status} size="sm" />
              </Link>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}