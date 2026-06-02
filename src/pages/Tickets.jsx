import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/shared/PageHeader';
import TicketFilters from '@/components/tickets/TicketFilters';
import TicketTable from '@/components/tickets/TicketTable';
import EmptyState from '@/components/shared/EmptyState';
import { Button } from '@/components/ui/button';
import { Plus, Ticket } from 'lucide-react';

export default function Tickets() {
  const { user, isSuperAdmin, memberProfile, isChefDeProjet, isSIFOR, isCET } = useCurrentUser();
  const [filters, setFilters] = useState({
    search: '', status: 'all', type: 'all', priority: 'all', company: 'all',
  });

  const { data: allCompanyMembers = [] } = useQuery({
    queryKey: ['company-members', memberProfile?.company_id],
    queryFn: () => base44.entities.CompanyMember.filter({ company_id: memberProfile.company_id }),
    enabled: isChefDeProjet && !!memberProfile?.company_id,
  });

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ['tickets', user?.email, memberProfile?.profile],
    queryFn: async () => {
      if (isSuperAdmin) {
        return base44.entities.Ticket.list('-created_date', 500);
      }
      // SIFOR et CET : uniquement leurs propres tickets
      if (isSIFOR || isCET) {
        return base44.entities.Ticket.filter({ author_email: user.email }, '-created_date', 500);
      }
      // Chef de projet : tous les tickets de l'entreprise
      if (isChefDeProjet && memberProfile?.company_id) {
        return base44.entities.Ticket.filter({ company_id: memberProfile.company_id }, '-created_date', 500);
      }
      // Fallback : tickets de l'entreprise via company_id du User
      if (user?.company_id) {
        return base44.entities.Ticket.filter({ company_id: user.company_id }, '-created_date', 500);
      }
      return [];
    },
    enabled: !!user,
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['companies'],
    queryFn: () => base44.entities.Company.list(),
    enabled: isSuperAdmin,
  });

  const filtered = useMemo(() => {
    return tickets.filter(t => {
      if (filters.search) {
        const search = filters.search.toLowerCase();
        if (!t.title?.toLowerCase().includes(search) &&
            !t.description?.toLowerCase().includes(search) &&
            !t.ticket_id?.toLowerCase().includes(search)) return false;
      }
      if (filters.status !== 'all' && t.status !== filters.status) return false;
      if (filters.type !== 'all' && t.type !== filters.type) return false;
      if (filters.priority !== 'all' && t.priority !== filters.priority) return false;
      if (filters.company !== 'all' && t.company_id !== filters.company) return false;
      return true;
    });
  }, [tickets, filters]);

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-32 bg-muted rounded" />
          <div className="h-12 bg-muted rounded-lg" />
          <div className="h-96 bg-muted rounded-lg" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Tickets" description={`${filtered.length} ticket${filtered.length > 1 ? 's' : ''}`}>
        <Link to="/tickets/new">
          <Button className="gap-2">
            <Plus className="w-4 h-4" /> Nouveau ticket
          </Button>
        </Link>
      </PageHeader>

      <TicketFilters
        filters={filters}
        onChange={setFilters}
        companies={companies}
        showCompanyFilter={isSuperAdmin}
      />

      {filtered.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="Aucun ticket trouvé"
          description="Créez votre premier ticket ou modifiez vos filtres."
        >
          <Link to="/tickets/new">
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Créer un ticket
            </Button>
          </Link>
        </EmptyState>
      ) : (
        <TicketTable tickets={filtered} showCompany={isSuperAdmin} />
      )}
    </div>
  );
}