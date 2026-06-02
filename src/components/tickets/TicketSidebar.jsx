import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import TypeBadge from '@/components/shared/TypeBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import { STATUS_TRANSITIONS, STATUS_CONFIG, ENVIRONMENT_CONFIG } from '@/lib/constants';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { ArrowRight, Clock, User, Building2, Tag, Layers, Globe } from 'lucide-react';

export default function TicketSidebar({ ticket }) {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();
  const [statusDialog, setStatusDialog] = useState(null);
  const [statusComment, setStatusComment] = useState('');
  const [resumeDate, setResumeDate] = useState('');

  const allowedTransitions = STATUS_TRANSITIONS[ticket.status] || [];

  const changeStatus = useMutation({
    mutationFn: async (newStatus) => {
      const historyEntry = {
        from_status: ticket.status,
        to_status: newStatus,
        changed_by: user.email,
        changed_by_name: user.full_name,
        changed_at: new Date().toISOString(),
        comment: statusComment || `Statut changé de "${STATUS_CONFIG[ticket.status]?.label}" à "${STATUS_CONFIG[newStatus]?.label}"`,
      };

      const updateData = {
        status: newStatus,
        status_history: [...(ticket.status_history || []), historyEntry],
        last_activity: new Date().toISOString(),
      };

      if (newStatus === 'suspendu' && resumeDate) {
        updateData.suspend_reason = statusComment;
        updateData.resume_date = resumeDate;
      }

      await base44.entities.Ticket.update(ticket.id, updateData);

      // Add system comment
      await base44.entities.Comment.create({
        ticket_id: ticket.id,
        author_email: user.email,
        author_name: user.full_name,
        content: `Statut changé de "${STATUS_CONFIG[ticket.status]?.label}" à "${STATUS_CONFIG[newStatus]?.label}" par ${user.full_name}`,
        type: 'system',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      setStatusDialog(null);
      setStatusComment('');
      setResumeDate('');
    },
  });

  const handleStatusClick = (newStatus) => {
    if (newStatus === 'suspendu' || newStatus === 'abandonne') {
      setStatusDialog(newStatus);
    } else {
      changeStatus.mutate(newStatus);
    }
  };

  return (
    <div className="space-y-6">
      {/* Status */}
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Statut</p>
        <StatusBadge status={ticket.status} />
        {allowedTransitions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-3">
            {allowedTransitions.map(s => (
              <Button
                key={s}
                size="sm"
                variant="outline"
                className="text-xs h-7 gap-1"
                onClick={() => handleStatusClick(s)}
              >
                <ArrowRight className="w-3 h-3" />
                {STATUS_CONFIG[s]?.label}
              </Button>
            ))}
          </div>
        )}
      </div>

      {/* Metadata */}
      <div className="space-y-3">
        <MetaRow icon={Tag} label="Type"><TypeBadge type={ticket.type} /></MetaRow>
        <MetaRow icon={Layers} label="Priorité"><PriorityBadge priority={ticket.priority} /></MetaRow>
        {ticket.category && <MetaRow icon={Tag} label="Catégorie"><span className="text-sm">{ticket.category}</span></MetaRow>}
        <MetaRow icon={Building2} label="Entreprise"><span className="text-sm">{ticket.company_name}</span></MetaRow>
        <MetaRow icon={User} label="Auteur">
          <div className="flex items-center gap-2">
            <UserAvatar name={ticket.author_name} size="sm" />
            <span className="text-sm">{ticket.author_name}</span>
          </div>
        </MetaRow>
        {ticket.assigned_name && (
          <MetaRow icon={User} label="Assigné">
            <div className="flex items-center gap-2">
              <UserAvatar name={ticket.assigned_name} size="sm" />
              <span className="text-sm">{ticket.assigned_name}</span>
            </div>
          </MetaRow>
        )}
        {ticket.environment && (
          <MetaRow icon={Globe} label="Environnement">
            <span className={`text-xs px-2 py-0.5 rounded ${ENVIRONMENT_CONFIG[ticket.environment]?.color || ''}`}>
              {ENVIRONMENT_CONFIG[ticket.environment]?.label || ticket.environment}
            </span>
          </MetaRow>
        )}
        {ticket.version && <MetaRow icon={Tag} label="Version"><span className="text-sm font-mono">{ticket.version}</span></MetaRow>}
        <MetaRow icon={Clock} label="Créé le">
          <span className="text-sm">{format(new Date(ticket.created_date), 'dd MMM yyyy HH:mm', { locale: fr })}</span>
        </MetaRow>
      </div>

      {/* Status History */}
      {ticket.status_history?.length > 0 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Historique</p>
          <div className="space-y-2">
            {[...ticket.status_history].reverse().map((entry, i) => (
              <div key={i} className="flex items-start gap-2 text-xs">
                <div className="w-1.5 h-1.5 rounded-full bg-muted-foreground mt-1.5 flex-shrink-0" />
                <div>
                  <p className="text-foreground">
                    {entry.from_status ? `${STATUS_CONFIG[entry.from_status]?.label} → ` : ''}
                    {STATUS_CONFIG[entry.to_status]?.label}
                  </p>
                  <p className="text-muted-foreground">
                    {entry.changed_by_name} · {format(new Date(entry.changed_at), 'dd/MM/yy HH:mm', { locale: fr })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Status change dialog */}
      <Dialog open={!!statusDialog} onOpenChange={() => setStatusDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {statusDialog === 'suspendu' ? 'Suspendre le ticket' : 'Abandonner le ticket'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm font-medium mb-1.5">
                {statusDialog === 'suspendu' ? 'Raison de la suspension *' : 'Raison de l\'abandon *'}
              </p>
              <Textarea
                value={statusComment}
                onChange={(e) => setStatusComment(e.target.value)}
                placeholder="Expliquez la raison..."
                rows={3}
              />
            </div>
            {statusDialog === 'suspendu' && (
              <div>
                <p className="text-sm font-medium mb-1.5">Date de reprise prévue</p>
                <Input type="date" value={resumeDate} onChange={(e) => setResumeDate(e.target.value)} />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setStatusDialog(null)}>Annuler</Button>
            <Button
              onClick={() => changeStatus.mutate(statusDialog)}
              disabled={!statusComment.trim()}
              variant={statusDialog === 'abandonne' ? 'destructive' : 'default'}
            >
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MetaRow({ icon: Icon, label, children }) {
  return (
    <div className="flex items-start gap-3">
      <Icon className="w-4 h-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div className="flex-1">
        <p className="text-[11px] text-muted-foreground mb-0.5">{label}</p>
        {children}
      </div>
    </div>
  );
}