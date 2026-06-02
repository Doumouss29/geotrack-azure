import React from 'react';
import { Link } from 'react-router-dom';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import StatusBadge from '@/components/shared/StatusBadge';
import PriorityBadge from '@/components/shared/PriorityBadge';
import TypeBadge from '@/components/shared/TypeBadge';
import UserAvatar from '@/components/shared/UserAvatar';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { MessageSquare, Paperclip } from 'lucide-react';

export default function TicketTable({ tickets, showCompany = true }) {
  return (
    <div className="bg-card rounded-xl border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/30">
            <TableHead className="text-xs font-semibold uppercase tracking-wider w-[140px]">ID</TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wider">Titre</TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wider w-[100px]">Type</TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wider w-[100px]">Priorité</TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wider w-[110px]">Statut</TableHead>
            {showCompany && <TableHead className="text-xs font-semibold uppercase tracking-wider w-[140px]">Entreprise</TableHead>}
            <TableHead className="text-xs font-semibold uppercase tracking-wider w-[130px]">Auteur</TableHead>
            <TableHead className="text-xs font-semibold uppercase tracking-wider w-[100px]">Date</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map(ticket => (
            <TableRow key={ticket.id} className="group hover:bg-muted/20 transition-colors cursor-pointer">
              <TableCell>
                <Link to={`/tickets/${ticket.id}`} className="font-mono text-xs text-muted-foreground hover:text-primary transition-colors">
                  {ticket.ticket_id || '—'}
                </Link>
              </TableCell>
              <TableCell>
                <Link to={`/tickets/${ticket.id}`} className="block">
                  <p className="text-sm font-medium group-hover:text-primary transition-colors line-clamp-1">
                    {ticket.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {ticket.comment_count > 0 && (
                      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <MessageSquare className="w-3 h-3" /> {ticket.comment_count}
                      </span>
                    )}
                    {ticket.attachments?.length > 0 && (
                      <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
                        <Paperclip className="w-3 h-3" /> {ticket.attachments.length}
                      </span>
                    )}
                  </div>
                </Link>
              </TableCell>
              <TableCell><TypeBadge type={ticket.type} /></TableCell>
              <TableCell><PriorityBadge priority={ticket.priority} /></TableCell>
              <TableCell><StatusBadge status={ticket.status} size="sm" /></TableCell>
              {showCompany && (
                <TableCell>
                  <span className="text-xs text-muted-foreground">{ticket.company_name || '—'}</span>
                </TableCell>
              )}
              <TableCell>
                <div className="flex items-center gap-2">
                  <UserAvatar name={ticket.author_name} size="sm" />
                  <span className="text-xs text-muted-foreground truncate max-w-[80px]">{ticket.author_name}</span>
                </div>
              </TableCell>
              <TableCell>
                <span className="text-xs text-muted-foreground">
                  {format(new Date(ticket.created_date), 'dd MMM yy', { locale: fr })}
                </span>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}