import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import UserAvatar from '@/components/shared/UserAvatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Send, AlertCircle, Settings2, Pencil, Check, X } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import ReactMarkdown from 'react-markdown';

function CommentBubble({ comment, isAuthor, currentUserEmail }) {
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(comment.content);
  const queryClient = useQueryClient();

  const editMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Comment.update(comment.id, {
        content: editContent,
        is_edited: true,
        edited_at: new Date().toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      setEditing(false);
    },
  });

  if (comment.type === 'system') {
    return (
      <div className="flex justify-center my-3">
        <div className="flex items-center gap-2 px-4 py-2 bg-muted rounded-full text-xs text-muted-foreground">
          <Settings2 className="w-3 h-3" />
          <span>{comment.content}</span>
        </div>
      </div>
    );
  }

  if (comment.type === 'alert') {
    return (
      <div className="mx-4 my-3 p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2">
        <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
        <div className="text-sm text-destructive">{comment.content}</div>
      </div>
    );
  }

  const isOwnMessage = comment.author_email === currentUserEmail;

  return (
    <div className={`flex gap-3 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
      <UserAvatar name={comment.author_name} size="sm" />
      <div className={`max-w-[75%] ${isOwnMessage ? 'items-end' : ''}`}>
        <div className="flex items-center gap-2 mb-1">
          <span className={`text-xs font-medium ${isOwnMessage ? 'text-right' : ''}`}>
            {comment.author_name}
          </span>
          <span className="text-[10px] text-muted-foreground">
            {format(new Date(comment.created_date), 'dd MMM HH:mm', { locale: fr })}
          </span>
          {comment.is_edited && <span className="text-[10px] text-muted-foreground italic">(modifié)</span>}
        </div>
        <div className={`rounded-2xl px-4 py-2.5 ${
          isOwnMessage
            ? 'bg-primary text-primary-foreground rounded-tr-md'
            : 'bg-card border rounded-tl-md'
        }`}>
          {editing ? (
            <div className="space-y-2">
              <Textarea value={editContent} onChange={(e) => setEditContent(e.target.value)} rows={3} className="bg-white text-foreground" />
              <div className="flex gap-2 justify-end">
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  <X className="w-3 h-3" />
                </Button>
                <Button size="sm" onClick={() => editMutation.mutate()}>
                  <Check className="w-3 h-3" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-sm prose prose-sm max-w-none">
              <ReactMarkdown>{comment.content}</ReactMarkdown>
            </div>
          )}
        </div>
        {isOwnMessage && !editing && (
          <button
            onClick={() => setEditing(true)}
            className="text-[10px] text-muted-foreground hover:text-foreground mt-1 flex items-center gap-1"
          >
            <Pencil className="w-2.5 h-2.5" /> Modifier
          </button>
        )}
        {comment.attachments?.length > 0 && (
          <div className="mt-2 space-y-1">
            {comment.attachments.map((a, i) => (
              <a key={i} href={a.url} target="_blank" rel="noopener" className="text-xs text-primary hover:underline block">
                📎 {a.name}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function CommentThread({ ticketId, comments }) {
  const { user } = useCurrentUser();
  const [message, setMessage] = useState('');
  const queryClient = useQueryClient();

  const addComment = useMutation({
    mutationFn: async () => {
      await base44.entities.Comment.create({
        ticket_id: ticketId,
        author_email: user.email,
        author_name: user.full_name,
        content: message,
        type: 'user',
      });
      await base44.entities.Ticket.update(ticketId, {
        last_activity: new Date().toISOString(),
        comment_count: (comments?.length || 0) + 1,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments'] });
      queryClient.invalidateQueries({ queryKey: ['ticket'] });
      setMessage('');
    },
  });

  const handleSend = (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    addComment.mutate();
  };

  return (
    <div className="flex flex-col h-full">
      <h3 className="text-sm font-semibold text-foreground mb-4">Discussion</h3>

      <div className="flex-1 space-y-4 overflow-y-auto mb-4 max-h-[500px]">
        {comments?.length === 0 && (
          <p className="text-sm text-muted-foreground text-center py-8">Aucun commentaire pour le moment</p>
        )}
        {comments?.map(comment => (
          <CommentBubble
            key={comment.id}
            comment={comment}
            isAuthor={comment.author_email === user?.email}
            currentUserEmail={user?.email}
          />
        ))}
      </div>

      <form onSubmit={handleSend} className="flex gap-2 items-end pt-3 border-t">
        <Textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Écrire un message..."
          rows={2}
          className="flex-1 resize-none"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSend(e);
            }
          }}
        />
        <Button type="submit" disabled={!message.trim() || addComment.isPending} size="icon" className="h-10 w-10">
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}