import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import PageHeader from '@/components/shared/PageHeader';
import StatsGrid from '@/components/dashboard/StatsGrid';
import StatusDonut from '@/components/dashboard/StatusDonut';
import RecentActivity from '@/components/dashboard/RecentActivity';
import TicketsTrend from '@/components/dashboard/TicketsTrend';
import { Ticket, AlertTriangle, CheckCircle2, Clock, Building2 } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { user, isSuperAdmin, memberProfile, isSIFOR, isCET, isChefDeProjet } = useCurrentUser();

  const { data: allTickets = [], isLoading } = useQuery({
    queryKey: ['dashboard-tickets', user?.email, memberProfile?.profile],
    queryFn: async () => {
      if (!user) return [];
      if (isSuperAdmin) {
        return base44.entities.Ticket.list('-created_date', 200);
      }
      // SIFOR et CET : uniquement leurs propres tickets
      if (isSIFOR || isCET) {
        return base44.entities.Ticket.filter({ author_email: user.email }, '-created_date', 200);
      }
      // Chef de projet : tous les tickets de l'entreprise
      if (isChefDeProjet && memberProfile?.company_id) {
        return base44.entities.Ticket.filter({ company_id: memberProfile.company_id }, '-created_date', 200);
      }
      return [];
    },
    enabled: !!user,
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['dashboard-companies'],
    queryFn: () => base44.entities.Company.list(),
    enabled: isSuperAdmin,
  });

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 w-48 bg-muted rounded" />
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => <div key={i} className="h-28 bg-muted rounded-lg" />)}
          </div>
        </div>
      </div>
    );
  }

  const openCount = allTickets.filter(t => t.status === 'ouvert').length;
  const inProgressCount = allTickets.filter(t => t.status === 'en_cours').length;
  const resolvedCount = allTickets.filter(t => ['resolu', 'cloture'].includes(t.status)).length;
  const criticalCount = allTickets.filter(t => t.priority === 'critique' && !['resolu', 'cloture', 'abandonne'].includes(t.status)).length;

  const stats = [
    { title: 'Total tickets', value: allTickets.length, icon: Ticket, gradient: 'bg-gradient-to-br from-[#7B1A4A] to-[#C2185B] text-white' },
    { title: 'Ouverts', value: openCount, icon: Clock, gradient: 'bg-gradient-to-br from-[#9C1E6A] to-[#E91E8C] text-white' },
    { title: 'Critiques actifs', value: criticalCount, icon: AlertTriangle, gradient: 'bg-gradient-to-br from-[#B03A2E] to-[#E74C3C] text-white' },
    { title: 'Résolus', value: resolvedCount, icon: CheckCircle2, gradient: 'bg-gradient-to-br from-[#1A7A5A] to-[#27AE60] text-white' },
  ];

  const criticalTickets = allTickets.filter(t => t.priority === 'critique' && !['resolu', 'cloture', 'abandonne'].includes(t.status));

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader
        title={`Bonjour, ${user?.full_name?.split(' ')[0] || 'utilisateur'}`}
        description={isSuperAdmin ? 'Vue globale de tous les tickets' : 'Résumé de vos tickets'}
      >
        <Link to="/tickets">
          <button className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary/90 transition-colors">
            <Ticket className="w-4 h-4" /> Voir les tickets
          </button>
        </Link>
      </PageHeader>

      <div className="space-y-6">
        <StatsGrid stats={stats} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <StatusDonut tickets={allTickets} />
          <TicketsTrend tickets={allTickets} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <RecentActivity tickets={allTickets} />

          {/* Tickets critiques */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-destructive" />
                Tickets critiques
              </CardTitle>
            </CardHeader>
            <CardContent>
              {criticalTickets.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">Aucun ticket critique actif</p>
              ) : (
                <div className="space-y-2">
                  {criticalTickets.slice(0, 6).map(t => (
                    <Link
                      key={t.id}
                      to={`/tickets/${t.id}`}
                      className="flex items-center justify-between p-2.5 rounded-lg hover:bg-destructive/5 transition-colors group"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate group-hover:text-destructive transition-colors">{t.title}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{t.ticket_id} · {t.company_name}</p>
                      </div>
                      <StatusBadge status={t.status} size="sm" />
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}