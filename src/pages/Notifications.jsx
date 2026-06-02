import React from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import PageHeader from '@/components/shared/PageHeader';
import EmptyState from '@/components/shared/EmptyState';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { Bell, Check, MessageSquare, ArrowRight, AtSign, UserCheck } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const TYPE_ICONS = {
  new_comment: MessageSquare,
  status_change: ArrowRight,
  assignment: UserCheck,
  mention: AtSign,
};

export default function Notifications() {
  const { user } = useCurrentUser();
  const queryClient = useQueryClient();

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => base44.entities.Notification.filter({ user_email: user?.email }, '-created_date', 100),
    enabled: !!user?.email,
  });

  const markRead = useMutation({
    mutationFn: async (id) => {
      await base44.entities.Notification.update(id, { is_read: true });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifs-count'] });
    },
  });

  const markAllRead = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter(n => !n.is_read);
      for (const n of unread) {
        await base44.entities.Notification.update(n.id, { is_read: true });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['unread-notifs-count'] });
    },
  });

  const unreadCount = notifications.filter(n => !n.is_read).length;

  if (isLoading) {
    return <div className="p-8"><div className="animate-pulse h-96 bg-muted rounded-xl" /></div>;
  }

  return (
    <div className="p-6 lg:p-8 max-w-3xl mx-auto">
      <PageHeader title="Notifications" description={`${unreadCount} non lue${unreadCount > 1 ? 's' : ''}`}>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={() => markAllRead.mutate()} className="gap-2">
            <Check className="w-4 h-4" /> Tout marquer comme lu
          </Button>
        )}
      </PageHeader>

      {notifications.length === 0 ? (
        <EmptyState icon={Bell} title="Aucune notification" description="Vous serez notifié lors d'activités sur vos tickets" />
      ) : (
        <div className="space-y-2">
          {notifications.map(notif => {
            const Icon = TYPE_ICONS[notif.type] || Bell;
            return (
              <Card
                key={notif.id}
                className={`transition-colors ${!notif.is_read ? 'bg-primary/[0.03] border-primary/20' : ''}`}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      !notif.is_read ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                    }`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className={`text-sm ${!notif.is_read ? 'font-semibold' : ''}`}>{notif.title}</p>
                        {!notif.is_read && <span className="w-2 h-2 bg-primary rounded-full flex-shrink-0" />}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{notif.message}</p>
                      <div className="flex items-center gap-3 mt-2">
                        <span className="text-[10px] text-muted-foreground">
                          {format(new Date(notif.created_date), 'dd MMM à HH:mm', { locale: fr })}
                        </span>
                        {notif.ticket_id && (
                          <Link to={`/tickets/${notif.ticket_id}`} className="text-[10px] text-primary hover:underline">
                            Voir le ticket →
                          </Link>
                        )}
                        {!notif.is_read && (
                          <button
                            onClick={() => markRead.mutate(notif.id)}
                            className="text-[10px] text-muted-foreground hover:text-primary"
                          >
                            Marquer comme lu
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}