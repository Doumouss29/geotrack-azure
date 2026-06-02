import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import CompanyMembersPanel from '@/components/companies/CompanyMembersPanel';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Building2, Plus, Pencil, Users, Ticket, Trash2 } from 'lucide-react';

const STATUS_LABELS = { active: 'Active', suspendue: 'Suspendue', archivee: 'Archivée' };
const STATUS_COLORS = { active: 'bg-emerald-100 text-emerald-700', suspendue: 'bg-yellow-100 text-yellow-700', archivee: 'bg-gray-100 text-gray-500' };

export default function Companies() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '', referent_name: '', referent_email: '', status: 'active' });
  const [membersCompany, setMembersCompany] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: companies = [], isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: () => base44.entities.Company.list('-created_date'),
  });

  const { data: tickets = [] } = useQuery({
    queryKey: ['all-tickets-count'],
    queryFn: () => base44.entities.Ticket.list('-created_date', 500),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        await base44.entities.Company.update(editing.id, form);
      } else {
        await base44.entities.Company.create({ ...form, ticket_counter: 0 });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      setDialogOpen(false);
      setEditing(null);
    },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', code: '', description: '', referent_name: '', referent_email: '', status: 'active' });
    setDialogOpen(true);
  };

  const openEdit = (company) => {
    setEditing(company);
    setForm({
      name: company.name, code: company.code, description: company.description || '',
      referent_name: company.referent_name || '', referent_email: company.referent_email || '', status: company.status || 'active',
    });
    setDialogOpen(true);
  };

  const deleteMutation = useMutation({
    mutationFn: async (company) => {
      await base44.entities.Company.delete(company.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] });
      setDeleteTarget(null);
    },
  });

  const update = (key, value) => setForm(f => ({ ...f, [key]: value }));

  const getCompanyTicketCount = (companyId) => tickets.filter(t => t.company_id === companyId).length;

  if (isLoading) {
    return <div className="p-8"><div className="animate-pulse h-96 bg-muted rounded-xl" /></div>;
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1200px] mx-auto">
      <PageHeader title="Entreprises" description="Gestion des entreprises clientes">
        <Button onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" /> Nouvelle entreprise</Button>
      </PageHeader>

      {companies.length === 0 ? (
        <EmptyState icon={Building2} title="Aucune entreprise" description="Créez votre première entreprise pour commencer">
          <Button onClick={openCreate} className="gap-2"><Plus className="w-4 h-4" /> Créer une entreprise</Button>
        </EmptyState>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {companies.map(company => (
            <Card key={company.id} className="group hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                      {company.code?.slice(0, 2)}
                    </div>
                    <div>
                      <h3 className="font-semibold text-sm">{company.name}</h3>
                      <span className="font-mono text-[10px] text-muted-foreground">{company.code}</span>
                    </div>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); setMembersCompany(company); }}>
                      <Users className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); openEdit(company); }}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); setDeleteTarget(company); }}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
                {company.description && (
                  <p className="text-xs text-muted-foreground mb-3 line-clamp-2">{company.description}</p>
                )}
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <Badge className={`${STATUS_COLORS[company.status] || STATUS_COLORS.active} text-[10px]`}>
                    {STATUS_LABELS[company.status] || 'Active'}
                  </Badge>
                  <span className="flex items-center gap-1"><Ticket className="w-3 h-3" /> {getCompanyTicketCount(company.id)}</span>
                </div>
                {company.referent_name && (
                  <p className="text-[11px] text-muted-foreground mt-2">Réf: {company.referent_name}</p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Members side panel */}
      <Sheet open={!!membersCompany} onOpenChange={(open) => { if (!open) setMembersCompany(null); }}>
        <SheetContent side="right" className="w-full sm:w-[480px] p-0">
          {membersCompany && <CompanyMembersPanel company={membersCompany} onClose={() => setMembersCompany(null)} />}
        </SheetContent>
      </Sheet>

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l'entreprise ?</AlertDialogTitle>
            <AlertDialogDescription>
              L'entreprise <strong>{deleteTarget?.name}</strong> sera définitivement supprimée. Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteMutation.mutate(deleteTarget)}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier l\'entreprise' : 'Nouvelle entreprise'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Nom *</Label><Input value={form.name} onChange={(e) => update('name', e.target.value)} className="mt-1" /></div>
              <div><Label>Code *</Label><Input value={form.code} onChange={(e) => update('code', e.target.value.toUpperCase())} className="mt-1" placeholder="GEOMAP" /></div>
            </div>
            <div><Label>Description</Label><Textarea value={form.description} onChange={(e) => update('description', e.target.value)} className="mt-1" rows={2} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Nom du référent</Label><Input value={form.referent_name} onChange={(e) => update('referent_name', e.target.value)} className="mt-1" /></div>
              <div><Label>Email du référent</Label><Input value={form.referent_email} onChange={(e) => update('referent_email', e.target.value)} className="mt-1" /></div>
            </div>
            <div>
              <Label>Statut</Label>
              <Select value={form.status} onValueChange={(v) => update('status', v)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="suspendue">Suspendue</SelectItem>
                  <SelectItem value="archivee">Archivée</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Annuler</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.name || !form.code || saveMutation.isPending}>
              {editing ? 'Enregistrer' : 'Créer'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}