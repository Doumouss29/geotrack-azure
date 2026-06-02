import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

export function useCurrentUser() {
  const [user, setUser] = useState(null);
  const [memberProfile, setMemberProfile] = useState(null); // { profile, company_id, company_name, ... }
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const me = await base44.auth.me();
        setUser(me);

        // Charger le profil CompanyMember pour les utilisateurs non-admin
        const isAdmin = me?.role === 'super_admin' || me?.role === 'admin';
        if (!isAdmin && me?.email) {
          const members = await base44.entities.CompanyMember.filter({ email: me.email });
          if (members?.length > 0) {
            setMemberProfile(members[0]);
          }
        }
      } catch (e) {
        console.error('Failed to load user', e);
      } finally {
        setLoading(false);
      }
    };
    loadUser();
  }, []);

  const isSuperAdmin = user?.role === 'super_admin' || user?.role === 'admin';
  const isAdminEntreprise = user?.role === 'admin_entreprise';
  const isUtilisateur = user?.role === 'utilisateur' || user?.role === 'user';

  // Profils métier
  const isChefDeProjet = memberProfile?.profile === 'Chef de projet';
  const isSIFOR = memberProfile?.profile === 'SIFOR';
  const isCET = memberProfile?.profile === 'CET';

  return {
    user,
    loading,
    memberProfile,
    isSuperAdmin,
    isAdminEntreprise,
    isUtilisateur,
    isChefDeProjet,
    isSIFOR,
    isCET,
  };
}