import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Save, X, Plus, Edit, Trash2, BookOpen, ChevronDown, ChevronRight, List } from 'lucide-react';
import api from '../lib/api';
import './AdminPages.css';

function CourseEdit() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('basic');
  const [expandedModules, setExpandedModules] = useState({});
  const [expandedLessons, setExpandedLessons] = useState({});
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [editingModule, setEditingModule] = useState(null);
  const [editingLesson, setEditingLesson] = useState(null);
  const [editingSection, setEditingSection] = useState(null);
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [selectedLessonId, setSelectedLessonId] = useState(null);

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: ['course', slug],
    queryFn: async () => {
      const response = await api.get(`/courses/${slug}`);
      return response.data;
    },
  });

  const { data: certifications, isLoading: certsLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  const { data: modules, isLoading: modulesLoading } = useQuery({
    queryKey: ['course-modules', course?.id],
    queryFn: async () => {
      const response = await api.get(`/courses/${course.id}/modules`);
      return response.data;
    },
    enabled: !!course?.id && activeTab === 'content',
  });

  const [formData, setFormData] = useState({
    certification_id: '',
    title: '',
    description: '',
    learning_objectives: '',
    difficulty_level: 'Beginner',
    estimated_hours: '',
    thumbnail_url: '',
    thumbnail_file: null,
    is_published: false,
  });

  const [moduleForm, setModuleForm] = useState({
    title: '',
    description: '',
    estimated_hours: '',
    order: '',
    is_published: true,
  });

  const [lessonForm, setLessonForm] = useState({
    title: '',
    content: '',
    type: 'reading',
    video_duration: '',
    order: '',
    is_published: true,
    is_free_preview: false,
  });

  const [sectionForm, setSectionForm] = useState({
    title: '',
    content: '',
    type: 'text',
    video_url: '',
    video_duration: '',
    order: '',
    is_published: true,
  });

  // Update form when course data loads
  useEffect(() => {
    if (course) {
      setFormData({
        certification_id: course.certification_id || '',
        title: course.title || '',
        description: course.description || '',
        learning_objectives: course.learning_objectives || '',
        difficulty_level: course.difficulty_level || 'Beginner',
        estimated_hours: course.estimated_hours || '',
        thumbnail_url: course.thumbnail_url || '',
        thumbnail_file: null,
        is_published: course.is_published || false,
      });
    }
  }, [course]);

  const updateMutation = useMutation({
    mutationFn: async (data) => {
      console.log('=== COURSE UPDATE START ===');
      console.log('Data to update:', data);
      console.log('Has thumbnail_file?', !!data.thumbnail_file);
      
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        if (key === 'thumbnail_file' && data.thumbnail_file) {
          console.log('Adding thumbnail_file:', data.thumbnail_file.name);
          formData.append('thumbnail_file', data.thumbnail_file);
        } else if (key === 'is_published') {
          // Convert boolean to "1" or "0" for Laravel
          formData.append(key, data[key] ? '1' : '0');
        } else if (key !== 'thumbnail_file' && data[key] !== null && data[key] !== '') {
          formData.append(key, data[key]);
        }
      });
      formData.append('_method', 'PUT');
      
      console.log('FormData contents:');
      for (let [key, value] of formData.entries()) {
        console.log(`  ${key}:`, value);
      }
      
      const response = await api.post(`/courses/${course.id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      console.log('✅ Course update response:', response.data);
      return response.data;
    },
    onSuccess: (updatedCourse) => {
      queryClient.invalidateQueries(['course', slug]);
      queryClient.invalidateQueries(['instructor-courses']);
      queryClient.invalidateQueries(['admin-courses']);
      
      // Update form data with new thumbnail URL from server
      if (updatedCourse.thumbnail_url) {
        setFormData(prev => ({
          ...prev,
          thumbnail_url: updatedCourse.thumbnail_url,
          thumbnail_file: null
        }));
      }
      
      setError('Course updated successfully!');
      setTimeout(() => setError(''), 3000);
    },
    onError: (err) => {
      setError(err.response?.data?.message || 'Failed to update course');
    },
  });

  // Module mutations
  const createModuleMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/courses/${course.id}/modules`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowModuleForm(false);
      setModuleForm({ title: '', description: '', estimated_hours: '', order: '', is_published: true });
    },
  });

  const updateModuleMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/modules/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowModuleForm(false);
      setEditingModule(null);
      setModuleForm({ title: '', description: '', estimated_hours: '', order: '', is_published: true });
    },
  });

  const deleteModuleMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/modules/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
    },
  });

  // Lesson mutations
  const createLessonMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/modules/${selectedModuleId}/lessons`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowLessonForm(false);
      setSelectedModuleId(null);
      setLessonForm({ title: '', content: '', type: 'reading', video_duration: '', order: '', is_published: true, is_free_preview: false });
    },
  });

  const updateLessonMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/lessons/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowLessonForm(false);
      setEditingLesson(null);
      setLessonForm({ title: '', content: '', type: 'reading', video_duration: '', order: '', is_published: true, is_free_preview: false });
    },
  });

  const deleteLessonMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/lessons/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
    },
  });

  // Section mutations
  const createSectionMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/lessons/${selectedLessonId}/sections`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowSectionForm(false);
      setSelectedLessonId(null);
      setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_duration: '', order: '', is_published: true });
    },
  });

  const updateSectionMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/lesson-sections/${id}`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowSectionForm(false);
      setEditingSection(null);
      setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_duration: '', order: '', is_published: true });
    },
  });

  const deleteSectionMutation = useMutation({
    mutationFn: async (id) => {
      await api.delete(`/lesson-sections/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    updateMutation.mutate(formData);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const toggleModule = (moduleId) => {
    setExpandedModules(prev => ({ ...prev, [moduleId]: !prev[moduleId] }));
  };

  const toggleLesson = (lessonId) => {
    setExpandedLessons(prev => ({ ...prev, [lessonId]: !prev[lessonId] }));
  };

  const handleModuleSubmit = (e) => {
    e.preventDefault();
    if (editingModule) {
      updateModuleMutation.mutate({ id: editingModule.id, data: moduleForm });
    } else {
      createModuleMutation.mutate(moduleForm);
    }
  };

  const handleLessonSubmit = (e) => {
    e.preventDefault();
    if (editingLesson) {
      updateLessonMutation.mutate({ id: editingLesson.id, data: lessonForm });
    } else {
      createLessonMutation.mutate(lessonForm);
    }
  };

  const handleSectionSubmit = (e) => {
    e.preventDefault();
    if (editingSection) {
      updateSectionMutation.mutate({ id: editingSection.id, data: sectionForm });
    } else {
      createSectionMutation.mutate(sectionForm);
    }
  };

  const handleEditModule = (module) => {
    setEditingModule(module);
    setModuleForm({
      title: module.title,
      description: module.description || '',
      estimated_hours: module.estimated_hours || '',
      order: module.order || '',
      is_published: module.is_published,
    });
    setShowModuleForm(true);
  };

  const handleEditLesson = (lesson) => {
    setEditingLesson(lesson);
    setLessonForm({
      title: lesson.title,
      content: lesson.content || '',
      type: lesson.type,
      video_duration: lesson.video_duration || '',
      order: lesson.order || '',
      is_published: lesson.is_published,
      is_free_preview: lesson.is_free_preview,
    });
    setShowLessonForm(true);
  };

  const handleEditSection = (section) => {
    setEditingSection(section);
    setSectionForm({
      title: section.title,
      content: section.content || '',
      type: section.type,
      video_url: section.video_url || '',
      video_duration: section.video_duration || '',
      order: section.order || '',
      is_published: section.is_published,
    });
    setShowSectionForm(true);
  };

  const handleAddLesson = (moduleId) => {
    setSelectedModuleId(moduleId);
    setEditingLesson(null);
    setLessonForm({ title: '', content: '', type: 'reading', video_duration: '', order: '', is_published: true, is_free_preview: false });
    setShowLessonForm(true);
  };

  const handleAddSection = (lessonId) => {
    setSelectedLessonId(lessonId);
    setEditingSection(null);
    setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_duration: '', order: '', is_published: true });
    setShowSectionForm(true);
  };

  if (courseLoading || certsLoading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <h1>Edit Course: {course?.title}</h1>
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <X size={20} />
          Back
        </button>
      </div>

      {error && (
        <div className={`alert ${error.includes('success') ? 'alert-success' : 'alert-error'}`}>
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="tabs">
        <button
          className={`tab ${activeTab === 'basic' ? 'active' : ''}`}
          onClick={() => setActiveTab('basic')}
        >
          <Save size={16} />
          Basic Info
        </button>
        <button
          className={`tab`}
          onClick={() => navigate(`/courses/${slug}/modules`)}
        >
          <List size={16} />
          Course Content (Modules/Lessons/Sections)
        </button>
      </div>

      {/* Basic Info Tab */}
      {activeTab === 'basic' && (
        <form onSubmit={handleSubmit} className="admin-form">
          <div className="form-group">
            <label htmlFor="certification_id">Certification</label>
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

          <div className="form-group">
            <label htmlFor="title">Course Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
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
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="difficulty_level">Difficulty Level</label>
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
              <label htmlFor="estimated_hours">Estimated Duration</label>
              <input
                type="number"
                id="estimated_hours"
                name="estimated_hours"
                value={formData.estimated_hours}
                onChange={handleChange}
                min="1"
                disabled
                style={{ backgroundColor: '#f5f5f5', cursor: 'not-allowed' }}
              />
              <small style={{ display: 'block', marginTop: '5px', color: '#666', fontSize: '12px' }}>
                ℹ️ Total duration is automatically calculated from the estimated time of all sections in the course.
              </small>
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
            
            {formData.thumbnail_url && !formData.thumbnail_file && (
              <div style={{marginTop: '10px'}}>
                <small style={{color: '#666', display: 'block', marginBottom: '5px'}}>Current thumbnail:</small>
                <img 
                  src={formData.thumbnail_url.startsWith('/storage') 
                    ? `http://localhost:8000${formData.thumbnail_url}` 
                    : formData.thumbnail_url
                  } 
                  alt="Thumbnail preview" 
                  style={{maxWidth: '200px', borderRadius: '8px', border: '1px solid #e0e0e0'}}
                />
              </div>
            )}
          </div>

          <div className="form-group-checkbox">
            <label>
              <input
                type="checkbox"
                name="is_published"
                checked={formData.is_published}
                onChange={handleChange}
              />
              <span>Published (visible to students)</span>
            </label>
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn-primary"
              disabled={updateMutation.isPending}
            >
              <Save size={20} />
              {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}

      {/* Course Content Tab */}
      {activeTab === 'content' && null}
    </div>
  );
}

export default CourseEdit;
