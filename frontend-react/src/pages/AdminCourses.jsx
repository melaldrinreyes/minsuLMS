import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Edit, Trash2, Plus, Search, Filter, Settings } from 'lucide-react';
import api from '../lib/api';
import './AdminPages.css';

function AdminCourses() {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const queryClient = useQueryClient();

  const { data: courses, isLoading } = useQuery({
    queryKey: ['admin-courses', searchTerm, filterStatus],
    queryFn: async () => {
      const response = await api.get('/courses', {
        params: {
          search: searchTerm,
          is_published: filterStatus === 'all' ? undefined : filterStatus === 'published',
        },
      });
      return response.data;
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/courses/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-courses']);
    },
  });

  if (isLoading) {
    return <div className="loading">Loading courses...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1>Manage Courses</h1>
          <p className="page-subtitle">Create and manage all courses</p>
        </div>
        <Link to="/admin/courses/create" className="btn-primary">
          <Plus size={20} />
          Create Course
        </Link>
      </div>

      <div className="filters-bar">
        <div className="search-box">
          <Search size={20} />
          <input
            type="text"
            placeholder="Search courses..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <Filter size={20} />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
            <option value="all">All Status</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
      </div>

      <div className="data-table">
        <table>
          <thead>
            <tr>
              <th>Course</th>
              <th>Certification</th>
              <th>Difficulty</th>
              <th>Duration</th>
              <th>Enrollments</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {courses?.data?.map((course) => (
              <tr key={course.id}>
                <td>
                  <div className="table-cell-media">
                    <img src={course.thumbnail_url || '/placeholder.jpg'} alt={course.title} />
                    <span>{course.title}</span>
                  </div>
                </td>
                <td>{course.certification?.name || 'N/A'}</td>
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
                    <Link to={`/admin/courses/${course.slug}/modules`} className="btn-icon btn-view" title="Manage Modules">
                      <Settings size={16} />
                    </Link>
                    <Link to={`/admin/courses/${course.slug}/edit`} className="btn-icon btn-edit" title="Edit Course">
                      <Edit size={16} />
                    </Link>
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this course?')) {
                          deleteMutation.mutate(course.id);
                        }
                      }}
                      className="btn-icon btn-delete"
                      title="Delete Course"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminCourses;
