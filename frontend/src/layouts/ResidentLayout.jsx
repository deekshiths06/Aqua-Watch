import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  PlusCircle,
  Search,
  User,
} from 'lucide-react';
import AppShell from '../components/AppShell';

const navItems = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/app/submit', label: 'Submit Complaint', icon: PlusCircle },
  { to: '/app/complaints', label: 'My Complaints', icon: ClipboardList },
  { to: '/app/track', label: 'Track Complaint', icon: Search },
  { to: '/app/notifications', label: 'Notifications', icon: Bell },
  { to: '/app/profile', label: 'Profile', icon: User },
];

const ResidentLayout = () => (
  <AppShell
    navItems={navItems}
    notificationsPath="/app/notifications"
    portalLabel="Resident Portal"
    portalSubtitle="Report and track water issues"
  />
);

export default ResidentLayout;
