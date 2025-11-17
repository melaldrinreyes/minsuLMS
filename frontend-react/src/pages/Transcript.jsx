import { useQuery } from '@tanstack/react-query';
import { FileText, TrendingUp, Award, Clock, CheckCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../lib/api';
import './Transcript.css';

function Transcript() {
  const { data: enrollments, isLoading } = useQuery({
    queryKey: ['my-enrollments'],
    queryFn: async () => {
      const response = await api.get('/enrollments');
      return response.data;
    }
  });

  const { data: certificates } = useQuery({
    queryKey: ['certificates'],
    queryFn: async () => {
      const response = await api.get('/certificates');
      return response.data;
    }
  });

  // Calculate GPA
  const calculateGPA = () => {
    if (!certificates || certificates.length === 0) return 0;
    
    const gradePoints = {
      'A': 4.0,
      'B': 3.0,
      'C': 2.0,
      'D': 1.0,
      'F': 0.0
    };
    
    const totalPoints = certificates.reduce((sum, cert) => {
      return sum + (gradePoints[cert.grade_letter] || 0);
    }, 0);
    
    return (totalPoints / certificates.length).toFixed(2);
  };

  // Calculate total hours
  const totalHours = enrollments?.reduce((sum, enrollment) => {
    return sum + (enrollment.course.estimated_hours || 0);
  }, 0) || 0;

  const completedCourses = enrollments?.filter(e => e.completed_at)?.length || 0;
  const inProgressCourses = enrollments?.filter(e => !e.completed_at && e.progress_percentage > 0)?.length || 0;

  if (isLoading) {
    return <div className="loading">Loading transcript...</div>;
  }

  return (
    <div className="transcript-page">
      <div className="page-header">
        <div className="header-content">
          <FileText size={40} className="header-icon" />
          <div>
            <h1>Academic Transcript</h1>
            <p>Your complete academic record and course history</p>
          </div>
        </div>
      </div>

      <div className="transcript-stats">
        <div className="stat-card">
          <div className="stat-icon">
            <TrendingUp size={28} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{calculateGPA()}</div>
            <div className="stat-label">GPA</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <CheckCircle size={28} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{completedCourses}</div>
            <div className="stat-label">Completed</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Clock size={28} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{inProgressCourses}</div>
            <div className="stat-label">In Progress</div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon">
            <Award size={28} />
          </div>
          <div className="stat-content">
            <div className="stat-value">{certificates?.length || 0}</div>
            <div className="stat-label">Certificates</div>
          </div>
        </div>
      </div>

      <div className="transcript-table-container">
        <h2>Course History</h2>
        <table className="transcript-table">
          <thead>
            <tr>
              <th>Course</th>
              <th>Enrolled</th>
              <th>Completed</th>
              <th>Progress</th>
              <th>Grade</th>
              <th>Status</th>
              <th>Certificate</th>
            </tr>
          </thead>
          <tbody>
            {enrollments?.map((enrollment) => {
              const cert = certificates?.find(c => c.enrollment_id === enrollment.id);
              
              return (
                <tr key={enrollment.id}>
                  <td>
                    <Link to={`/learn/${enrollment.id}`} className="course-link">
                      {enrollment.course.title}
                    </Link>
                  </td>
                  <td>
                    {new Date(enrollment.enrolled_at || enrollment.created_at).toLocaleDateString()}
                  </td>
                  <td>
                    {enrollment.completed_at 
                      ? new Date(enrollment.completed_at).toLocaleDateString()
                      : '-'}
                  </td>
                  <td>
                    <div className="progress-cell">
                      <div className="progress-bar-small">
                        <div 
                          className="progress-fill-small" 
                          style={{ width: `${enrollment.progress_percentage || 0}%` }}
                        />
                      </div>
                      <span className="progress-text-small">
                        {enrollment.progress_percentage || 0}%
                      </span>
                    </div>
                  </td>
                  <td>
                    {cert ? (
                      <span className={`grade-badge grade-${cert.grade_letter.toLowerCase()}`}>
                        {cert.grade_letter}
                      </span>
                    ) : (
                      <span className="grade-badge grade-pending">-</span>
                    )}
                  </td>
                  <td>
                    <span className={`status-badge ${
                      enrollment.completed_at ? 'completed' : 
                      enrollment.progress_percentage > 0 ? 'in-progress' : 'not-started'
                    }`}>
                      {enrollment.completed_at ? 'Completed' : 
                       enrollment.progress_percentage > 0 ? 'In Progress' : 'Not Started'}
                    </span>
                  </td>
                  <td>
                    {cert ? (
                      <Link to="/certificates" className="cert-link">
                        <Award size={16} />
                        View
                      </Link>
                    ) : (
                      <span className="text-muted">-</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Transcript;
