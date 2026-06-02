import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/shared/PageHeader';
import UserAvatar from '@/components/shared/UserAvatar';
import EmptyState from '@/components/shared/EmptyState';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Users, Plus, Pencil, Search, Trash2, Clock, CheckCircle, XCircle, Mail } from 'lucide-react';
import { USER_PROFILES, PROFILE_COLORS } from '@/lib/constants';
import { useToast } from '@/components/ui/use-toast';

const ROLE_COLORS = {
  admin: 'bg-red-100 text-red-700',
  'Chef de projet': 'bg-purple-100 text-purple-700',
  'SIFOR': 'bg-blue-100 text-blue-700',
  'CET': 'bg-green-100 text-green-700',
};

// Profil affiché
function getRoleLabel(u) {
  return u.role || '—';
}

const ALL_ROLES = [
  { value: 'admin', label: 'Admin' },
  { value: 'Chef de projet', label: 'Chef de projet' },
  { value: 'SIFOR', label: 'SIFOR' },
  { value: 'CET', label: 'CET' },
];

const INVITE_TYPES = ALL_ROLES;

const EMPTY_INVITE = { email: '', first_name: '', last_name: '', type: '', company_id: '' };

const PENDING_STATUS = {
  en_attente: { label: 'En attente', icon: Clock, color: 'bg-yellow-100 text-yellow-700' },
  valide: { label: 'Validé', icon: CheckCircle, color: 'bg-green-100 text-green-700' },
  refuse: { label: 'Refusé', icon: XCircle, color: 'bg-red-100 text-red-700' },
};

