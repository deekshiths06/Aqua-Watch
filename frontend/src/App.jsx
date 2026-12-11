import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import ResidentLayout from './layouts/ResidentLayout';
import AdminLayout from './layouts/AdminLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import NotificationsPage from './pages/NotificationsPage';
import Profile from './pages/Profile';
import ResidentDashboard from './pages/resident/ResidentDashboard';
import SubmitComplaint from './pages/resident/SubmitComplaint';
import MyComplaints from './pages/resident/MyComplaints';
import ComplaintDetail from './pages/resident/ComplaintDetail';
import TrackComplaint from './pages/resident/TrackComplaint';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageComplaints from './pages/admin/ManageComplaints';
import AdminComplaintDetail from './pages/admin/AdminComplaintDetail';
import MapMonitoring from './pages/admin/MapMonitoring';
import Analytics from './pages/admin/Analytics';
import SendAnnouncements from './pages/admin/SendAnnouncements';

const App = () => (
  <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />

    <Route element={<ProtectedRoute role="resident" />}>
      <Route path="/app" element={<ResidentLayout />}>
        <Route index element={<ResidentDashboard />} />
        <Route path="submit" element={<SubmitComplaint />} />
        <Route path="complaints" element={<MyComplaints />} />
        <Route path="complaints/:id" element={<ComplaintDetail />} />
        <Route path="track" element={<TrackComplaint />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="profile" element={<Profile />} />
      </Route>
    </Route>

    <Route element={<ProtectedRoute role="admin" />}>
      <Route path="/admin" element={<AdminLayout />}>
        <Route index element={<AdminDashboard />} />
        <Route path="complaints" element={<ManageComplaints />} />
        <Route path="complaints/:id" element={<AdminComplaintDetail />} />
        <Route path="map" element={<MapMonitoring />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="announcements" element={<SendAnnouncements />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
    </Route>

    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export default App;
