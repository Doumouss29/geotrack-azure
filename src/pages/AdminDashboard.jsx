import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/shared/PageHeader';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ShieldCheck, Users, Ticket, Plus, Search, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { STATUS_CONFIG } from '@/lib/constants';
import { useToast } from '@/components/ui/use-toast';

const ROLE_COLORS = {
  super_admin: 'bg-red-100 text-red-700',
  admin: 'bg-orange-100 text-orange-700',
  utilisateur: 'bg-gray-100 text-gray-600',
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [ticketSearch, setTicketSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [inviteDialog, setInviteDialog] = useState(false);
  const [inviteForm, setInviteForm] = useState({ email: '', role: 'super_admin' });

  const { data: users = [], isLoading: loadingUsers } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
  });

  const { data: tickets = [], isLoading: loadingTickets } = useQuery({
    queryKey: ['admin-tickets'],
    queryFn: () => base44.entities.Ticket.list('-created_date', 500),
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['companies'],
    queryFn: () => base44.entities.Company.list(),
  });

  const inviteMutation = useMutation({
    mutationFn: async () => {
      await base44.users.inviteUser(inviteForm.email, 'admin');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setInviteDialog(false);
      setInviteForm({ email: '', role: 'super_admin' });
      toast({ title: 'Invitation envoyée', description: `${inviteForm.email} a été invité comme administrateur.` });
    },
    onError: (err) => {
      toast({ title: 'Erreur', description: err?.message || "L'invitation a échoué. Vérifiez l'email saisi.", variant: 'destructive' });
    },
  });

  const admins = users.filter(u => u.role === 'super_admin' || u.role === 'admin');
  const filteredAdmins = admins.filter(u => {
    if (!search) return true;
    const s = search.toLowerCase();
    return u.full_name?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s);
  });

  const filteredTickets = tickets.filter(t => {
    const matchStatus = statusFilter === 'all' || t.status === statusFilter;
    const matchSearch = !ticketSearch || t.title?.toLowerCase().includes(ticketSearch.toLowerCase()) || t.ticket_id?.toLowerCase().includes(ticketSearch.toLowerCase()) || t.company_name?.toLowerCase().includes(ticketSearch.toLowerCase());
    return matchStatus && matchSearch;
  });

  const stats = {
    total: tickets.length,
    open: tickets.filter(t => t.status === 'ouvert').length,
    inProgress: tickets.filter(t => t.status === 'en_cours').length,
    resolved: tickets.filter(t => ['resolu', 'cloture'].includes(t.status)).length,
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
      <PageHeader title="Administration" description="Gestion des administrateurs et supervision des tickets">
        <Button onClick={() => setInviteDialog(true)} className="gap-2">
          <Plus className="w-4 h-4" /> Ajouter un admin
        </Button>
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total tickets', value: stats.total, color: 'text-foreground' },
          { label: 'Ouverts', value: stats.open, color: 'text-blue-600' },
          { label: 'En cours', value: stats.inProgress, color: 'text-orange-600' },
          { label: 'Résolus / Clôturés', value: stats.resolved, color: 'text-emerald-600' },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="p-4">
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="tickets">
        <TabsList className="mb-4">
          <TabsTrigger value="tickets" className="gap-2"><Ticket className="w-4 h-4" /> Tous les tickets</TabsTrigger>
          <TabsTrigger value="admins" className="gap-2"><ShieldCheck className="w-4 h-4" /> Administrateurs</TabsTrigger>
        </TabsList>

        {/* Tickets tab */}
        <TabsContent value="tickets">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Rechercher ticket, entreprise..." value={ticketSearch} onChange={(e) => setTicketSearch(e.target.value)} className="pl-9 bg-card" />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-44 bg-card">
                <SelectValue placeholder="Tous statuts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les statuts</SelectItem>
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-xs font-semibold uppercase">ID</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Titre</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Entreprise</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Statut</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Priorité</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Créé par</TableHead>
                  <TableHead className="text-xs font-semibold uppercase w-10"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingTickets ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-sm">Chargement...</TableCell></TableRow>
                ) : filteredTickets.length === 0 ? (
                  <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground text-sm">Aucun ticket trouvé</TableCell></TableRow>
                ) : filteredTickets.map(t => (
                  <TableRow key={t.id} className="hover:bg-muted/20 cursor-pointer" onClick={() => navigate(`/tickets/${t.id}`)}>
                    <TableCell className="font-mono text-xs text-muted-foreground">{t.ticket_id}</TableCell>
                    <TableCell className="text-sm font-medium max-w-[240px] truncate">{t.title}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{t.company_name || '—'}</TableCell>
                    <TableCell><StatusBadge status={t.status} /></TableCell>
                    <TableCell><PriorityBadge priority={t.priority} /></TableCell>
                    <TableCell className="text-xs text-muted-foreground">{t.author_name || '—'}</TableCell>
                    <TableCell>
                      <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        {/* Admins tab */}
        <TabsContent value="admins">
          <div className="mb-4 relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Rechercher un admin..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-card" />
          </div>

          <Card>
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-xs font-semibold uppercase">Nom</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Email</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Rôle</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingUsers ? (
                  <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-sm">Chargement...</TableCell></TableRow>
                ) : filteredAdmins.length === 0 ? (
                  <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-sm">Aucun administrateur</TableCell></TableRow>
                ) : filteredAdmins.map(u => (
                  <TableRow key={u.id} className="hover:bg-muted/20">
                    <TableCell className="text-sm font-medium">{u.full_name || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{u.email}</TableCell>
                    <TableCell>
                      <Badge className={`${ROLE_COLORS[u.role] || ROLE_COLORS.utilisateur} text-[10px]`}>
                        {u.role === 'super_admin' ? 'Super Admin' : 'Admin'}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Invite admin dialog */}
      <Dialog open={inviteDialog} onOpenChange={setInviteDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" /> Ajouter un administrateur
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Email *</Label>
              <Input
                value={inviteForm.email}
                onChange={(e) => setInviteForm(f => ({ ...f, email: e.target.value }))}
                placeholder="admin@exemple.fr"
                className="mt-1"
                type="email"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              La personne recevra une invitation par email et aura les droits d'administration.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteDialog(false)}>Annuler</Button>
            <Button onClick={() => inviteMutation.mutate()} disabled={!inviteForm.email || inviteMutation.isPending}>
              Envoyer l'invitation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}