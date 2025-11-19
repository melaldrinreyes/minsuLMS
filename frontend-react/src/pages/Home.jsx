import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../contexts/AuthContext';
import { BookOpen, Award, Users, TrendingUp, ArrowRight, CheckCircle, Clock, BarChart } from 'lucide-react';
import api from '../lib/api';
import AuthModal from '../components/AuthModal';
import './Home.css';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

// Helper to get full image URL
const getImageUrl = (url) => {
  if (!url) return '/placeholder.jpg';
  if (url.startsWith('http')) return url;
  if (url.startsWith('/storage')) return `${API_BASE_URL}${url}`;
  return url;
};

function Home() {
  const { user } = useAuth();
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');

  const { data: courses } = useQuery({
    queryKey: ['featured-courses'],
    queryFn: async () => {
      const response = await api.get('/courses?limit=3');
      return response.data;
    },
  });

  const { data: certifications } = useQuery({
    queryKey: ['featured-certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  const openAuthModal = (tab = 'login') => {
    setAuthModalTab(tab);
    setIsAuthModalOpen(true);
  };

  return (
    <div className="home-page">
      {/* Hero Section */}
      <section className="hero">
        <div className="hero-content">
          <div className="hero-text">
            <h1 className="hero-title">
              Welcome to MunSU E-Learn
              <span className="gradient-text"> Master Technology Skills</span>
            </h1>
            <p className="hero-subtitle">
              Misamis University's comprehensive e-learning platform. Gain professional certifications 
              in networking, development, security, and more. Learn from expert-designed courses.
            </p>
            <div className="hero-actions">
              {user ? (
                <>
                  <Link to="/dashboard" className="btn-primary-large">
                    Go to Dashboard
                    <ArrowRight size={20} />
                  </Link>
                  <Link to="/courses" className="btn-secondary-large">
                    Browse Courses
                  </Link>
                </>
              ) : (
                <>
                  <button onClick={() => openAuthModal('register')} className="btn-primary-large">
                    Get Started Free
                    <ArrowRight size={20} />
                  </button>
                  <Link to="/courses" className="btn-secondary-large">
                    Explore Courses
                  </Link>
                </>
              )}
            </div>
            <div className="hero-stats">
              <div className="stat-item">
                <div className="stat-number">{courses?.data?.length || 5}+</div>
                <div className="stat-label">Courses</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">{certifications?.data?.length || 4}</div>
                <div className="stat-label">Certifications</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">100+</div>
                <div className="stat-label">Hours Content</div>
              </div>
            </div>
          </div>
          <div className="hero-image">
            <div className="hero-card">
              <div className="card-icon">
                <Award size={48} />
              </div>
              <h3>Industry Recognized</h3>
              <p>Professional certifications that are globally recognized and validate your expertise</p>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="features">
        <h2 className="section-title">Why Choose Our Platform</h2>
        <div className="features-grid">
          <div className="feature-card">
            <div className="feature-icon">
              <BookOpen size={32} />
            </div>
            <h3>Comprehensive Courses</h3>
            <p>Step-by-step training covering all exam objectives with hands-on labs</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <Award size={32} />
            </div>
            <h3>Certification Prep</h3>
            <p>Prepare for CCNA, CCNP, DevNet, and CyberOps certification exams</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <Users size={32} />
            </div>
            <h3>Expert Instructors</h3>
            <p>Learn from certified professionals with real-world experience</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon">
              <TrendingUp size={32} />
            </div>
            <h3>Track Progress</h3>
            <p>Monitor your learning journey with detailed progress tracking</p>
          </div>
        </div>
      </section>

      {/* Certifications Section */}
      <section className="certifications-preview">
        <h2 className="section-title">Popular Certification Paths</h2>
        <div className="cert-cards">
          {certifications?.data?.slice(0, 3).map((cert) => (
            <div key={cert.id} className={`cert-card ${cert.code === 'DEVNET-200-901' ? 'featured' : ''}`}>
              {cert.code === 'DEVNET-200-901' && <div className="featured-badge">Most Popular</div>}
              <div className="cert-badge">
                <Award size={40} />
              </div>
              <h3>{cert.name}</h3>
              <p className="cert-desc">{cert.description?.substring(0, 80)}...</p>
              <div className="cert-meta">
                <span className="cert-level">{cert.level}</span>
                <span className="cert-duration">{cert.duration_months} months</span>
              </div>
              <ul className="cert-features">
                <li><CheckCircle size={16} /> {cert.courses_count} Course{cert.courses_count !== 1 ? 's' : ''} Available</li>
                <li><CheckCircle size={16} /> Exam Code: {cert.code}</li>
                <li><CheckCircle size={16} /> {cert.category}</li>
              </ul>
              <Link to="/certifications" className="cert-link">
                Learn More <ArrowRight size={16} />
              </Link>
            </div>
          ))}
        </div>
        <div className="cta-center">
          <Link to="/certifications" className="btn-outline-large">
            View All Certifications
          </Link>
        </div>
      </section>

      {/* Featured Courses Section */}
      <section className="featured-courses">
        <h2 className="section-title">Featured Courses</h2>
        <p className="section-subtitle">Start learning with our most popular courses</p>
        <div className="courses-grid">
          {courses?.data?.map((course) => {
            // Calculate total estimated time from sections
            let totalEstimatedMinutes = 0;
            course?.modules?.forEach(module => {
              module?.lessons?.forEach(lesson => {
                lesson?.sections?.forEach(section => {
                  totalEstimatedMinutes += section.estimated_minutes || 0;
                });
              });
            });
            const estimatedHours = (totalEstimatedMinutes / 60).toFixed(1);
            
            return (
              <div key={course.id} className="course-card-home">
                <div className="course-thumbnail">
                  {course.thumbnail_url ? (
                    <img src={getImageUrl(course.thumbnail_url)} alt={course.title} />
                  ) : (
                    <div className="thumbnail-placeholder">
                      <BookOpen size={48} />
                    </div>
                  )}
                  <span className={`difficulty-badge ${course.difficulty_level}`}>
                    {course.difficulty_level}
                  </span>
                </div>
                <div className="course-card-content">
                  <h3>{course.title}</h3>
                  <p>{course.description?.substring(0, 120)}...</p>
                  <div className="course-meta">
                    <span><Clock size={16} /> {estimatedHours > 0 ? `${estimatedHours}h` : 'N/A'}</span>
                    <span><BarChart size={16} /> {course.modules_count || 0} modules</span>
                  </div>
                  <Link to={`/courses/${course.slug}`} className="course-link">
                    View Course <ArrowRight size={16} />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
        <div className="cta-center">
          <Link to="/courses" className="btn-primary-large">
            Browse All Courses
            <ArrowRight size={20} />
          </Link>
        </div>
      </section>

      {/* CTA Section */}
      <section className="cta-section">
        <div className="cta-content">
          <h2>Ready to Start Your Journey?</h2>
          <p>Join thousands of IT professionals advancing their careers with Cisco certifications</p>
          {!user && (
            <button onClick={() => openAuthModal('register')} className="btn-primary-large">
              Create Free Account
              <ArrowRight size={20} />
            </button>
          )}
        </div>
      </section>

      <AuthModal 
        isOpen={isAuthModalOpen} 
        onClose={() => setIsAuthModalOpen(false)} 
        defaultTab={authModalTab}
      />
    </div>
  );
}

export default Home;
