import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useCurrentUser } from '@/lib/useCurrentUser';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import {
  LayoutDashboard,
  Ticket,
  Building2,
  Users,
  Settings,
  UserCircle,
  LogOut,
  ChevronLeft,
  ChevronRight,
  TicketCheck,
  Bell,
  ShieldCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';

const ALL_ROLES = ['super_admin', 'admin', 'admin_entreprise', 'user', 'utilisateur'];
const ADMIN_ROLES = ['super_admin', 'admin'];

const NAV_ITEMS = [
  { path: '/', icon: LayoutDashboard, label: 'Tableau de bord', roles: ALL_ROLES },
  { path: '/tickets', icon: Ticket, label: 'Tickets', roles: ALL_ROLES, badge: true },
  { path: '/companies', icon: Building2, label: 'Entreprises', roles: ADMIN_ROLES },
  { path: '/users', icon: Users, label: 'Utilisateurs', roles: ADMIN_ROLES },
  { path: '/admin', icon: ShieldCheck, label: 'Administration', roles: ADMIN_ROLES },
  { path: '/settings', icon: Settings, label: 'Paramètres', roles: ADMIN_ROLES },
];

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const location = useLocation();
  const { user, isSuperAdmin, memberProfile } = useCurrentUser();

  const { data: openTickets } = useQuery({
    queryKey: ['open-tickets-count', user?.email, memberProfile?.profile],
    queryFn: async () => {
      if (!user) return 0;
      if (isSuperAdmin) {
        const tickets = await base44.entities.Ticket.filter({ status: 'ouvert' });
        return tickets.length;
      }
      // SIFOR / CET : uniquement leurs propres tickets ouverts
      const isChefDeProjet = memberProfile?.profile === 'Chef de projet';
      if (isChefDeProjet && memberProfile?.company_id) {
        const tickets = await base44.entities.Ticket.filter({ company_id: memberProfile.company_id, status: 'ouvert' });
        return tickets.length;
      }
      const tickets = await base44.entities.Ticket.filter({ author_email: user.email, status: 'ouvert' });
      return tickets.length;
    },
    enabled: !!user,
    initialData: 0,
  });

  const { data: unreadNotifs } = useQuery({
    queryKey: ['unread-notifs-count'],
    queryFn: async () => {
      if (!user?.email) return 0;
      const notifs = await base44.entities.Notification.filter({ user_email: user.email, is_read: false });
      return notifs.length;
    },
    enabled: !!user?.email,
    initialData: 0,
  });

  const userRole = user?.role || 'utilisateur';

  const filteredItems = NAV_ITEMS.filter(item => item.roles.includes(userRole));

  return (
    <TooltipProvider delayDuration={0}>
      <aside className={`fixed left-0 top-0 h-screen z-40 flex flex-col bg-sidebar text-sidebar-foreground transition-all duration-300
        ${collapsed ? 'w-[68px]' : 'w-[260px]'}
        lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-4 h-16 border-b border-sidebar-border">
          <div className="w-9 h-9 rounded-lg bg-sidebar-primary flex items-center justify-center flex-shrink-0">
            <TicketCheck className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden flex-1">
              <h1 className="text-base font-bold text-white tracking-tight">GeoTrack</h1>
              <p className="text-[10px] text-sidebar-foreground/60 leading-none">Pilotez vos anomalies</p>
            </div>
          )}
          {!collapsed && (
            <button onClick={() => setMobileOpen && setMobileOpen(false)} className="lg:hidden text-sidebar-foreground/60 hover:text-white p-1 ml-auto">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 py-4 px-2 space-y-1 overflow-y-auto">
          {filteredItems.map(item => {
            const isActive = item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path);
            const Icon = item.icon;

            const link = (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setMobileOpen && setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-sidebar-accent text-white'
                    : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-white'
                } ${collapsed ? 'justify-center' : ''}`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!collapsed && <span className="flex-1">{item.label}</span>}
                {!collapsed && item.badge && openTickets > 0 && (
                  <Badge className="bg-sidebar-primary text-white text-[10px] px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center">
                    {openTickets}
                  </Badge>
                )}
              </Link>
            );

            if (collapsed) {
              return (
                <Tooltip key={item.path}>
                  <TooltipTrigger asChild>{link}</TooltipTrigger>
                  <TooltipContent side="right">{item.label}</TooltipContent>
                </Tooltip>
              );
            }
            return link;
          })}

          {/* Notifications */}
          <Link
            to="/notifications"
            onClick={() => setMobileOpen && setMobileOpen(false)}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
              location.pathname === '/notifications'
                ? 'bg-sidebar-accent text-white'
                : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-white'
            } ${collapsed ? 'justify-center' : ''}`}
          >
            <div className="relative">
              <Bell className="w-5 h-5 flex-shrink-0" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-destructive rounded-full" />
              )}
            </div>
            {!collapsed && <span className="flex-1">Notifications</span>}
            {!collapsed && unreadNotifs > 0 && (
              <Badge className="bg-destructive text-white text-[10px] px-1.5 py-0 min-w-[20px] h-5 flex items-center justify-center">
                {unreadNotifs}
              </Badge>
            )}
          </Link>
        </nav>

        {/* User + collapse */}
        <div className="border-t border-sidebar-border px-2 py-3 space-y-2">
          <Link
            to="/profile"
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-white transition-all ${collapsed ? 'justify-center' : ''}`}
          >
            <UserCircle className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span className="truncate">{user?.full_name || 'Mon profil'}</span>}
          </Link>
          <button
            onClick={() => base44.auth.logout()}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-sidebar-foreground/70 hover:bg-destructive/20 hover:text-red-300 transition-all w-full ${collapsed ? 'justify-center' : ''}`}
          >
            <LogOut className="w-5 h-5 flex-shrink-0" />
            {!collapsed && <span>Déconnexion</span>}
          </button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCollapsed(!collapsed)}
            className="w-full text-sidebar-foreground/50 hover:text-white hover:bg-sidebar-accent/50"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}