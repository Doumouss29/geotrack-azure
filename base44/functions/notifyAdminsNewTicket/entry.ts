import { createClientFromRequest } from 'npm:@base44/sdk@0.8.25';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);
    const { ticket_id, ticket_title, ticket_type, ticket_priority, company_name, author_name, ticket_db_id } = await req.json();

    // Fetch all admins (super_admin)
    const allUsers = await base44.asServiceRole.entities.User.list('-created_date', 200);
    const admins = allUsers.filter(u => u.role === 'super_admin' || u.role === 'admin');

    const priorityLabels = { critique: 'Critique 🔴', haute: 'Haute 🟠', normale: 'Normale 🔵', basse: 'Basse ⚪' };
    const typeLabels = { anomalie: 'Anomalie', evolution: 'Évolution', question: 'Question' };

    const emailPromises = admins.map(admin =>
      base44.asServiceRole.integrations.Core.SendEmail({
        to: admin.email,
        subject: `[GeoTrack] Nouveau ticket ${ticket_id} — ${ticket_title}`,
        body: `
Bonjour ${admin.full_name || 'Administrateur'},

Un nouveau ticket vient d'être créé sur GeoTrack.

────────────────────────────────────
 Ticket : ${ticket_id}
 Titre  : ${ticket_title}
 Type   : ${typeLabels[ticket_type] || ticket_type}
 Priorité : ${priorityLabels[ticket_priority] || ticket_priority}
 Entreprise : ${company_name}
 Créé par : ${author_name}
────────────────────────────────────

Connectez-vous à GeoTrack pour traiter ce ticket.

—
GeoTrack — Plateforme de ticketing GIS
        `.trim(),
      })
    );

    await Promise.allSettled(emailPromises);

    return Response.json({ success: true, notified: admins.length });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});