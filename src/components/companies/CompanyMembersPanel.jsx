import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { UserPlus, Trash2, Pencil, User } from 'lucide-react';
import { USER_PROFILES, PROFILE_COLORS } from '@/lib/constants';

const EMPTY_FORM = { full_name: '', email: '', phone: '', profile: '', is_active: true, send_invite: true };

export default function CompanyMembersPanel({ company, onClose }) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data: members = [], isLoading } = useQuery({
    queryKey: ['company-members', company.id],
    queryFn: () => base44.entities.CompanyMember.filter({ company_id: company.id }),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        await base44.entities.CompanyMember.update(editing.id, form);
      } else {
        // Envoyer l'invitation plateforme
        await base44.users.inviteUser(form.email, 'user');
        await base44.entities.CompanyMember.create({
          ...form,
          company_id: company.id,
          company_name: company.name,
        });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['company-members', company.id] });
      setDialog(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => base44.entities.CompanyMember.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['company-members', company.id] }),
  });

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setDialog(true); };
  const openEdit = (m) => { setEditing(m); setForm({ full_name: m.full_name, email: m.email, phone: m.phone || '', profile: m.profile, is_active: m.is_active ?? true }); setDialog(true); };
  const update = (k, v) => setForm(f => ({ ...f, [k]: v }));

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between p-5 border-b">
        <div>
          <h2 className="font-semibold text-base">{company.name}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{members.length} membre{members.length > 1 ? 's' : ''}</p>
        </div>
        <Button size="sm" onClick={openCreate} className="gap-1.5">
          <UserPlus className="w-3.5 h-3.5" /> Ajouter
        </Button>
      </div>

      {/* Members list */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {isLoading && <div className="animate-pulse h-20 bg-muted rounded-lg" />}
        {!isLoading && members.length === 0 && (
          <div className="text-center py-10 text-muted-foreground text-sm">
            <User className="w-8 h-8 mx-auto mb-2 opacity-30" />
            Aucun membre pour l'instant
          </div>
        )}
        {members.map(m => (
          <div key={m.id} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/20 transition-colors group">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                {m.full_name?.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium">{m.full_name}</p>
                <p className="text-[11px] text-muted-foreground">{m.email}{m.phone ? ` · ${m.phone}` : ''}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge className={`${PROFILE_COLORS[m.profile] || 'bg-gray-100 text-gray-600'} text-[10px]`}>
                {m.profile}
              </Badge>
              <div className="opacity-0 group-hover:opacity-100 flex gap-1">
                <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => openEdit(m)}>
                  <Pencil className="w-3 h-3" />
                </Button>
                <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={() => deleteMutation.mutate(m.id)}>
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialog} onOpenChange={setDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Modifier le membre' : 'Ajouter un membre'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <Label>Nom complet *</Label>
                <Input value={form.full_name} onChange={(e) => update('full_name', e.target.value)} className="mt-1" placeholder="Jean Dupont" />
              </div>
              <div className="col-span-2">
                <Label>Email *</Label>
                <Input value={form.email} onChange={(e) => update('email', e.target.value)} className="mt-1" type="email" placeholder="jean@exemple.fr" />
              </div>
              <div>
                <Label>Téléphone</Label>
                <Input value={form.phone} onChange={(e) => update('phone', e.target.value)} className="mt-1" placeholder="06 XX XX XX XX" />
              </div>
              <div>
                <Label>Profil *</Label>
                <Select value={form.profile} onValueChange={(v) => update('profile', v)}>
                  <SelectTrigger className="mt-1"><SelectValue placeholder="Choisir" /></SelectTrigger>
                  <SelectContent>
                    {USER_PROFILES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialog(false)}>Annuler</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.full_name || !form.email || !form.profile || saveMutation.isPending}>
              {editing ? 'Enregistrer' : 'Ajouter'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}