export default function UsersManagement() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [editDialog, setEditDialog] = useState(null);
  const [inviteDialog, setInviteDialog] = useState(false);
  const [inviteForm, setInviteForm] = useState(EMPTY_INVITE);
  const [editForm, setEditForm] = useState({ role: '', company_id: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['companies'],
    queryFn: () => base44.entities.Company.list(),
  });

  const { data: members = [] } = useQuery({
    queryKey: ['all-company-members'],
    queryFn: () => base44.entities.CompanyMember.list(),
  });

  const { data: pendingUsers = [] } = useQuery({
    queryKey: ['pending-users'],
    queryFn: () => base44.entities.PendingUser.list('-created_date', 200),
  });

  const deleteUser = useMutation({
    mutationFn: async (u) => {
      await base44.entities.User.delete(u.id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setDeleteTarget(null);
    },
  });

  const updateUser = useMutation({
    mutationFn: async () => {
      await base44.entities.User.update(editDialog.id, editForm);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      setEditDialog(null);
    },
  });

  const inviteUser = useMutation({
    mutationFn: async () => {
      const company = companies.find(c => c.id === inviteForm.company_id);
      // Créer une invitation en attente (sans envoyer l'email de plateforme)
      await base44.entities.PendingUser.create({
        email: inviteForm.email,
        first_name: inviteForm.first_name || '',
        last_name: inviteForm.last_name || '',
        type: inviteForm.type,
        company_id: inviteForm.company_id || '',
        company_name: company?.name || '',
        status: 'en_attente',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pending-users'] });
      setInviteDialog(false);
      setInviteForm(EMPTY_INVITE);
      toast({ title: 'Invitation créée', description: `${inviteForm.email} est en attente de validation.` });
    },
  });

  const validateInvite = useMutation({
    mutationFn: async (pending) => {
      const isAdmin = pending.type === 'admin';
      // Envoyer l'invitation plateforme
      await base44.users.inviteUser(pending.email, 'user');
      // Si profil entreprise, créer le CompanyMember
      if (!isAdmin && pending.company_id) {
        await base44.entities.CompanyMember.create({
          company_id: pending.company_id,
          company_name: pending.company_name || '',
          full_name: [pending.first_name, pending.last_name].filter(Boolean).join(' ') || pending.email.split('@')[0],
          email: pending.email,
          profile: pending.type,
          is_active: true,
        });
      }
      await base44.entities.PendingUser.update(pending.id, { status: 'valide' });
    },
    onSuccess: (_, pending) => {
      queryClient.invalidateQueries({ queryKey: ['pending-users'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['all-company-members'] });
      toast({ title: 'Invitation validée', description: `L'email d'invitation a été envoyé à ${pending.email}.` });
    },
  });

  const refuseInvite = useMutation({
    mutationFn: async (pending) => {
      await base44.entities.PendingUser.update(pending.id, { status: 'refuse' });
    },
    onSuccess: (_, pending) => {
      queryClient.invalidateQueries({ queryKey: ['pending-users'] });
      toast({ title: 'Invitation refusée', description: `${pending.email} a été refusé.`, variant: 'destructive' });
    },
  });

  const openEdit = (u) => {
    setEditDialog(u);
    setEditForm({ role: u.role || 'user', company_id: u.company_id || '', first_name: u.first_name || '', last_name: u.last_name || '' });
  };

  const filtered = users.filter(u => {
    if (!search) return true;
    const s = search.toLowerCase();
    return u.full_name?.toLowerCase().includes(s) || u.email?.toLowerCase().includes(s);
  });

  // Trouver le profil d'un user dans CompanyMember
  const getMemberProfile = (email) => {
    const m = members.find(m => m.email === email);
    return m ? { profile: m.profile, company_name: m.company_name } : null;
  };

  const isCompanyProfile = inviteForm.type && inviteForm.type !== 'admin';

  return (
    <div className="p-4 lg:p-8 max-w-[1200px] mx-auto">
      <PageHeader title="Utilisateurs" description={`${users.length} utilisateur${users.length > 1 ? 's' : ''}`}>
        <Button onClick={() => setInviteDialog(true)} className="gap-2"><Plus className="w-4 h-4" /> Inviter</Button>
      </PageHeader>

      <div className="mb-4 relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Rechercher..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9 bg-card" />
      </div>

      {isLoading ? (
        <div className="animate-pulse h-96 bg-muted rounded-xl" />
      ) : filtered.length === 0 ? (
        <EmptyState icon={Users} title="Aucun utilisateur" description="Invitez des utilisateurs pour commencer" />
      ) : (
        <Card className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30">
                <TableHead className="text-xs font-semibold uppercase">Nom</TableHead>
                <TableHead className="text-xs font-semibold uppercase hidden sm:table-cell">Prénom</TableHead>
                <TableHead className="text-xs font-semibold uppercase hidden md:table-cell">Email</TableHead>
                <TableHead className="text-xs font-semibold uppercase">Rôle</TableHead>
                <TableHead className="text-xs font-semibold uppercase hidden sm:table-cell">Entreprise</TableHead>
                <TableHead className="text-xs font-semibold uppercase w-12"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map(u => {
                const memberInfo = getMemberProfile(u.email);
                const company = companies.find(c => c.id === u.company_id) || (memberInfo ? { name: memberInfo.company_name } : null);
                const isAdmin = u.role === 'admin' || u.role === 'super_admin';
                return (
                  <TableRow key={u.id} className="hover:bg-muted/20">
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <UserAvatar name={u.full_name} size="sm" />
                        <span className="text-sm font-medium">{u.last_name || u.full_name?.split(' ').slice(-1)[0] || '—'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden sm:table-cell">{u.first_name || u.full_name?.split(' ')[0] || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell">{u.email}</TableCell>
                    <TableCell>
                      <Badge className={`${ROLE_COLORS[u.role] || 'bg-gray-100 text-gray-600'} text-[10px]`}>{getRoleLabel(u)}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden sm:table-cell">{company?.name || '—'}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(u)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => setDeleteTarget(u)}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Section invitations en attente */}
      {pendingUsers.filter(p => p.status === 'en_attente').length > 0 && (
        <div className="mb-6">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4 text-yellow-500" />
            Invitations en attente ({pendingUsers.filter(p => p.status === 'en_attente').length})
          </h2>
          <Card className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/30">
                  <TableHead className="text-xs font-semibold uppercase">Nom</TableHead>
                  <TableHead className="text-xs font-semibold uppercase hidden sm:table-cell">Prénom</TableHead>
                  <TableHead className="text-xs font-semibold uppercase hidden md:table-cell">Email</TableHead>
                  <TableHead className="text-xs font-semibold uppercase">Profil</TableHead>
                  <TableHead className="text-xs font-semibold uppercase hidden sm:table-cell">Entreprise</TableHead>
                  <TableHead className="text-xs font-semibold uppercase w-32">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingUsers.filter(p => p.status === 'en_attente').map(p => (
                  <TableRow key={p.id} className="hover:bg-muted/20">
                    <TableCell className="text-sm font-medium">{p.last_name || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden sm:table-cell">{p.first_name || '—'}</TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                      <span className="flex items-center gap-1.5"><Mail className="w-3.5 h-3.5 text-muted-foreground/60" />{p.email}</span>
                    </TableCell>
                    <TableCell>
                      <Badge className="bg-yellow-100 text-yellow-700 text-[10px]">{p.type}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground hidden sm:table-cell">{p.company_name || '—'}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        <Button size="sm" className="h-7 text-xs gap-1 bg-green-600 hover:bg-green-700" onClick={() => validateInvite.mutate(p)} disabled={validateInvite.isPending}>
                          <CheckCircle className="w-3.5 h-3.5" /><span className="hidden sm:inline">Valider</span>
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => refuseInvite.mutate(p)} disabled={refuseInvite.isPending}>
                          <XCircle className="w-3.5 h-3.5" /><span className="hidden sm:inline">Refuser</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </div>
      )}

      {/* Invite dialog */}
      <Dialog open={inviteDialog} onOpenChange={(o) => { setInviteDialog(o); if (!o) setInviteForm(EMPTY_INVITE); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Inviter un utilisateur</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Prénom</Label>
                <Input value={inviteForm.first_name} onChange={(e) => setInviteForm(f => ({ ...f, first_name: e.target.value }))} placeholder="Prénom" className="mt-1" />
              </div>
              <div>
                <Label>Nom</Label>
                <Input value={inviteForm.last_name} onChange={(e) => setInviteForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Nom" className="mt-1" />
              </div>
            </div>
            <div>
              <Label>Email *</Label>
              <Input
                value={inviteForm.email}
                onChange={(e) => setInviteForm(f => ({ ...f, email: e.target.value }))}
                placeholder="email@exemple.fr"
                className="mt-1"
                type="email"
              />
            </div>
            <div>
              <Label>Profil *</Label>
              <Select value={inviteForm.type} onValueChange={(v) => setInviteForm(f => ({ ...f, type: v, company_id: v === 'admin' ? '' : f.company_id }))}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Choisir un profil" /></SelectTrigger>
                <SelectContent>
                  {INVITE_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {isCompanyProfile && (
              <div>
                <Label>Entreprise *</Label>
                <Select value={inviteForm.company_id} onValueChange={(v) => setInviteForm(f => ({ ...f, company_id: v }))}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Sélectionner une entreprise" /></SelectTrigger>
                  <SelectContent>
                    {companies.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {inviteForm.type === 'admin'
                ? 'Cet utilisateur aura accès à toutes les fonctionnalités.'
                : isCompanyProfile
                ? "Cet utilisateur sera lié à l'entreprise sélectionnée."
                : 'Sélectionnez un profil pour continuer.'}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setInviteDialog(false); setInviteForm(EMPTY_INVITE); }}>Annuler</Button>
            <Button
              onClick={() => inviteUser.mutate()}
              disabled={!inviteForm.email || !inviteForm.type || (isCompanyProfile && !inviteForm.company_id) || inviteUser.isPending}
            >
              Soumettre
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer l'utilisateur ?</AlertDialogTitle>
            <AlertDialogDescription>
              L'utilisateur <strong>{deleteTarget?.full_name || deleteTarget?.email}</strong> sera définitivement supprimé. Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteUser.mutate(deleteTarget)}>
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit dialog */}
      <Dialog open={!!editDialog} onOpenChange={() => setEditDialog(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Modifier {editDialog?.full_name || editDialog?.email}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Prénom</Label>
                <Input value={editForm.first_name} onChange={(e) => setEditForm(f => ({ ...f, first_name: e.target.value }))} placeholder="Prénom" className="mt-1" />
              </div>
              <div>
                <Label>Nom</Label>
                <Input value={editForm.last_name} onChange={(e) => setEditForm(f => ({ ...f, last_name: e.target.value }))} placeholder="Nom" className="mt-1" />
              </div>
            </div>
            <div>
              <Label>Rôle</Label>
              <Select value={editForm.role} onValueChange={(v) => setEditForm(f => ({ ...f, role: v }))}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Choisir un rôle" /></SelectTrigger>
                <SelectContent>
                  {ALL_ROLES.map(r => (
                    <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Entreprise</Label>
              <Select value={editForm.company_id} onValueChange={(v) => setEditForm(f => ({ ...f, company_id: v }))}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Aucune" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={null}>— Aucune —</SelectItem>
                  {companies.map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialog(null)}>Annuler</Button>
            <Button onClick={() => updateUser.mutate()} disabled={updateUser.isPending}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}