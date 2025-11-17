import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { BookOpen, Users, Award, TrendingUp, Settings, Shield, Eye } from 'lucide-react';
import api from '../lib/api';
import './Dashboard.css';

function AdminDashboard() {
  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ['admin-teachers'],
    queryFn: async () => {
      const response = await api.get('/admin/users', {
        params: { role: 'instructor' }
      });
      return response.data;
    },
  });

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ['admin-courses'],
    queryFn: async () => {
      const response = await api.get('/courses');
      return response.data;
    },
  });

  const { data: certifications, isLoading: certsLoading } = useQuery({
    queryKey: ['admin-certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  if (usersLoading || coursesLoading || certsLoading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  const totalTeachers = users?.data?.length || 0;
  const totalCourses = courses?.data?.length || 0;
  const publishedCourses = courses?.data?.filter(c => c.is_published)?.length || 0;
  const totalCertifications = certifications?.data?.length || 0;
  const totalStudents = courses?.data?.reduce((sum, course) => sum + (course.enrollments_count || 0), 0);

  return (
    <div className="dashboard admin-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="dashboard-subtitle">Teacher Monitoring & Platform Overview</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-primary">
          <Users className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{totalTeachers}</div>
            <div className="stat-label">Total Teachers</div>
          </div>
        </div>

        <div className="stat-card stat-success">
          <BookOpen className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{totalCourses}</div>
            <div className="stat-label">Total Courses</div>
          </div>
        </div>

        <div className="stat-card stat-info">
          <Award className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{totalCertifications}</div>
            <div className="stat-label">Certifications</div>
          </div>
        </div>

        <div className="stat-card stat-warning">
          <TrendingUp className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{totalStudents}</div>
            <div className="stat-label">Total Enrollments</div>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-section">
          <div className="section-header">
            <h2>Teachers & Their Courses</h2>
            <Link to="/admin/users" className="link-all">View All Teachers</Link>
          </div>
          {users?.data?.length > 0 ? (
            <div className="admin-table">
              <table>
                <thead>
                  <tr>
                    <th>Teacher</th>
                    <th>Email</th>
                    <th>Courses</th>
                    <th>Total Students</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.data.slice(0, 10).map((teacher) => {
                    const teacherCourses = courses?.data?.filter(c => c.instructor_id === teacher.id) || [];
                    const studentCount = teacherCourses.reduce((sum, c) => sum + (c.enrollments_count || 0), 0);
                    
                    return (
                      <tr key={teacher.id}>
                        <td>
                          <div className="teacher-cell">
                            <div className="teacher-avatar">
                              {teacher.name?.charAt(0).toUpperCase()}
                            </div>
                            <span className="teacher-name">{teacher.name}</span>
                          </div>
                        </td>
                        <td>{teacher.email}</td>
                        <td>
                          <span className="badge badge-info">
                            {teacherCourses.length} courses
                          </span>
                        </td>
                        <td>{studentCount} students</td>
                        <td>
                          <span className="status-badge published">
                            Active
                          </span>
                        </td>
                        <td>
                          <div className="action-buttons">
                            <Link to={`/admin/teachers/${teacher.id}`} className="btn-icon" title="View Details">
                              <Eye size={16} />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No teachers yet.</p>
            </div>
          )}
        </section>

        <section className="dashboard-section">
          <div className="section-header">
            <h2>Platform Overview</h2>
            <Link to="/courses" className="link-all">View All Courses</Link>
          </div>
          {courses?.data?.length > 0 ? (
            <div className="admin-table">
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Teacher</th>
                    <th>Difficulty</th>
                    <th>Students</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.data.slice(0, 5).map((course) => {
                    const instructor = users?.data?.find(u => u.id === course.instructor_id);
                    return (
                      <tr key={course.id}>
                        <td>
                          <div className="course-cell">
                            <img 
                              src={course.thumbnail_url || '/placeholder.jpg'} 
                              alt={course.title}
                              className="table-thumb"
                            />
                            <span className="course-name">{course.title}</span>
                          </div>
                        </td>
                        <td>{instructor?.name || 'N/A'}</td>
                        <td>
                          <span className={`badge badge-${course.difficulty_level.toLowerCase()}`}>
                            {course.difficulty_level}
                          </span>
                        </td>
                        <td>{course.enrollments_count || 0}</td>
                        <td>
                          <span className={`status-badge ${course.is_published ? 'published' : 'draft'}`}>
                            {course.is_published ? 'Published' : 'Draft'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No courses available.</p>
            </div>
          )}
        </section>
      </div>

      <section className="quick-links">
        <h2>Admin Tools</h2>
        <div className="quick-grid">
          <Link to="/admin/users" className="quick-card">
            <Users size={32} />
            <h3>Manage Teachers</h3>
            <p>View and manage teacher accounts</p>
          </Link>
          <Link to="/admin/certifications" className="quick-card">
            <Award size={32} />
            <h3>Manage Certifications</h3>
            <p>Create and edit certifications</p>
          </Link>
          <Link to="/admin/certification-settings" className="quick-card">
            <Settings size={32} />
            <h3>Certification Settings</h3>
            <p>Manage levels and categories</p>
          </Link>
          <Link to="/courses" className="quick-card">
            <BookOpen size={32} />
            <h3>View All Courses</h3>
            <p>Browse all platform courses</p>
          </Link>
          <Link to="/admin/settings" className="quick-card">
            <Settings size={32} />
            <h3>Platform Settings</h3>
            <p>Configure platform settings</p>
          </Link>
        </div>
      </section>
    </div>
  );
}

export default AdminDashboard;
