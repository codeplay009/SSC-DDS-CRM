import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, User, Home, FileText, CreditCard, Menu, X, Users, Settings, Download, Upload } from 'lucide-react';
import { Button } from './ui/Button';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  if (!user) return null;

  return (
    <nav style={{
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '1rem 2rem',
      background: 'rgba(30, 41, 59, 0.8)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid var(--border)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ fontWeight: '700', fontSize: '1.2rem', color: 'var(--primary)', lineHeight: '1.2' }}>
          Shree Sadhguru
        </div>
        <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginTop: '2px' }}>
          Co-op Credit Society Ltd
        </div>
      </div>
      
      <button 
        className="mobile-menu-btn" 
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        aria-label="Toggle menu"
      >
        {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      <div className={`nav-links ${isMenuOpen ? 'open' : ''}`}>
        {user.role === 'member' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginRight: 'auto' }}>
            <Link to="/member/dashboard" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Home size={16} /> Dashboard
            </Link>
            <Link to="/member/report-deposit" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Download size={16} /> Deposit
            </Link>
            <Link to="/member/withdraw" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Upload size={16} /> Withdraw
            </Link>
          </div>
        )}

        {user.role === 'admin' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', marginRight: 'auto' }}>
            <Link to="/admin/dashboard" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Home size={16} /> Overview
            </Link>
            <Link to="/admin/members" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Users size={16} /> Members
            </Link>
            <Link to="/admin/deposits" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Download size={16} /> Deposits
            </Link>
            <Link to="/admin/withdrawals" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Upload size={16} /> Withdrawals
            </Link>
            <Link to="/admin/logs" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <FileText size={16} /> Audit Logs
            </Link>
            <Link to="/admin/settings" onClick={() => setIsMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-main)', fontSize: '0.9rem', padding: '0.5rem 0' }}>
              <Settings size={16} /> Settings
            </Link>
          </div>
        )}

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-muted)', padding: '0.5rem 0' }}>
          <User size={18} />
          <Link to={user.role === 'member' ? '/member/profile' : '#'} onClick={() => setIsMenuOpen(false)} style={{ color: 'inherit' }}>
            {user.name || user.username} ({user.role})
          </Link>
        </div>
        <Button variant="outline" onClick={handleLogout} style={{ padding: '0.5rem 1rem', marginTop: '0.5rem', width: 'fit-content' }}>
          <LogOut size={16} /> Logout
        </Button>
      </div>
    </nav>
  );
};
