import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Filter, Users, BookOpen, TrendingUp, Mail, Calendar } from 'lucide-react';
import api from '../lib/api';
import './Dashboard.css';

function InstructorStudents() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourse, setFilterCourse] = useState('all');

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ['instructor-courses'],
    queryFn: async () => {
      const response = await api.get('/courses');
      return response.data;
    },
  });

  const { data: enrollments, isLoading: enrollmentsLoading } = useQuery({
    queryKey: ['instructor-enrollments', filterCourse],
    queryFn: async () => {
      const response = await api.get('/instructor/enrollments', {
        params: {
          course_id: filterCourse === 'all' ? undefined : filterCourse,
        },
      });
      return response.data;
    },
  });

  if (coursesLoading || enrollmentsLoading) {
    return <div className="loading">Loading students...</div>;
  }

  const filteredEnrollments = enrollments?.filter(enrollment => {
    const student = enrollment.user;
    const course = enrollment.course;
    const searchLower = searchTerm.toLowerCase();
    
    return (
      student.name.toLowerCase().includes(searchLower) ||
      student.email.toLowerCase().includes(searchLower) ||
      course.title.toLowerCase().includes(searchLower)
    );
  }) || [];

  const totalStudents = new Set(enrollments?.map(e => e.user.id) || []).size;
  const activeStudents = enrollments?.filter(e => e.last_accessed_at).length || 0;
  const averageProgress = enrollments?.length > 0
    ? Math.round(enrollments.reduce((sum, e) => sum + (e.progress_percentage || 0), 0) / enrollments.length)
    : 0;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>My Students</h1>
          <p className="dashboard-subtitle">Students enrolled in your courses only</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <Users className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{totalStudents}</div>
            <div className="stat-label">Total Students</div>
          </div>
        </div>

        <div className="stat-card">
          <TrendingUp className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{activeStudents}</div>
            <div className="stat-label">Active Students</div>
          </div>
        </div>

        <div className="stat-card">
          <BookOpen className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{enrollments?.length || 0}</div>
            <div className="stat-label">Total Enrollments</div>
          </div>
        </div>

        <div className="stat-card">
          <TrendingUp className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{averageProgress}%</div>
            <div className="stat-label">Avg Progress</div>
          </div>
        </div>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search students..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <Filter size={20} />
          <select value={filterCourse} onChange={(e) => setFilterCourse(e.target.value)}>
            <option value="all">All Courses</option>
            {courses?.data?.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="dashboard-section">
        <h2>Student Enrollments</h2>
        {filteredEnrollments.length > 0 ? (
          <div className="data-table">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Course</th>
                  <th>Enrolled</th>
                  <th>Progress</th>
                  <th>Last Active</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredEnrollments.map((enrollment) => (
                  <tr key={enrollment.id}>
                    <td>
                      <div className="user-cell">
                        <div className="user-avatar">
                          {enrollment.user.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="user-name">{enrollment.user.name}</div>
                          <div className="user-email">{enrollment.user.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="course-cell">
                        <div className="course-title">{enrollment.course.title}</div>
                        <div className="course-cert">{enrollment.course.certification?.name}</div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Calendar size={14} />
                        {new Date(enrollment.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div className="progress-cell">
                        <div className="progress-bar">
                          <div 
                            className="progress-fill" 
                            style={{ width: `${enrollment.progress_percentage || 0}%` }}
                          />
                        </div>
                        <span className="progress-text">{enrollment.progress_percentage || 0}%</span>
                      </div>
                    </td>
                    <td>
                      {enrollment.last_accessed_at
                        ? new Date(enrollment.last_accessed_at).toLocaleDateString()
                        : 'Never'}
                    </td>
                    <td>
                      <span className={`status-badge ${enrollment.completed_at ? 'published' : enrollment.progress_percentage > 0 ? 'in-progress' : 'draft'}`}>
                        {enrollment.completed_at ? 'Completed' : enrollment.progress_percentage > 0 ? 'In Progress' : 'Not Started'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <Users size={48} />
            <h3>No students found</h3>
            <p>No students have enrolled in your courses yet.</p>
          </div>
        )}
      </section>
    </div>
  );
}

export default InstructorStudents;
