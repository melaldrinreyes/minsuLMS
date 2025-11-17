import { Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, LogOut, User, Home, Award, FileText } from 'lucide-react';
import AuthModal from './AuthModal';
import './Navbar.css';

function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const openAuthModal = (tab = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  return (
    <>
      <nav className="navbar">
        <div className="navbar-container">
          <Link to="/" className="navbar-brand">
            <BookOpen size={24} />
            <span>Cisco LMS</span>
          </Link>

          <div className="navbar-links">
            <Link to="/courses" className="nav-link">
              <Home size={18} />
              Courses
            </Link>
            <Link to="/certifications" className="nav-link">
              <Award size={18} />
              Certifications
            </Link>
            
            {user ? (
              <>
                <Link to="/dashboard" className="nav-link">
                  <User size={18} />
                  Dashboard
                </Link>
                <Link to="/certificates" className="nav-link">
                  <Award size={18} />
                  Certificates
                </Link>
                <Link to="/transcript" className="nav-link">
                  <FileText size={18} />
                  Transcript
                </Link>
                <button onClick={handleLogout} className="nav-link logout-btn">
                  <LogOut size={18} />
                  Logout
                </button>
              </>
            ) : (
              <>
                <button onClick={() => openAuthModal('login')} className="nav-link btn-primary">
                  Login
                </button>
                <button onClick={() => openAuthModal('register')} className="nav-link btn-secondary">
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        defaultTab={authModalTab}
      />
    </>
  );
}

export default Navbar;
