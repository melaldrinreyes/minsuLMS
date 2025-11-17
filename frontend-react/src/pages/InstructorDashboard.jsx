import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { BookOpen, Users, TrendingUp, FileText, Edit, Plus, Trash2 } from 'lucide-react';
import api from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import './Dashboard.css';

function InstructorDashboard() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [deleteDialog, setDeleteDialog] = useState({ isOpen: false, course: null });

  const { data: courses, isLoading: coursesLoading } = useQuery({
    queryKey: ['instructor-courses'],
    queryFn: async () => {
      const response = await api.get('/courses', {
        params: { manage: true }
      });
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (courseId) => {
      await api.delete(`/courses/${courseId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['instructor-courses']);
      toast.success('Course deleted successfully!');
    },
    onError: (error) => {
      toast.error(error.response?.data?.message || 'Failed to delete course');
    },
  });

  const handleDeleteClick = (course) => {
    setDeleteDialog({ isOpen: true, course });
  };

  const handleDeleteConfirm = () => {
    if (deleteDialog.course) {
      deleteMutation.mutate(deleteDialog.course.id);
    }
  };

  const { data: certifications, isLoading: certsLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  if (coursesLoading || certsLoading) {
    return <div className="loading">Loading dashboard...</div>;
  }

  const totalCourses = courses?.data?.length || 0;
  const publishedCourses = courses?.data?.filter(c => c.is_published)?.length || 0;
  const totalStudents = courses?.data?.reduce((sum, course) => sum + (course.enrollments_count || 0), 0);

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Instructor Dashboard</h1>
          <p className="dashboard-subtitle">Manage your courses and students</p>
        </div>
        <Link to="/instructor/courses/create" className="btn-primary">
          <Plus size={20} />
          Create New Course
        </Link>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <BookOpen className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{totalCourses}</div>
            <div className="stat-label">Total Courses</div>
          </div>
        </div>

        <div className="stat-card">
          <FileText className="stat-icon" size={32} />
          <div>
            <div className="stat-value">{publishedCourses}</div>
            <div className="stat-label">Published</div>
          </div>
        </div>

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
            <div className="stat-value">{certifications?.data?.length || 0}</div>
            <div className="stat-label">Certifications</div>
          </div>
        </div>
      </div>

      <div className="dashboard-sections">
        <section className="my-courses">
          <div className="section-header">
            <h2>My Courses</h2>
            <p className="section-subtitle">Courses assigned to you as instructor</p>
          </div>
          {courses?.data?.length > 0 ? (
            <div className="courses-table">
              <table>
                <thead>
                  <tr>
                    <th>Course</th>
                    <th>Difficulty</th>
                    <th>Duration</th>
                    <th>Students</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.data.map((course) => (
                    <tr key={course.id}>
                      <td>
                        <div className="course-cell">
                          <img 
                            src={course.thumbnail_url || '/placeholder.jpg'} 
                            alt={course.title}
                            className="course-thumb"
                          />
                          <div>
                            <div className="course-title">{course.title}</div>
                            <div className="course-cert">{course.certification?.name}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className={`badge badge-${course.difficulty_level.toLowerCase()}`}>
                          {course.difficulty_level}
                        </span>
                      </td>
                      <td>{course.estimated_hours}h</td>
                      <td>{course.enrollments_count || 0}</td>
                      <td>
                        <span className={`status-badge ${course.is_published ? 'published' : 'draft'}`}>
                          {course.is_published ? 'Published' : 'Draft'}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <Link to={`/courses/${course.slug}`} className="btn-small">
                            View
                          </Link>
                          <Link to={`/courses/${course.slug}/modules`} className="btn-small">
                            <BookOpen size={16} />
                            Content
                          </Link>
                          <Link to={`/courses/${course.slug}/edit`} className="btn-small btn-edit">
                            <Edit size={16} />
                            Edit
                          </Link>
                          <button 
                            onClick={() => handleDeleteClick(course)} 
                            className="btn-small btn-danger"
                            disabled={deleteMutation.isPending}
                          >
                            <Trash2 size={16} />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <BookOpen size={48} />
              <h3>No Courses Assigned</h3>
              <p>You don't have any courses assigned to you yet.</p>
              <p>Contact the administrator to be assigned as an instructor for courses.</p>
            </div>
          )}
        </section>

        <section className="recent-activity">
          <h2>Quick Actions</h2>
          <div className="quick-actions">
            <Link to="/instructor/courses/create" className="action-card">
              <Plus size={32} />
              <h3>Create Course</h3>
              <p>Start a new course</p>
            </Link>
            <Link to="/certifications" className="action-card">
              <BookOpen size={32} />
              <h3>View Certifications</h3>
              <p>Browse all certifications</p>
            </Link>
            <Link to="/instructor/students" className="action-card">
              <Users size={32} />
              <h3>My Students</h3>
              <p>View student progress</p>
            </Link>
          </div>
        </section>
      </div>

      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false, course: null })}
        onConfirm={handleDeleteConfirm}
        title="Delete Course"
        message={`Are you sure you want to delete "${deleteDialog.course?.title}"? This action cannot be undone and will remove all modules, lessons, and student progress.`}
        confirmText="Delete Course"
        cancelText="Cancel"
        type="danger"
      />
    </div>
  );
}

export default InstructorDashboard;
