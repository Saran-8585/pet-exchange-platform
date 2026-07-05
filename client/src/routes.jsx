import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './hooks/useAuth';
import { Spinner } from './components/common/Spinner';

import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import BrowseRequests from './pages/BrowseRequests';
import RequestDetail from './pages/RequestDetail';
import PostRequest from './pages/PostRequest';
import MyRequests from './pages/MyRequests';
import MyProfile from './pages/MyProfile';
import PublicProfile from './pages/PublicProfile';
import PetList from './pages/PetList';
import PetForm from './pages/PetForm';
import Notifications from './pages/Notifications';
import { AdminDashboard } from './pages/AdminDashboard';
import { AdminUsers } from './pages/AdminUsers';
import { AdminRequests } from './pages/AdminRequests';
import { AdminReviews } from './pages/AdminReviews';
import NotFound from './pages/NotFound';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-wrapper container" style={{display:'flex',justifyContent:'center',paddingTop:'100px'}}><Spinner size="lg" /></div>;
  if (!user) return <Navigate to="/login" state={{ from: window.location.pathname }} replace />;
  return children;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="page-wrapper container" style={{display:'flex',justifyContent:'center',paddingTop:'100px'}}><Spinner size="lg" /></div>;
  if (!user || user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
};

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/verify-email" element={<VerifyEmail />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/requests" element={<BrowseRequests />} />
      <Route path="/requests/:id" element={<RequestDetail />} />
      <Route path="/requests/new" element={<ProtectedRoute><PostRequest /></ProtectedRoute>} />
      <Route path="/my/requests" element={<ProtectedRoute><MyRequests /></ProtectedRoute>} />
      <Route path="/profile/me" element={<ProtectedRoute><MyProfile /></ProtectedRoute>} />
      <Route path="/profile/:id" element={<PublicProfile />} />
      <Route path="/pets" element={<ProtectedRoute><PetList /></ProtectedRoute>} />
      <Route path="/pets/new" element={<ProtectedRoute><PetForm /></ProtectedRoute>} />
      <Route path="/pets/:id/edit" element={<ProtectedRoute><PetForm /></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

      <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>}>
        <Route index element={null} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="requests" element={<AdminRequests />} />
        <Route path="reviews" element={<AdminReviews />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
