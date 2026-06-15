import React from 'react';
import { Link2, LogOut, User as UserIcon, LayoutDashboard } from 'lucide-react';

const Navbar = ({ user, onLogout, setView }) => {
  return (
    <nav className="navbar">
      <a href="#" className="nav-brand" onClick={() => setView('dashboard')}>
        <div className="nav-brand-logo">
          <Link2 size={20} />
        </div>
        <span>Shortify</span>
      </a>

      {user && (
        <div className="nav-actions">
          <button 
            className="btn btn-secondary btn-icon" 
            onClick={() => setView('dashboard')}
            title="Dashboard"
          >
            <LayoutDashboard size={18} />
          </button>
          
          <div className="user-badge">
            <UserIcon size={16} />
            <span>{user.name}</span>
          </div>

          <button className="btn btn-danger btn-icon" onClick={onLogout} title="Log Out">
            <LogOut size={18} />
          </button>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
