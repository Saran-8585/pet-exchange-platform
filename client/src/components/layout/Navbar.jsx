import { useState, useRef, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { notificationService } from '../../services/notification.service';
import { Avatar } from '../common/Avatar';
import { useClickOutside } from '../../hooks/useClickOutside';
import './Navbar.css';

export const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifCount, setNotifCount] = useState(0);
  const [notifDropdown, setNotifDropdown] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const dropdownRef = useRef(null);
  const notifRef = useRef(null);

  useClickOutside(dropdownRef, () => setMenuOpen(false));
  useClickOutside(notifRef, () => setNotifDropdown(false));

  const fetchNotifCount = useCallback(async () => {
    try {
      const { data } = await notificationService.unreadCount();
      setNotifCount(data.data.count);
    } catch (e) { /* ignore */ }
  }, []);

  useEffect(() => {
    if (user) {
      fetchNotifCount();
      const interval = setInterval(fetchNotifCount, 60000);
      return () => clearInterval(interval);
    }
  }, [user, fetchNotifCount]);

  const handleNotifClick = async () => {
    if (notifDropdown) {
      setNotifDropdown(false);
      return;
    }
    try {
      const { data } = await notificationService.list({ limit: 10, page: 1 });
      setNotifications(data.data || []);
      setNotifDropdown(true);
    } catch (e) { /* ignore */ }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllRead();
      setNotifCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) { /* ignore */ }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner container">
        <Link to="/" className="navbar-logo">
          <span className="logo-icon">🐾</span>
          <span className="logo-text">PetExchange</span>
        </Link>

        <div className={`navbar-links ${mobileOpen ? 'mobile-open' : ''}`}>
          <Link to="/requests" className="nav-link" onClick={() => setMobileOpen(false)}>Browse</Link>
          {user ? (
            <>
              <Link to="/requests/new" className="nav-link" onClick={() => setMobileOpen(false)}>Post Request</Link>
              <Link to="/my/requests" className="nav-link" onClick={() => setMobileOpen(false)}>My Requests</Link>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link" onClick={() => setMobileOpen(false)}>Login</Link>
              <Link to="/register" className="nav-link nav-link-register" onClick={() => setMobileOpen(false)}>Get Started</Link>
            </>
          )}
        </div>

        <div className="navbar-right">
          {user && (
            <div className="notif-wrapper" ref={notifRef}>
              <button className="notif-bell" onClick={handleNotifClick} aria-label="Notifications">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 01-3.46 0" />
                </svg>
                {notifCount > 0 && <span className="notif-badge">{notifCount > 99 ? '99+' : notifCount}</span>}
              </button>

              {notifDropdown && (
                <div className="notif-dropdown">
                  <div className="notif-dropdown-header">
                    <span className="notif-dropdown-title">Notifications</span>
                    {notifCount > 0 && (
                      <button className="notif-mark-all" onClick={handleMarkAllRead}>Mark all read</button>
                    )}
                  </div>
                  <div className="notif-dropdown-body">
                    {notifications.length === 0 ? (
                      <p className="notif-empty">No notifications</p>
                    ) : (
                      notifications.slice(0, 10).map(n => (
                        <div key={n._id} className={`notif-item ${!n.isRead ? 'notif-unread' : ''}`}
                          onClick={() => { setNotifDropdown(false); navigate('/notifications'); }}
                        >
                          <div className="notif-item-title">{n.title}</div>
                          <div className="notif-item-msg">{n.message}</div>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="notif-dropdown-footer">
                    <Link to="/notifications" onClick={() => setNotifDropdown(false)}>View all</Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="user-menu-wrapper" ref={dropdownRef}>
              <button className="user-menu-trigger" onClick={() => setMenuOpen(!menuOpen)}>
                <Avatar src={user.profilePhoto} name={user.name} size="sm" />
                <span className="user-menu-name">{user.name?.split(' ')[0]}</span>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {menuOpen && (
                <div className="user-dropdown">
                  <Link to="/profile/me" className="dropdown-link" onClick={() => setMenuOpen(false)}>My Profile</Link>
                  <Link to="/pets" className="dropdown-link" onClick={() => setMenuOpen(false)}>My Pets</Link>
                  <Link to="/my/requests" className="dropdown-link" onClick={() => setMenuOpen(false)}>My Requests</Link>
                  <Link to="/notifications" className="dropdown-link" onClick={() => setMenuOpen(false)}>Notifications</Link>
                  {user.role === 'admin' && (
                    <Link to="/admin" className="dropdown-link" onClick={() => setMenuOpen(false)}>Admin Dashboard</Link>
                  )}
                  <hr className="dropdown-divider" />
                  <button className="dropdown-link dropdown-logout" onClick={handleLogout}>Logout</button>
                </div>
              )}
            </div>
          ) : null}

          <button className="hamburger" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
            <span className={`hamburger-line ${mobileOpen ? 'open' : ''}`} />
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
