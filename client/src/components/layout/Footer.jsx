import { Link } from 'react-router-dom';
import './Footer.css';

export const Footer = () => {
  return (
    <footer className="footer">
      <div className="footer-inner container">
        <div className="footer-grid">
          <div className="footer-section">
            <h4 className="footer-logo">🐾 PetExchange</h4>
            <p className="footer-desc">A community platform where pet owners swap pet care favors with verified neighbors.</p>
          </div>
          <div className="footer-section">
            <h4 className="footer-heading">Quick Links</h4>
            <Link to="/requests" className="footer-link">Browse Requests</Link>
            <Link to="/register" className="footer-link">Get Started</Link>
            <Link to="/login" className="footer-link">Login</Link>
          </div>
          <div className="footer-section">
            <h4 className="footer-heading">Support</h4>
            <Link to="/" className="footer-link">FAQ</Link>
            <Link to="/" className="footer-link">Contact Us</Link>
            <Link to="/" className="footer-link">Privacy Policy</Link>
          </div>
          <div className="footer-section">
            <h4 className="footer-heading">Community</h4>
            <span className="footer-link">Trust & Safety</span>
            <span className="footer-link">Community Guidelines</span>
            <span className="footer-link">Badge System</span>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} PetExchange. Built with care for pet lovers.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
