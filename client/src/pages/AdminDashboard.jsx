import { useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Spinner } from '../components/common/Spinner';
import { cn } from '../utils/helpers';
import api from '../services/api';
import './Admin.css';

export const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    api.get('/api/admin/stats')
      .then(d => { if (d.data.success) setStats(d.data.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const isActive = (path) => location.pathname === path || (path !== '/admin' && location.pathname.startsWith(path));

  if (loading) return <div className="page-wrapper container"><Spinner size="lg" /></div>;

  return (
    <div className="page-wrapper">
      <div className="container">
        <h1 className="page-title">Admin Dashboard</h1>

        <div className="admin-nav">
          <Link to="/admin" className={cn('admin-nav-link', isActive('/admin') && !location.pathname.includes('/users') && !location.pathname.includes('/requests') && !location.pathname.includes('/reviews') && 'admin-nav-active')}>Overview</Link>
          <Link to="/admin/users" className={cn('admin-nav-link', isActive('/admin/users') && 'admin-nav-active')}>Users</Link>
          <Link to="/admin/requests" className={cn('admin-nav-link', isActive('/admin/requests') && 'admin-nav-active')}>Requests</Link>
          <Link to="/admin/reviews" className={cn('admin-nav-link', isActive('/admin/reviews') && 'admin-nav-active')}>Reviews</Link>
        </div>

        {location.pathname === '/admin' && stats && (
          <div className="admin-stats-grid">
            <Card className="admin-stat-card"><h3>Users</h3><div className="admin-stat-number">{stats.users.total}</div><div className="admin-stat-sub">{stats.users.verified} verified · {stats.users.suspended} suspended</div></Card>
            <Card className="admin-stat-card"><h3>Pets</h3><div className="admin-stat-number">{stats.pets}</div></Card>
            <Card className="admin-stat-card"><h3>Open Requests</h3><div className="admin-stat-number">{stats.requests.open}</div><div className="admin-stat-sub">{stats.requests.total} total</div></Card>
            <Card className="admin-stat-card"><h3>Completed</h3><div className="admin-stat-number">{stats.completedExchanges}</div></Card>
            <Card className="admin-stat-card"><h3>Reviews</h3><div className="admin-stat-number">{stats.reviews.total}</div><div className="admin-stat-sub">Avg {stats.reviews.avgRating} ⭐</div></Card>
            <Card className="admin-stat-card"><h3>Signups (Week)</h3><div className="admin-stat-number">{stats.signups.thisWeek}</div><div className="admin-stat-sub">{stats.signups.thisMonth} this month</div></Card>
          </div>
        )}

        <Outlet />
      </div>
    </div>
  );
};

export default AdminDashboard;
