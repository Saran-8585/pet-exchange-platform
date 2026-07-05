import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { requestService } from '../services/request.service';
import api from '../services/api';
import { Card } from '../components/common/Card';
import { Button } from '../components/common/Button';
import { Badge, CareTypeBadge, StatusBadge } from '../components/common/Badge';
import { Avatar } from '../components/common/Avatar';
import { Spinner } from '../components/common/Spinner';
import { Skeleton } from '../components/common/Skeleton';
import { formatDate, cn } from '../utils/helpers';
import './Landing.css';

export const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [requestsRes, statsRes] = await Promise.allSettled([
          requestService.list({ limit: 6, sortBy: 'createdAt', sortOrder: 'desc' }),
          api.get('/api/stats')
        ]);
        if (requestsRes.status === 'fulfilled') {
          setFeatured(requestsRes.value.data.data || []);
        }
        if (statsRes.status === 'fulfilled' && statsRes.value.data.success) {
          setStats(statsRes.value.data.data);
        }
      } catch (e) { /* ignore */ }
      setLoading(false);
    };
    fetchData();
  }, []);

  return (
    <div className="landing">
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <h1 className="hero-title">Swap Pet Care With Trusted Neighbors</h1>
            <p className="hero-subtitle">
              Join a community of pet lovers who exchange pet sitting, dog walking, and grooming favors.
              No money involved — just good old-fashioned neighborly help.
            </p>
            <div className="hero-actions">
              {user ? (
                <Button size="lg" onClick={() => navigate('/requests/new')}>Post a Request</Button>
              ) : (
                <>
                  <Link to="/register"><Button size="lg">Get Started Free</Button></Link>
                  <Link to="/requests"><Button variant="outline" size="lg">Browse Requests</Button></Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="stats-bar">
        <div className="container">
          <div className="stats-grid">
            <div className="stat-item">
              <span className="stat-number">{stats?.users?.total || '...'}</span>
              <span className="stat-label">Trusted Members</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{stats?.completedExchanges || '...'}</span>
              <span className="stat-label">Exchanges Completed</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{stats?.cities || '...'}</span>
              <span className="stat-label">Cities Connected</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">{stats?.requests?.open || '...'}</span>
              <span className="stat-label">Active Requests</span>
            </div>
          </div>
        </div>
      </section>

      <section className="how-it-works">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <p className="section-subtitle">Four simple steps to exchange pet care with your community</p>
          <div className="steps-grid">
            <div className="step-card">
              <div className="step-icon">1</div>
              <h3>Create Your Profile</h3>
              <p>Sign up, verify your email, and add your pets with photos and details.</p>
            </div>
            <div className="step-card">
              <div className="step-icon">2</div>
              <h3>Post or Browse</h3>
              <p>Request care for your pet or browse requests from neighbors who need help.</p>
            </div>
            <div className="step-card">
              <div className="step-icon">3</div>
              <h3>Connect & Exchange</h3>
              <p>Offer your help or accept an offer. Meet your neighbor and exchange care.</p>
            </div>
            <div className="step-card">
              <div className="step-icon">4</div>
              <h3>Review & Build Trust</h3>
              <p>Leave reviews, earn badges, and build your trust score in the community.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="species-quick-links">
        <div className="container">
          <h2 className="section-title">Find Care by Pet Type</h2>
          <p className="section-subtitle">Browse requests for your kind of pet</p>
          <div className="species-grid">
            {[
              { emoji: '🐕', name: 'Dogs' },
              { emoji: '🐱', name: 'Cats' },
              { emoji: '🐦', name: 'Birds' },
              { emoji: '🐰', name: 'Rabbits' },
              { emoji: '🐠', name: 'Fish' },
              { emoji: '🐾', name: 'Other' },
            ].map(s => (
              <Link key={s.name} to={`/requests?species=${s.name}`} className="species-link">
                <span className="species-emoji">{s.emoji}</span>
                <span className="species-name">{s.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="featured-requests">
        <div className="container">
          <div className="featured-header">
            <h2 className="section-title">Recent Care Requests</h2>
            <Link to="/requests" className="view-all">View All &rarr;</Link>
          </div>
          {loading ? (
            <div className="grid grid-3">
              {[1, 2, 3].map(i => <Skeleton key={i} variant="image" height="220px" />)}
            </div>
          ) : featured.length === 0 ? (
            <p className="text-center text-secondary">No requests yet. Be the first!</p>
          ) : (
            <div className="grid grid-3">
              {featured.map(req => (
                <Card key={req._id} hover className="request-card-landing" onClick={() => navigate(`/requests/${req._id}`)}>
                  <div className="req-card-pet">
                    <Avatar name={req.petId?.name} size="md" />
                    <div>
                      <strong>{req.petId?.name}</strong>
                      <span className="text-xs text-muted">{req.petId?.species}</span>
                    </div>
                  </div>
                  <p className="req-card-desc">{req.description?.substring(0, 80)}...</p>
                  <div className="req-card-meta">
                    <StatusBadge status={req.status} />
                    <span className="text-xs text-muted">{req.city}</span>
                  </div>
                  <div className="req-card-footer">
                    <Avatar name={req.posterId?.name} size="xs" />
                    <span className="text-xs text-muted">{req.posterId?.name?.split(' ')[0]}</span>
                    <span className="text-xs text-muted ml-auto">{formatDate(req.startDate)}</span>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="cta-section">
        <div className="container">
          <div className="cta-content">
            <h2>Ready to join the community?</h2>
            <p>Thousands of pet owners are already exchanging care. Sign up today!</p>
            {!user && (
              <Link to="/register"><Button size="lg">Create Free Account</Button></Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

export default Landing;
