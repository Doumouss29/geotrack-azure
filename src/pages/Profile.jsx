import React from 'react';
import { base44 } from '@/api/base44Client';
import { useCurrentUser } from '@/lib/useCurrentUser';
import PageHeader from '@/components/shared/PageHeader';
import UserAvatar from '@/components/shared/UserAvatar';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ROLES } from '@/lib/constants';
import { Mail, Shield, Building2, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { useQuery } from '@tanstack/react-query';

export default function Profile() {
  const { user } = useCurrentUser();

  const { data: company } = useQuery({
    queryKey: ['my-company', user?.company_id],
    queryFn: async () => {
      if (!user?.company_id) return null;
      const companies = await base44.entities.Company.filter({ id: user.company_id });
      return companies[0] || null;
    },
    enabled: !!user?.company_id,
  });

  if (!user) return null;

  return (
    <div className="p-6 lg:p-8 max-w-2xl mx-auto">
      <PageHeader title="Mon profil" />

      <Card>
        <CardContent className="p-8">
          <div className="flex items-center gap-6 mb-8">
            <UserAvatar name={user.full_name} size="lg" />
            <div>
              <h2 className="text-xl font-bold">{user.full_name}</h2>
              <Badge className="mt-1">{ROLES[user.role] || 'Utilisateur'}</Badge>
            </div>
          </div>

          <div className="space-y-4">
            <InfoRow icon={Mail} label="Email" value={user.email} />
            <InfoRow icon={Shield} label="Rôle" value={ROLES[user.role] || 'Utilisateur'} />
            {company && <InfoRow icon={Building2} label="Entreprise" value={company.name} />}
            <InfoRow
              icon={Calendar}
              label="Membre depuis"
              value={format(new Date(user.created_date), 'dd MMMM yyyy', { locale: fr })}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 py-3 border-b last:border-0">
      <Icon className="w-4 h-4 text-muted-foreground" />
      <span className="text-sm text-muted-foreground w-32">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}