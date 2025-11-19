import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Award, TrendingUp, UserCheck, Download } from 'lucide-react';
import api from '../lib/api';
import './Dashboard.css';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

// Helper to get full image URL
const getImageUrl = (url) => {
  if (!url) return '/placeholder.jpg';
  if (url.startsWith('http')) return url;
  if (url.startsWith('/storage')) return `${API_BASE_URL}${url}`;
  return url;
};

function StudentDashboard() {
  const queryClient = useQueryClient();
  
  const { data: dashboard, isLoading, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () => {
      console.log('=== FETCHING DASHBOARD DATA ===');
      console.log('Token from localStorage:', localStorage.getItem('token'));
      console.log('User from localStorage:', localStorage.getItem('user'));
      
      const response = await api.get('/dashboard');
      console.log('📚 Dashboard response:', response.data);
      return response.data;
    },
  });

  // Log any errors
  if (error) {
    console.error('📚 Enrollment data error:', error);
    console.error('📚 Error response:', error.response);
  }

  const generateCertificateMutation = useMutation({
    mutationFn: async (enrollmentId) => {
      const response = await api.post(`/certificates/generate/${enrollmentId}`);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboard']);
      queryClient.invalidateQueries(['certificates']);
      alert('Certificate generated successfully!');
    },
    onError: (error) => {
      alert(error.response?.data?.message || 'Failed to generate certificate');
    }
  });

  if (isLoading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="error-container" style={{
          padding: '20px',
          background: '#fee',
          border: '1px solid #fcc',
          borderRadius: '8px',
          margin: '20px 0'
        }}>
          <h2>⚠️ Authentication Error</h2>
          <p>Unable to load dashboard data. Please try logging out and logging back in.</p>
          <pre style={{
            background: '#fafafa',
            padding: '10px',
            borderRadius: '4px',
            overflow: 'auto',
            fontSize: '12px'
          }}>
            {JSON.stringify(error.response?.data || error.message, null, 2)}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <h1>My Learning Dashboard</h1>

      <div className="stats-grid">
        <div className="stat-card">
          <BookOpen className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{dashboard?.enrollments?.length || 0}</div>
            <div className="stat-label">Active Courses</div>
          </div>
        </div>

        <div className="stat-card">
          <Award className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{dashboard?.completed_courses || 0}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>

        <div className="stat-card">
          <Clock className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{dashboard?.total_hours_spent || 0}h</div>
            <div className="stat-label">Hours Learned</div>
          </div>
        </div>

        <div className="stat-card">
          <TrendingUp className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{dashboard?.certifications_earned?.length || 0}</div>
            <div className="stat-label">Certifications</div>
          </div>
        </div>
      </div>

      <div className="dashboard-sections">
        <section className="my-courses">
          <h2>My Courses</h2>
          {dashboard?.enrollments?.length > 0 ? (
            <div className="course-list">
              {dashboard.enrollments.map((enrollment) => (
                <div key={enrollment.id} className="course-card">
                  <img
                    src={getImageUrl(enrollment.course.thumbnail_url)}
                    alt={enrollment.course.title}
                    className="course-thumbnail"
                  />
                  <div className="course-info">
                    <h3>{enrollment.course.title}</h3>
                    {enrollment.course.instructor && (
                      <div className="course-instructor">
                        <UserCheck size={16} />
                        <span>Instructor: {enrollment.course.instructor.name}</span>
                      </div>
                    )}
                    <div className="progress-bar">
                      <div
                        className="progress-fill"
                        style={{ width: `${enrollment.progress_percentage}%` }}
                      />
                    </div>
                    <p className="progress-text">{enrollment.progress_percentage}% Complete</p>
                    
                    {enrollment.progress_percentage === 100 && !enrollment.certificate_issued ? (
                      <button 
                        onClick={() => generateCertificateMutation.mutate(enrollment.id)}
                        disabled={generateCertificateMutation.isPending}
                        className="btn-certificate"
                      >
                        <Download size={16} />
                        {generateCertificateMutation.isPending ? 'Generating...' : 'Get Certificate'}
                      </button>
                    ) : enrollment.certificate_issued ? (
                      <Link to="/certificates" className="btn-view-certificate">
                        <Award size={16} />
                        View Certificate
                      </Link>
                    ) : (
                      <Link to={`/learn/${enrollment.id}`} className="btn-continue">
                        Continue Learning
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>You haven't enrolled in any courses yet.</p>
              <Link to="/courses" className="btn-primary">
                Browse Courses
              </Link>
            </div>
          )}
        </section>

        {dashboard?.recent_progress?.length > 0 && (
          <section className="recent-activity">
            <h2>Recent Activity</h2>
            <div className="activity-list">
              {dashboard.recent_progress.map((progress) => (
                <div key={progress.id} className="activity-item">
                  <div className="activity-icon">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <div className="activity-title">{progress.lesson.title}</div>
                    <div className="activity-course">
                      {progress.lesson.module.course.title}
                    </div>
                  </div>
                  <div className="activity-status">{progress.status}</div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default StudentDashboard;
