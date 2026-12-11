import {
  BarChart3,
  Bell,
  ClipboardList,
  LayoutDashboard,
  Map,
  Megaphone,
} from 'lucide-react';
import AppShell from '../components/AppShell';

const navItems = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/complaints', label: 'Complaints', icon: ClipboardList },
  { to: '/admin/map', label: 'Live Map', icon: Map },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/announcements', label: 'Announcement Centre', icon: Megaphone },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell },
];

const AdminLayout = () => (
  <AppShell
    navItems={navItems}
    notificationsPath="/admin/notifications"
    portalLabel="Admin Console"
    portalSubtitle="Monitor and manage water issues"
  />
);

export default AdminLayout;
