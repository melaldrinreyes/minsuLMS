import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Save, X } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import './AdminPages.css';

function CourseCreate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [error, setError] = useState('');

  const { data: certifications, isLoading: certsLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  const { data: instructors, isLoading: instructorsLoading } = useQuery({
    queryKey: ['instructors'],
    queryFn: async () => {
      const response = await api.get('/admin/users?role=instructor');
      return response.data;
    },
    enabled: user?.role === 'admin',
  });

  const [formData, setFormData] = useState({
    certification_id: '',
    instructor_id: '',
    title: '',
    slug: '',
    description: '',
    learning_objectives: '',
    difficulty_level: 'Beginner',
    estimated_hours: '',
    thumbnail_url: '',
    thumbnail_file: null, // Add thumbnail file
    materials: [],
    is_published: true,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        if (key === 'materials' && data.materials.length > 0) {
          data.materials.forEach(file => {
            formData.append('materials[]', file);
          });
        } else if (key === 'thumbnail_file' && data.thumbnail_file) {
          formData.append('thumbnail_file', data.thumbnail_file);
        } else if (key !== 'materials' && key !== 'thumbnail_file') {
          formData.append(key, data[key]);
        }
      });
      
      const response = await api.post('/courses', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['instructor-courses']);
      queryClient.invalidateQueries(['admin-courses']);
      navigate('/admin/courses');
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Failed to create course');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    
    // Auto-generate slug from title if not provided
    const slug = formData.slug || formData.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    createMutation.mutate({ ...formData, slug });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleTitleChange = (e) => {
    const title = e.target.value;
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    setFormData(prev => ({
      ...prev,
      title,
      slug
    }));
  };

  if (certsLoading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <h1>Create New Course</h1>
          <p className="page-subtitle">Add a new course to the platform</p>
        </div>
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <X size={20} />
          Cancel
        </button>
      </div>

      {error && (
        <div className="alert alert-error">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="admin-form">
        <div className="form-group">
          <label htmlFor="certification_id">Certification *</label>
          <select
            id="certification_id"
            name="certification_id"
            value={formData.certification_id}
            onChange={handleChange}
            required
          >
            <option value="">Select Certification</option>
            {certifications?.data?.map((cert) => (
              <option key={cert.id} value={cert.id}>
                {cert.name}
              </option>
            ))}
          </select>
        </div>

        {user?.role === 'admin' && (
          <div className="form-group">
            <label htmlFor="instructor_id">Assign Instructor (Optional)</label>
            <select
              id="instructor_id"
              name="instructor_id"
              value={formData.instructor_id}
              onChange={handleChange}
            >
              <option value="">No instructor assigned</option>
              {instructors?.data?.map((instructor) => (
                <option key={instructor.id} value={instructor.id}>
                  {instructor.name} ({instructor.email})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="title">Course Title *</label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleTitleChange}
            placeholder="e.g., CCNA 200-301 Complete Course"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="slug">URL Slug *</label>
          <input
            type="text"
            id="slug"
            name="slug"
            value={formData.slug}
            onChange={handleChange}
            placeholder="e.g., ccna-200-301-complete"
            required
          />
          <small style={{ color: '#666', fontSize: '0.875rem' }}>
            Auto-generated from title. Can be customized.
          </small>
        </div>

        <div className="form-group">
          <label htmlFor="description">Description *</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            rows="4"
            placeholder="Describe what students will learn in this course..."
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="learning_objectives">Learning Objectives</label>
          <textarea
            id="learning_objectives"
            name="learning_objectives"
            value={formData.learning_objectives}
            onChange={handleChange}
            rows="3"
            placeholder="List the key learning objectives for this course..."
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="difficulty_level">Difficulty Level *</label>
            <select
              id="difficulty_level"
              name="difficulty_level"
              value={formData.difficulty_level}
              onChange={handleChange}
              required
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="estimated_hours">Estimated Hours *</label>
            <input
              type="number"
              id="estimated_hours"
              name="estimated_hours"
              value={formData.estimated_hours}
              onChange={handleChange}
              min="1"
              placeholder="e.g., 40"
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="thumbnail_url">Thumbnail Image</label>
          <div style={{marginBottom: '10px'}}>
            <input
              type="file"
              id="thumbnail_file"
              name="thumbnail_file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  setFormData({...formData, thumbnail_file: file, thumbnail_url: ''});
                }
              }}
            />
            <small style={{display: 'block', marginTop: '5px', color: '#666'}}>
              Upload an image file (JPG, PNG, GIF, etc.)
            </small>
          </div>
          
          <div style={{marginTop: '15px', paddingTop: '15px', borderTop: '1px solid #e0e0e0'}}>
            <label style={{fontSize: '14px', color: '#666', marginBottom: '5px', display: 'block'}}>
              Or enter image URL:
            </label>
            <input
              type="url"
              id="thumbnail_url"
              name="thumbnail_url"
              value={formData.thumbnail_url}
              onChange={(e) => {
                setFormData({...formData, thumbnail_url: e.target.value, thumbnail_file: null});
              }}
              placeholder="https://example.com/image.jpg"
              disabled={!!formData.thumbnail_file}
            />
          </div>
          
          {formData.thumbnail_file && (
            <div style={{marginTop: '10px', padding: '10px', background: '#f0f9ff', borderRadius: '4px'}}>
              <small style={{color: '#0369a1'}}>
                ✓ Image file selected: {formData.thumbnail_file.name}
              </small>
            </div>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="materials">Course Materials (PDF, DOC, PPT, ZIP, etc.)</label>
          <input
            type="file"
            id="materials"
            name="materials"
            multiple
            accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.rar"
            onChange={(e) => setFormData({...formData, materials: Array.from(e.target.files)})}
          />
          <small style={{display: 'block', marginTop: '5px', color: '#666'}}>
            Upload files that students can download throughout the course
          </small>
        </div>

        <div className="form-group-checkbox">
          <label>
            <input
              type="checkbox"
              name="is_published"
              checked={formData.is_published}
              onChange={handleChange}
            />
            <span>Publish immediately (make visible to students)</span>
          </label>
        </div>

        <div className="form-actions">
          <button
            type="submit"
            className="btn-primary"
            disabled={createMutation.isPending}
          >
            <Save size={20} />
            {createMutation.isPending ? 'Creating...' : 'Create Course'}
          </button>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
            disabled={createMutation.isPending}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export default CourseCreate;
