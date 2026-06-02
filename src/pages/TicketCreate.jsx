import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import PageHeader from '@/components/shared/PageHeader';
import FileUpload from '@/components/tickets/FileUpload';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const CATEGORIES = ['Collecte QField', 'Plugin Traitement', 'Plugin CartoFlow', 'Plugin Shapify'];
import { TYPE_CONFIG, PRIORITY_CONFIG } from '@/lib/constants';
import { ArrowLeft, Send } from 'lucide-react';

export default function TicketCreate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, isSuperAdmin, memberProfile } = useCurrentUser();

  const [form, setForm] = useState({
    title: '',
    type: 'anomalie',
    category: '',
    priority: 'normale',
    description: '',
    company_id: '',
    attachments: [],
  });

  const { data: companies = [] } = useQuery({
    queryKey: ['companies'],
    queryFn: () => base44.entities.Company.list(),
    enabled: isSuperAdmin,
  });

  // Set company_id from memberProfile (SIFOR, CET, Chef de projet) or user.company_id
  useEffect(() => {
    const companyId = memberProfile?.company_id || user?.company_id || '';
    if (companyId && !form.company_id) {
      setForm(f => ({ ...f, company_id: companyId }));
    }
  }, [user, memberProfile]);

  const createMutation = useMutation({
    mutationFn: async (data) => {
      // Get company info
      const allCompanies = isSuperAdmin ? companies : await base44.entities.Company.filter({ });
      const company = allCompanies.find(c => c.id === data.company_id);
      if (!company) throw new Error('Entreprise non trouvée');

      // Increment ticket counter
      const newCounter = (company.ticket_counter || 0) + 1;
      await base44.entities.Company.update(company.id, { ticket_counter: newCounter });

      const year = new Date().getFullYear();
      const ticketId = `GT-${company.code}-${year}-${String(newCounter).padStart(4, '0')}`;

      const ticket = await base44.entities.Ticket.create({
        ...data,
        ticket_id: ticketId,
        company_name: company.name,
        company_code: company.code,
        author_email: user.email,
        author_name: user.full_name,
        status: 'ouvert',
        last_activity: new Date().toISOString(),
        comment_count: 0,
        status_history: [{
          from_status: null,
          to_status: 'ouvert',
          changed_by: user.email,
          changed_by_name: user.full_name,
          changed_at: new Date().toISOString(),
          comment: 'Ticket créé',
        }],
      });

      return ticket;
    },
    onSuccess: async (ticket) => {
      queryClient.invalidateQueries({ queryKey: ['tickets'] });
      // Notify all admins by email
      try {
        await base44.functions.invoke('notifyAdminsNewTicket', {
          ticket_id: ticket.ticket_id,
          ticket_title: ticket.title,
          ticket_type: ticket.type,
          ticket_priority: ticket.priority,
          company_name: ticket.company_name,
          author_name: ticket.author_name,
          ticket_db_id: ticket.id,
        });
      } catch (e) {
        // Silent fail — ticket is created, email is best-effort
      }
      navigate(`/tickets/${ticket.id}`);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category || !form.company_id) return;
    createMutation.mutate(form);
  };

  const update = (key, value) => setForm(f => ({ ...f, [key]: value }));

  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <PageHeader title="Nouveau ticket" description="Créez un ticket pour signaler une anomalie ou une demande">
        <Button variant="outline" onClick={() => navigate(-1)} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Retour
        </Button>
      </PageHeader>

      <form onSubmit={handleSubmit}>
        <Card>
          <CardContent className="p-6 space-y-6">
            {/* Title */}
            <div>
              <Label className="text-sm font-medium">Titre *</Label>
              <Input
                value={form.title}
                onChange={(e) => update('title', e.target.value)}
                placeholder="Titre court et explicite"
                className="mt-1.5"
                required
              />
            </div>

            {/* Type + Priority + Category */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium">Type *</Label>
                <Select value={form.type} onValueChange={(v) => update('type', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(TYPE_CONFIG).map(([key, cfg]) => (
                      <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Priorité *</Label>
                <Select value={form.priority} onValueChange={(v) => update('priority', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(PRIORITY_CONFIG).map(([key, cfg]) => (
                      <SelectItem key={key} value={key}>{cfg.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium">Catégorie *</Label>
                <Select value={form.category} onValueChange={(v) => update('category', v)} required>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Company (super admin only) */}
            {isSuperAdmin && (
              <div>
                <Label className="text-sm font-medium">Entreprise *</Label>
                <Select value={form.company_id} onValueChange={(v) => update('company_id', v)}>
                  <SelectTrigger className="mt-1.5"><SelectValue placeholder="Sélectionner" /></SelectTrigger>
                  <SelectContent>
                    {companies.filter(c => c.status === 'active').map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* Description */}
            <div>
              <Label className="text-sm font-medium">Description *</Label>
              <Textarea
                value={form.description}
                onChange={(e) => update('description', e.target.value)}
                placeholder="Décrivez le problème ou la demande en détail..."
                rows={6}
                className="mt-1.5"
                required
              />
            </div>

            {/* File upload */}
            <div>
              <Label className="text-sm font-medium">Pièces jointes</Label>
              <div className="mt-1.5">
                <FileUpload
                  files={form.attachments}
                  onChange={(files) => update('attachments', files)}
                />
              </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end pt-2">
              <Button type="submit" disabled={createMutation.isPending} className="gap-2 px-6">
                <Send className="w-4 h-4" />
                {createMutation.isPending ? 'Création...' : 'Créer le ticket'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}