import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import CommentThread from '@/components/tickets/CommentThread';
import TicketSidebar from '@/components/tickets/TicketSidebar';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Paperclip, FileText, Image as ImageIcon, MapPin, FileSpreadsheet, Download } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

function getFileIcon(name) {
  const ext = name?.split('.').pop().toLowerCase() || '';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return ImageIcon;
  if (['geojson', 'kml', 'shp', 'gpkg'].includes(ext)) return MapPin;
  if (['xlsx', 'xls', 'csv'].includes(ext)) return FileSpreadsheet;
  return FileText;
}

export default function TicketDetail() {
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const ticketId = window.location.pathname.split('/tickets/')[1];

  const { data: ticket, isLoading } = useQuery({
    queryKey: ['ticket', ticketId],
    queryFn: async () => {
      const allTickets = await base44.entities.Ticket.list('-created_date', 500);
      return allTickets.find(t => t.id === ticketId) || null;
    },
    enabled: !!ticketId,
  });

  const { data: comments = [] } = useQuery({
    queryKey: ['comments', ticketId],
    queryFn: () => base44.entities.Comment.filter({ ticket_id: ticketId }, 'created_date', 200),
    enabled: !!ticketId,
  });

  if (isLoading || !ticket) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-64 bg-muted rounded" />
          <div className="h-96 bg-muted rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex items-start gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('/tickets')} className="mt-1">
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
              {ticket.ticket_id}
            </span>
          </div>
          <h1 className="text-xl font-bold text-foreground">{ticket.title}</h1>
          <p className="text-xs text-muted-foreground mt-1">
            Créé par {ticket.author_name} le {format(new Date(ticket.created_date), 'dd MMMM yyyy à HH:mm', { locale: fr })}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Content + Comments */}
        <div className="lg:col-span-2 space-y-6">
          {/* Description */}
          <Card>
            <CardContent className="p-6">
              <h3 className="text-sm font-semibold text-foreground mb-3">Description</h3>
              <div
                className="prose prose-sm max-w-none text-foreground/80"
                dangerouslySetInnerHTML={{ __html: ticket.description }}
              />
              {ticket.steps_to_reproduce && (
                <div className="mt-4 pt-4 border-t">
                  <h4 className="text-sm font-semibold text-foreground mb-2">Étapes pour reproduire</h4>
                  <p className="text-sm text-foreground/70 whitespace-pre-line">{ticket.steps_to_reproduce}</p>
                </div>
              )}
              {ticket.url_path && (
                <div className="mt-3 pt-3 border-t">
                  <h4 className="text-xs font-medium text-muted-foreground mb-1">URL / Chemin</h4>
                  <a href={ticket.url_path} target="_blank" rel="noopener" className="text-sm text-primary hover:underline">
                    {ticket.url_path}
                  </a>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Attachments */}
          {ticket.attachments?.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Paperclip className="w-4 h-4" /> Pièces jointes ({ticket.attachments.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {ticket.attachments.map((file, i) => {
                    const isImage = ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(file.name?.split('.').pop().toLowerCase());
                    const Icon = getFileIcon(file.name);

                    return (
                      <div key={i} className="border rounded-lg overflow-hidden hover:shadow-sm transition-shadow">
                        {isImage && file.url ? (
                          <img src={file.url} alt={file.name} className="w-full h-32 object-cover" />
                        ) : (
                          <div className="h-32 bg-muted flex items-center justify-center">
                            <Icon className="w-10 h-10 text-muted-foreground" />
                          </div>
                        )}
                        <div className="p-2.5 flex items-center justify-between">
                          <div className="min-w-0">
                            <p className="text-xs font-medium truncate">{file.name}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {file.size ? `${(file.size / 1024).toFixed(0)} Ko` : ''}
                            </p>
                          </div>
                          <a href={file.url} target="_blank" rel="noopener">
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              <Download className="w-3.5 h-3.5" />
                            </Button>
                          </a>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Comments */}
          <Card>
            <CardContent className="p-6">
              <CommentThread ticketId={ticket.id} comments={comments} />
            </CardContent>
          </Card>
        </div>

        {/* Right: Sidebar metadata */}
        <div className="lg:col-span-1">
          <Card className="sticky top-6">
            <CardContent className="p-6">
              <TicketSidebar ticket={ticket} />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}