import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useState } from 'react';
import { Plus, Edit, Trash2, BookOpen, ArrowLeft, ChevronDown, ChevronRight, Save } from 'lucide-react';
import api from '../lib/api';
import './AdminPages.css';

function CourseModules() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [expandedModules, setExpandedModules] = useState({});
  const [expandedLessons, setExpandedLessons] = useState({});
  const [editMode, setEditMode] = useState({}); // Track which items are being edited
  const [editedData, setEditedData] = useState({}); // Store edited values
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [showSectionForm, setShowSectionForm] = useState(false);
  const [showQuizBuilder, setShowQuizBuilder] = useState(false);
  const [editingModule, setEditingModule] = useState(null);
  const [editingLesson, setEditingLesson] = useState(null);
  const [editingSection, setEditingSection] = useState(null);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [selectedModuleId, setSelectedModuleId] = useState(null);
  const [selectedLessonId, setSelectedLessonId] = useState(null);
  const [answerCount, setAnswerCount] = useState(4); // Track number of answer choices
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const [showVideoPlayer, setShowVideoPlayer] = useState(false);
  const [currentVideo, setCurrentVideo] = useState(null);

  const { data: course, isLoading: courseLoading } = useQuery({
    queryKey: ['course', slug],
    queryFn: async () => {
      const response = await api.get(`/courses/${slug}`);
      console.log('🔍 Course API Response:', response.data);
      return response.data;
    },
  });

  const { data: modules, isLoading: modulesLoading } = useQuery({
    queryKey: ['course-modules', course?.id],
    queryFn: async () => {
      const response = await api.get(`/courses/${course.id}/modules`);
      return response.data;
    },
    enabled: !!course?.id,
  });

  const [moduleForm, setModuleForm] = useState({
    title: '',
    description: '',
    video_url: '',
    video_file: null,
    video_duration: '',
    estimated_hours: '',
    order: '',
    is_published: true,
  });

  const [lessonForm, setLessonForm] = useState({
    title: '',
    content: '',
    type: 'reading',
    video_url: '',
    video_file: null,
    materials: [],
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
    video_file: null,
    video_duration: '',
    estimated_minutes: '',
    order: '',
    is_published: true,
  });

  const createModuleMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/courses/${id}/modules`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowModuleForm(false);
      setModuleForm({ title: '', description: '', video_url: '', video_file: null, video_duration: '', estimated_hours: '', order: '', is_published: true });
      setIsUploading(false);
      setUploadProgress(0);
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.message || 'Failed to create module';
      const errors = error.response?.data?.errors;
      let detailMessage = errorMessage;
      if (errors) {
        const errorDetails = Object.entries(errors)
          .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
          .join('\n');
        detailMessage = `${errorMessage}\n\n${errorDetails}`;
      }
      alert(detailMessage);
    },
  });

  const updateModuleMutation = useMutation({
    mutationFn: async ({ id: moduleId, data }) => {
      const response = await api.post(`/modules/${moduleId}?_method=PUT`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowModuleForm(false);
      setEditingModule(null);
      setModuleForm({ title: '', description: '', video_url: '', video_file: null, video_duration: '', estimated_hours: '', order: '', is_published: true });
      setIsUploading(false);
      setUploadProgress(0);
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.message || 'Failed to update module';
      const errors = error.response?.data?.errors;
      let detailMessage = errorMessage;
      if (errors) {
        const errorDetails = Object.entries(errors)
          .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
          .join('\n');
        detailMessage = `${errorMessage}\n\n${errorDetails}`;
      }
      alert(detailMessage);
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

  const createLessonMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/modules/${selectedModuleId}/lessons`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowLessonForm(false);
      setSelectedModuleId(null);
      setLessonForm({ title: '', content: '', type: 'reading', video_url: '', video_file: null, video_duration: '', order: '', is_published: true, is_free_preview: false });
    },
    onError: (error) => {
      console.error('Lesson creation error:', error.response?.data);
      const errorMessage = error.response?.data?.message || 'Failed to create lesson';
      const errors = error.response?.data?.errors;
      let detailMessage = errorMessage;
      
      if (errors) {
        const errorDetails = Object.entries(errors)
          .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
          .join('\n');
        detailMessage = `${errorMessage}\n\n${errorDetails}`;
      }
      
      alert(detailMessage);
    },
  });

  const updateLessonMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.post(`/lessons/${id}?_method=PUT`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowLessonForm(false);
      setEditingLesson(null);
      setLessonForm({ title: '', content: '', type: 'reading', video_url: '', video_file: null, video_duration: '', order: '', is_published: true, is_free_preview: false });
    },
    onError: (error) => {
      const errorMessage = error.response?.data?.message || 'Failed to update lesson';
      const errors = error.response?.data?.errors;
      let detailMessage = errorMessage;
      if (errors) {
        const errorDetails = Object.entries(errors)
          .map(([field, messages]) => `${field}: ${messages.join(', ')}`)
          .join('\n');
        detailMessage = `${errorMessage}\n\n${errorDetails}`;
      }
      alert(detailMessage);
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

  const createSectionMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post(`/lessons/${selectedLessonId}/sections`, data);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['course-modules']);
      setShowSectionForm(false);
      setSelectedLessonId(null);
      setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', estimated_minutes: '', order: '', is_published: true });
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
      setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', estimated_minutes: '', order: '', is_published: true });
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

  const handleModuleSubmit = async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', moduleForm.title);
    formData.append('description', moduleForm.description || '');
    formData.append('video_url', moduleForm.video_url || '');
    
    const hasFile = moduleForm.video_file && moduleForm.video_file instanceof File;
    if (hasFile) {
      formData.append('video_file', moduleForm.video_file);
      setIsUploading(true);
      setUploadProgress(0);
    }
    
    formData.append('video_duration', moduleForm.video_duration || '');
    formData.append('estimated_hours', moduleForm.estimated_hours || '');
    formData.append('order', moduleForm.order || '');
    formData.append('is_published', moduleForm.is_published ? '1' : '0');

    try {
      const config = {
        headers: { 'Content-Type': 'multipart/form-data' },
      };
      
      if (hasFile) {
        config.onUploadProgress = (progressEvent) => {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          setUploadProgress(percentCompleted);
        };
      }

      if (editingModule) {
        await api.post(`/modules/${editingModule.id}?_method=PUT`, formData, config);
      } else {
        await api.post(`/courses/${course.id}/modules`, formData, config);
      }
      
      queryClient.invalidateQueries(['course-modules']);
      setShowModuleForm(false);
      setEditingModule(null);
      setModuleForm({ title: '', description: '', video_url: '', video_file: null, video_duration: '', estimated_hours: '', order: '', is_published: true });
    } catch (error) {
      console.error('❌ Module submit error:', error);
      console.error('Response data:', error.response?.data);
      const errorMsg = error.response?.data?.message || error.message || 'Failed to create module';
      const errors = error.response?.data?.errors;
      if (errors) {
        const errorDetails = Object.entries(errors)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
          .join('\n');
        alert(`${errorMsg}\n\n${errorDetails}`);
      } else {
        alert(errorMsg);
      }
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleLessonSubmit = async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', lessonForm.title);
    formData.append('content', lessonForm.content || '');
    formData.append('type', lessonForm.type);
    formData.append('video_url', lessonForm.video_url || '');
    if (lessonForm.video_file && lessonForm.video_file instanceof File) {
      formData.append('video_file', lessonForm.video_file);
      setIsUploading(true);
      setUploadProgress(0);
      console.log('File details:', {
        name: lessonForm.video_file.name,
        size: lessonForm.video_file.size,
        type: lessonForm.video_file.type
      });
    }
    // Append materials
    if (lessonForm.materials && lessonForm.materials.length > 0) {
      lessonForm.materials.forEach((material) => {
        if (material instanceof File) {
          formData.append('materials[]', material);
        }
      });
    }
    formData.append('video_duration', lessonForm.video_duration || '');
    formData.append('order', lessonForm.order || '');
    formData.append('is_published', lessonForm.is_published ? '1' : '0');
    formData.append('is_free_preview', lessonForm.is_free_preview ? '1' : '0');

    // Debug: log what we're sending
    console.log('Sending lesson data:', {
      title: lessonForm.title,
      type: lessonForm.type,
      hasFile: !!(lessonForm.video_file && lessonForm.video_file instanceof File),
      video_url: lessonForm.video_url
    });
    
    // Debug: log FormData entries
    for (let pair of formData.entries()) {
      console.log(pair[0], pair[1]);
    }

    const config = {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(percentCompleted);
      },
    };

    if (editingLesson) {
      try {
        await api.post(`/lessons/${editingLesson.id}?_method=PUT`, formData, config);
        queryClient.invalidateQueries(['course-modules']);
        setShowLessonForm(false);
        setEditingLesson(null);
        setLessonForm({ title: '', content: '', type: 'reading', video_url: '', video_file: null, video_duration: '', order: '', is_published: true, is_free_preview: false });
      } catch (error) {
        alert('Error: ' + (error.response?.data?.message || error.message));
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    } else {
      try {
        await api.post(`/modules/${selectedModuleId}/lessons`, formData, config);
        queryClient.invalidateQueries(['course-modules']);
        setShowLessonForm(false);
        setLessonForm({ title: '', content: '', type: 'reading', video_url: '', video_file: null, video_duration: '', order: '', is_published: true, is_free_preview: false });
      } catch (error) {
        alert('Error: ' + (error.response?.data?.message || error.message));
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
    }
  };

  const handleSectionSubmit = async (e) => {
    e.preventDefault();
    
    console.log('=== SECTION SUBMIT START ===');
    console.log('Editing section:', editingSection);
    console.log('Section form data:', sectionForm);
    
    const formData = new FormData();
    formData.append('title', sectionForm.title);
    formData.append('content', sectionForm.content || '');
    formData.append('type', sectionForm.type);
    formData.append('video_url', sectionForm.video_url || '');
    
    const hasFile = sectionForm.video_file && sectionForm.video_file instanceof File;
    if (hasFile) {
      console.log('📹 Video file detected:', sectionForm.video_file.name);
      formData.append('video_file', sectionForm.video_file);
      setIsUploading(true);
      setUploadProgress(0);
    }
    
    formData.append('video_duration', sectionForm.video_duration || '');
    formData.append('estimated_minutes', sectionForm.estimated_minutes || '');
    formData.append('order', sectionForm.order || '');
    formData.append('is_published', sectionForm.is_published ? '1' : '0');

    // Log FormData contents
    console.log('📦 FormData contents:');
    for (let [key, value] of formData.entries()) {
      console.log(`  ${key}:`, value);
    }

    const config = {
      headers: { 'Content-Type': 'multipart/form-data' },
    };
    
    if (hasFile) {
      config.onUploadProgress = (progressEvent) => {
        const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        setUploadProgress(percentCompleted);
      };
    }

    try {
      if (editingSection) {
        console.log('📝 Updating section:', editingSection.id);
        const response = await api.post(`/lesson-sections/${editingSection.id}?_method=PUT`, formData, config);
        console.log('✅ Section update response:', response.data);
        queryClient.invalidateQueries(['course-modules']);
        setShowSectionForm(false);
        setEditingSection(null);
        setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', estimated_minutes: '', order: '', is_published: true });
      } else {
        console.log('➕ Creating new section for lesson:', selectedLessonId);
        const response = await api.post(`/lessons/${selectedLessonId}/sections`, formData, config);
        console.log('✅ Section create response:', response.data);
        queryClient.invalidateQueries(['course-modules']);
        setShowSectionForm(false);
        setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', estimated_minutes: '', order: '', is_published: true });
      }
    } catch (error) {
      console.error('❌ Section submit error:', error);
      console.error('❌ Error response:', error.response?.data);
      alert('Error: ' + (error.response?.data?.message || error.message));
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const toggleModule = (moduleId) => {
    setExpandedModules(prev => ({
      ...prev,
      [moduleId]: !prev[moduleId]
    }));
  };

  const toggleLesson = (lessonId) => {
    setExpandedLessons(prev => ({
      ...prev,
      [lessonId]: !prev[lessonId]
    }));
  };

  const handleAddModule = () => {
    setEditingModule(null);
    setModuleForm({
      title: '',
      description: '',
      video_url: '',
      video_file: null,
      video_duration: '',
      estimated_hours: '',
      order: '',
      is_published: true,
    });
    setShowModuleForm(true);
  };

  const handleEditModule = (module) => {
    setEditingModule(module);
    setModuleForm({
      title: module.title,
      description: module.description || '',
      video_url: module.video_url || '',
      video_file: null,
      video_duration: module.video_duration || '',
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
      video_url: lesson.video_url || '',
      video_file: null,
      video_duration: lesson.video_duration || '',
      order: lesson.order || '',
      is_published: lesson.is_published,
      is_free_preview: lesson.is_free_preview,
    });
    setShowLessonForm(true);
  };

  const handleAddLesson = (moduleId) => {
    setSelectedModuleId(moduleId);
    setEditingLesson(null);
    setLessonForm({ title: '', content: '', type: 'reading', video_url: '', video_file: null, video_duration: '', order: '', is_published: true, is_free_preview: false });
    setShowLessonForm(true);
  };

  const handleAddSection = (lessonId) => {
    setSelectedLessonId(lessonId);
    setEditingSection(null);
    setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', estimated_minutes: '', order: '', is_published: true });
    setShowSectionForm(true);
  };

  const handleEditSection = (section, lesson) => {
    // Regular section edit
    setEditingSection(section);
    setSectionForm({
      title: section.title,
      content: section.content || '',
      type: section.type,
      video_url: section.video_url || '',
      video_file: null,
      video_duration: section.video_duration || '',
      estimated_minutes: section.estimated_minutes || '',
      order: section.order || '',
      is_published: section.is_published,
    });
    setShowSectionForm(true);
  };

  // Inline editing functions
  const toggleEditMode = (type, id) => {
    const key = `${type}-${id}`;
    setEditMode(prev => ({ ...prev, [key]: !prev[key] }));
    if (!editMode[key]) {
      // Initialize edited data when entering edit mode
      const item = type === 'module' 
        ? modules?.data?.find(m => m.id === id)
        : type === 'lesson'
        ? modules?.data?.flatMap(m => m.lessons).find(l => l.id === id)
        : modules?.data?.flatMap(m => m.lessons).flatMap(l => l.sections).find(s => s.id === id);
      
      if (item) {
        setEditedData(prev => ({ ...prev, [key]: { ...item } }));
      }
    }
  };

  const updateEditedData = (type, id, field, value) => {
    const key = `${type}-${id}`;
    setEditedData(prev => ({
      ...prev,
      [key]: { ...prev[key], [field]: value }
    }));
    setHasUnsavedChanges(true);
  };

  const saveAllChanges = async () => {
    const promises = [];
    
    Object.entries(editedData).forEach(([key, data]) => {
      const [type, id] = key.split('-');
      
      if (type === 'module') {
        promises.push(updateModuleMutation.mutateAsync({ id: parseInt(id), data }));
      } else if (type === 'lesson') {
        promises.push(updateLessonMutation.mutateAsync({ id: parseInt(id), data }));
      } else if (type === 'section') {
        promises.push(updateSectionMutation.mutateAsync({ id: parseInt(id), data }));
      }
    });

    try {
      await Promise.all(promises);
      setEditMode({});
      setEditedData({});
      setHasUnsavedChanges(false);
      queryClient.invalidateQueries(['course-modules']);
    } catch (error) {
      console.error('Error saving changes:', error);
    }
  };

  const cancelAllChanges = () => {
    setEditMode({});
    setEditedData({});
    setHasUnsavedChanges(false);
  };

  if (courseLoading || modulesLoading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-page">
      <div className="page-header">
        <div>
          <Link to={`/courses/${slug}`} className="back-link">
            <ArrowLeft size={20} />
            Back to Course
          </Link>
          <h1>{course.title}</h1>
          <p className="page-subtitle">Manage modules and lessons</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {hasUnsavedChanges && (
            <>
              <button onClick={saveAllChanges} className="btn-primary">
                <Save size={20} />
                Save All Changes
              </button>
              <button onClick={cancelAllChanges} className="btn-secondary">
                Cancel
              </button>
            </>
          )}
          <button onClick={handleAddModule} className="btn-primary">
            <Plus size={20} />
            Add Module
          </button>
        </div>
      </div>

      {/* Module Form Modal */}
      {showModuleForm && (
        <div className="modal-overlay" onClick={() => setShowModuleForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingModule ? 'Edit Module' : 'Create Module'}</h2>
            <form onSubmit={handleModuleSubmit}>
              <div className="form-group">
                <label htmlFor="module-title">Module Title *</label>
                <input
                  id="module-title"
                  name="title"
                  type="text"
                  value={moduleForm.title}
                  onChange={(e) => setModuleForm({...moduleForm, title: e.target.value})}
                  required
                  placeholder="e.g., Network Fundamentals"
                  autoFocus
                />
              </div>
              
              {editingModule && (
                <>
                  <div className="form-group">
                    <label htmlFor="module-description">Description</label>
                    <textarea
                      id="module-description"
                      name="description"
                      value={moduleForm.description}
                      onChange={(e) => setModuleForm({...moduleForm, description: e.target.value})}
                      rows="3"
                      placeholder="Describe what this module covers..."
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="module-video-url">Video URL</label>
                    <input
                      id="module-video-url"
                      name="video_url"
                      type="text"
                      value={moduleForm.video_url}
                      onChange={(e) => setModuleForm({...moduleForm, video_url: e.target.value})}
                      placeholder="YouTube, Vimeo, or direct video URL"
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="module-video-file">Or Upload Video File</label>
                    <input
                      id="module-video-file"
                      name="video_file"
                      type="file"
                      accept="video/mp4,video/mov,video/avi,video/wmv,video/x-flv,video/x-matroska"
                      onChange={(e) => setModuleForm({...moduleForm, video_file: e.target.files[0]})}
                    />
                    {moduleForm.video_file && (
                      <small style={{display: 'block', marginTop: '5px', color: '#666'}}>
                        Selected: {moduleForm.video_file.name}
                      </small>
                    )}
                    {isUploading && (
                      <div style={{marginTop: '10px'}}>
                        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px'}}>
                          <small style={{color: '#666'}}>Uploading...</small>
                          <small style={{color: '#007bff', fontWeight: '600'}}>{uploadProgress}%</small>
                        </div>
                        <div style={{width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px', overflow: 'hidden'}}>
                          <div style={{
                            width: `${uploadProgress}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #007bff, #0056b3)',
                            transition: 'width 0.3s ease',
                            borderRadius: '4px'
                          }}></div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="module-video-duration">Video Duration (minutes)</label>
                      <input
                        id="module-video-duration"
                        name="video_duration"
                        type="number"
                        value={moduleForm.video_duration}
                        onChange={(e) => setModuleForm({...moduleForm, video_duration: e.target.value})}
                        min="1"
                      />
                    </div>
                    <div className="form-group">
                      <label htmlFor="module-estimated-hours">Estimated Hours</label>
                      <input
                        id="module-estimated-hours"
                        name="estimated_hours"
                        type="number"
                        value={moduleForm.estimated_hours}
                        onChange={(e) => setModuleForm({...moduleForm, estimated_hours: e.target.value})}
                        min="1"
                      />
                    </div>
                  </div>
                </>
              )}
              
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="module-order">Order</label>
                  <input
                    id="module-order"
                    name="order"
                    type="number"
                    value={moduleForm.order}
                    onChange={(e) => setModuleForm({...moduleForm, order: e.target.value})}
                    min="1"
                  />
                </div>
              </div>
              
              {editingModule && (
                <div className="form-group-checkbox">
                  <label htmlFor="module-is-published">
                    <input
                      id="module-is-published"
                      name="is_published"
                      type="checkbox"
                      checked={moduleForm.is_published}
                      onChange={(e) => setModuleForm({...moduleForm, is_published: e.target.checked})}
                    />
                    <span>Published</span>
                  </label>
                </div>
              )}
              
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={isUploading}>
                  <Save size={16} />
                  {isUploading ? `Uploading... ${uploadProgress}%` : (editingModule ? 'Update' : 'Create') + ' Module'}
                </button>
                <button type="button" onClick={() => {
                  setShowModuleForm(false);
                  setEditingModule(null);
                }} className="btn-secondary" disabled={isUploading}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lesson Form Modal */}
      {showLessonForm && (
        <div className="modal-overlay" onClick={() => setShowLessonForm(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <h2>{editingLesson ? 'Edit Lesson' : 'Create Lesson'}</h2>
            <form onSubmit={handleLessonSubmit}>
              <div className="form-group">
                <label htmlFor="lesson-title">Title *</label>
                <input
                  id="lesson-title"
                  name="title"
                  type="text"
                  value={lessonForm.title}
                  onChange={(e) => setLessonForm({...lessonForm, title: e.target.value})}
                  required
                  placeholder="e.g., Introduction to Networking"
                  autoFocus
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={isUploading}>
                  <Save size={16} />
                  {isUploading ? `Uploading... ${uploadProgress}%` : (editingLesson ? 'Update' : 'Create') + ' Lesson'}
                </button>
                <button type="button" onClick={() => {
                  setShowLessonForm(false);
                  setEditingLesson(null);
                  setSelectedModuleId(null);
                }} className="btn-secondary" disabled={isUploading}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Section Form Modal */}
      {showSectionForm && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h2>{editingSection ? 'Edit' : 'Create'} Section</h2>
            <form onSubmit={handleSectionSubmit}>
              <div className="form-group">
                <label htmlFor="section-title">Title *</label>
                <input
                  id="section-title"
                  name="title"
                  type="text"
                  value={sectionForm.title}
                  onChange={(e) => setSectionForm({...sectionForm, title: e.target.value})}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="section-content">Content</label>
                <textarea
                  id="section-content"
                  name="content"
                  value={sectionForm.content}
                  onChange={(e) => setSectionForm({...sectionForm, content: e.target.value})}
                  rows="6"
                  placeholder="Section content in HTML or markdown..."
                />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="section-type">Type</label>
                  <select
                    id="section-type"
                    name="type"
                    value={sectionForm.type}
                    onChange={(e) => setSectionForm({...sectionForm, type: e.target.value})}
                  >
                    <option value="text">Text/Reading</option>
                    <option value="video">Video</option>
                    <option value="quiz">Quiz</option>
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="section-order">Order</label>
                  <input
                    id="section-order"
                    name="order"
                    type="number"
                    value={sectionForm.order}
                    onChange={(e) => setSectionForm({...sectionForm, order: e.target.value})}
                    min="1"
                  />
                </div>
              </div>
              {sectionForm.type === 'video' && (
                <>
                  <div className="form-group">
                    <label htmlFor="section-video-url">Video URL</label>
                    <input
                      id="section-video-url"
                      name="video_url"
                      type="url"
                      value={sectionForm.video_url}
                      onChange={(e) => setSectionForm({...sectionForm, video_url: e.target.value})}
                      placeholder="https://youtube.com/watch?v=..."
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="section-video-file">Or Upload Video File</label>
                    <input
                      id="section-video-file"
                      name="video_file"
                      type="file"
                      accept="video/mp4,video/mov,video/avi,video/wmv,video/x-flv,video/x-matroska"
                      onChange={(e) => setSectionForm({...sectionForm, video_file: e.target.files[0]})}
                    />
                    {sectionForm.video_file && (
                      <small style={{display: 'block', marginTop: '5px', color: '#666'}}>
                        Selected: {sectionForm.video_file.name}
                      </small>
                    )}
                    {isUploading && (
                      <div style={{marginTop: '10px'}}>
                        <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '5px'}}>
                          <small style={{color: '#666'}}>Uploading...</small>
                          <small style={{color: '#007bff', fontWeight: '600'}}>{uploadProgress}%</small>
                        </div>
                        <div style={{width: '100%', height: '8px', background: '#e0e0e0', borderRadius: '4px', overflow: 'hidden'}}>
                          <div style={{
                            width: `${uploadProgress}%`,
                            height: '100%',
                            background: 'linear-gradient(90deg, #007bff, #0056b3)',
                            transition: 'width 0.3s ease',
                            borderRadius: '4px'
                          }}></div>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label htmlFor="section-video-duration">Video Duration (seconds)</label>
                    <input
                      id="section-video-duration"
                      name="video_duration"
                      type="number"
                      value={sectionForm.video_duration}
                      onChange={(e) => setSectionForm({...sectionForm, video_duration: e.target.value})}
                      min="1"
                    />
                  </div>
                </>
              )}
              <div className="form-group">
                <label htmlFor="section-estimated-minutes">Estimated Time (minutes)</label>
                <input
                  id="section-estimated-minutes"
                  name="estimated_minutes"
                  type="number"
                  value={sectionForm.estimated_minutes}
                  onChange={(e) => setSectionForm({...sectionForm, estimated_minutes: e.target.value})}
                  min="1"
                  placeholder="Estimated time to complete this section"
                />
              </div>
              <div className="form-group-checkbox">
                <label htmlFor="section-is-published">
                  <input
                    id="section-is-published"
                    name="is_published"
                    type="checkbox"
                    checked={sectionForm.is_published}
                    onChange={(e) => setSectionForm({...sectionForm, is_published: e.target.checked})}
                  />
                  <span>Published</span>
                </label>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={isUploading}>
                  <Save size={16} />
                  {isUploading ? `Uploading... ${uploadProgress}%` : (editingSection ? 'Update' : 'Create') + ' Section'}
                </button>
                <button type="button" onClick={() => {
                  setShowSectionForm(false);
                  setEditingSection(null);
                  setSelectedLessonId(null);
                }} className="btn-secondary" disabled={isUploading}>
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modules List */}
      <div className="modules-list">
        {modules?.data?.length > 0 ? (
          modules.data.map((module) => {
            const isEditing = editMode[`module-${module.id}`];
            const editedModule = editedData[`module-${module.id}`] || module;
            
            return (
            <div key={module.id} className="module-card">
              <div className="module-header">
                <button onClick={() => toggleModule(module.id)} className="expand-btn">
                  {expandedModules[module.id] ? <ChevronDown size={20} /> : <ChevronRight size={20} />}
                </button>
                <div className="module-info" style={{ flex: 1 }}>
                  {isEditing ? (
                    <>
                      <input
                        type="text"
                        value={editedModule.title}
                        onChange={(e) => updateEditedData('module', module.id, 'title', e.target.value)}
                        style={{ fontSize: '1.125rem', fontWeight: '600', marginBottom: '0.5rem', width: '100%' }}
                      />
                      <textarea
                        value={editedModule.description}
                        onChange={(e) => updateEditedData('module', module.id, 'description', e.target.value)}
                        rows="2"
                        style={{ width: '100%', marginBottom: '0.5rem' }}
                      />
                      <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <input
                            type="checkbox"
                            checked={editedModule.is_published}
                            onChange={(e) => updateEditedData('module', module.id, 'is_published', e.target.checked)}
                          />
                          <span>Published</span>
                        </label>
                      </div>
                    </>
                  ) : (
                    <>
                      <h3>{module.title}</h3>
                      <p>{module.description}</p>
                      <div className="module-meta">
                        <span>{module.lessons?.length || 0} lessons</span>
                        {module.estimated_hours && <span>{module.estimated_hours}h</span>}
                        {(module.video_url || module.video_file) && (
                          <span 
                            style={{color: '#e74c3c', cursor: 'pointer', textDecoration: 'underline'}}
                            onClick={(e) => {
                              e.stopPropagation();
                              const videoUrl = module.video_url || `http://localhost:8000/storage/${module.video_file}`;
                              console.log('🎬 Opening module video:', videoUrl);
                              setCurrentVideo({
                                title: module.title,
                                url: videoUrl
                              });
                              setShowVideoPlayer(true);
                            }}
                          >
                            📹 Play Video
                          </span>
                        )}
                        <span className={`status-badge ${module.is_published ? 'published' : 'draft'}`}>
                          {module.is_published ? 'Published' : 'Draft'}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <div className="module-actions">
                  <button onClick={() => handleAddLesson(module.id)} className="btn-small">
                    <Plus size={16} />
                    Add Lesson
                  </button>
                  <button onClick={() => toggleEditMode('module', module.id)} className="btn-icon">
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => {
                      if (confirm('Delete this module and all its lessons?')) {
                        deleteModuleMutation.mutate(module.id);
                      }
                    }}
                    className="btn-icon btn-danger"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              {expandedModules[module.id] && (
                <div className="lessons-list">
                  {module.lessons?.length > 0 ? (
                    module.lessons.map((lesson) => (
                      <div key={lesson.id} className="lesson-wrapper">
                        <div className="lesson-item">
                          <button onClick={() => toggleLesson(lesson.id)} className="expand-btn-small">
                            {expandedLessons[lesson.id] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                          </button>
                          <BookOpen size={16} />
                          <div className="lesson-info">
                            <h4>{lesson.title}</h4>
                            <div className="lesson-meta">
                              <span className="lesson-type">{lesson.type}</span>
                              {lesson.sections?.length > 0 && <span>{lesson.sections.length} sections</span>}
                              {lesson.video_duration && <span>{Math.round(lesson.video_duration / 60)} min</span>}
                              {(lesson.video_url || lesson.video_file) && (
                                <span 
                                  style={{color: '#e74c3c', cursor: 'pointer', textDecoration: 'underline'}}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const videoUrl = lesson.video_url || `http://localhost:8000/storage/${lesson.video_file}`;
                                    console.log('🎬 Opening lesson video:', videoUrl);
                                    setCurrentVideo({
                                      title: lesson.title,
                                      url: videoUrl
                                    });
                                    setShowVideoPlayer(true);
                                  }}
                                >
                                  📹 Play Video
                                </span>
                              )}
                              {lesson.is_free_preview && <span className="badge">Free Preview</span>}
                              <span className={`status-badge ${lesson.is_published ? 'published' : 'draft'}`}>
                                {lesson.is_published ? 'Published' : 'Draft'}
                              </span>
                            </div>
                          </div>
                          <div className="lesson-actions">
                            <button onClick={() => handleAddSection(lesson.id)} className="btn-small">
                              <Plus size={12} />
                              Section
                            </button>
                            <button onClick={() => handleEditLesson(lesson)} className="btn-icon">
                              <Edit size={14} />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('Delete this lesson?')) {
                                  deleteLessonMutation.mutate(lesson.id);
                                }
                              }}
                              className="btn-icon btn-danger"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Sections List */}
                        {expandedLessons[lesson.id] && lesson.sections && lesson.sections.length > 0 && (
                          <div className="sections-list">
                            {lesson.sections.map((section) => (
                              <div key={section.id} className="section-item">
                                <span className="section-number">{section.order}.</span>
                                <div 
                                  className="section-info"
                                >
                                  <h5>{section.title}</h5>
                                  <div className="section-meta">
                                    <span className="section-type">{section.type}</span>
                                    {section.video_duration && <span>{Math.round(section.video_duration / 60)} min</span>}
                                    {(section.video_url || section.video_file) && (
                                      <span 
                                        style={{color: '#e74c3c', cursor: 'pointer', textDecoration: 'underline'}}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const videoUrl = section.video_url || `http://localhost:8000/storage/${section.video_file}`;
                                          console.log('🎬 Opening section video:', videoUrl);
                                          setCurrentVideo({
                                            title: section.title,
                                            url: videoUrl
                                          });
                                          setShowVideoPlayer(true);
                                        }}
                                      >
                                        📹 Play Video
                                      </span>
                                    )}
                                    {section.type === 'quiz' && (
                                      <span 
                                        style={{color: '#2196f3', cursor: 'pointer', textDecoration: 'underline'}}
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          if (section.quiz) {
                                            // Edit existing quiz
                                            setEditingSection(section);
                                            setEditingQuiz({
                                              id: section.quiz.id,
                                              section_id: section.id,
                                              lesson_id: lesson.id,
                                              title: section.quiz.title || section.title,
                                              description: section.quiz.description || '',
                                              time_limit: section.quiz.time_limit || '',
                                              passing_score: section.quiz.passing_score || 70,
                                              max_attempts: section.quiz.max_attempts || 3,
                                              show_correct_answers: section.quiz.show_correct_answers ?? true,
                                              questions: section.quiz.questions || []
                                            });
                                          } else {
                                            // Create new quiz
                                            setEditingSection(section);
                                            setEditingQuiz({
                                              section_id: section.id,
                                              lesson_id: lesson.id,
                                              title: section.title + ' Quiz',
                                              description: '',
                                              time_limit: '',
                                              passing_score: 70,
                                              max_attempts: 3,
                                              show_correct_answers: true,
                                              questions: []
                                            });
                                          }
                                          setShowQuizBuilder(true);
                                        }}
                                      >
                                        📝 {section.quiz ? 'Edit Quiz' : 'Create Quiz'}
                                      </span>
                                    )}
                                    <span className={`status-badge ${section.is_published ? 'published' : 'draft'}`}>
                                      {section.is_published ? 'Published' : 'Draft'}
                                    </span>
                                  </div>
                                </div>
                                <div className="section-actions">
                                  <button onClick={() => handleEditSection(section, lesson)} className="btn-icon">
                                    <Edit size={12} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      if (confirm('Delete this section?')) {
                                        deleteSectionMutation.mutate(section.id);
                                      }
                                    }}
                                    className="btn-icon btn-danger"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {expandedLessons[lesson.id] && (!lesson.sections || lesson.sections.length === 0) && (
                          <div className="empty-sections">
                            <p>No sections yet. Click "Section" to create one.</p>
                          </div>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="empty-lessons">
                      <p>No lessons yet. Click "Add Lesson" to create one.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })
        ) : (
          <div className="empty-state">
            <BookOpen size={48} />
            <h3>No Modules Yet</h3>
            <p>Create your first module to organize course content</p>
            <button onClick={handleAddModule} className="btn-primary">
              <Plus size={20} />
              Create Module
            </button>
          </div>
        )}
      </div>

      {/* Quiz Builder Modal */}
      {showQuizBuilder && editingQuiz && (
        <div className="modal-overlay">
          <div className="modal-content" style={{maxWidth: '1000px', maxHeight: '90vh', overflow: 'auto'}}>
            <div className="modal-header">
              <h2>{editingQuiz.id ? 'Edit Quiz' : 'Create Quiz'}</h2>
              <button onClick={() => {
                setShowQuizBuilder(false);
                setEditingQuiz(null);
              }} className="close-btn">×</button>
            </div>
            <div className="modal-body">
              {/* Quiz Settings */}
              <div style={{marginBottom: '20px'}}>
                <div className="form-group">
                  <label>Quiz Title</label>
                  <input
                    type="text"
                    value={editingQuiz.title || ''}
                    onChange={(e) => setEditingQuiz({...editingQuiz, title: e.target.value})}
                    placeholder="Enter quiz title"
                  />
                </div>
                <div className="form-group">
                  <label>Description (Optional)</label>
                  <textarea
                    value={editingQuiz.description || ''}
                    onChange={(e) => setEditingQuiz({...editingQuiz, description: e.target.value})}
                    placeholder="Brief description of the quiz"
                    rows="2"
                  />
                </div>
              </div>

              <div style={{marginBottom: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px'}}>
                <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px'}}>
                  <div>
                    <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                      Time Limit (minutes)
                    </label>
                    <input
                      type="number"
                      value={editingQuiz.time_limit || ''}
                      onChange={(e) => setEditingQuiz({...editingQuiz, time_limit: e.target.value})}
                      placeholder="No limit"
                      style={{width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px'}}
                    />
                  </div>
                  <div>
                    <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                      Passing Score (%)
                    </label>
                    <input
                      type="number"
                      value={editingQuiz.passing_score || 70}
                      onChange={(e) => setEditingQuiz({...editingQuiz, passing_score: e.target.value})}
                      min="0"
                      max="100"
                      style={{width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px'}}
                    />
                  </div>
                  <div>
                    <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                      Max Attempts
                    </label>
                    <input
                      type="number"
                      value={editingQuiz.max_attempts || 3}
                      onChange={(e) => setEditingQuiz({...editingQuiz, max_attempts: e.target.value})}
                      min="1"
                      style={{width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px'}}
                    />
                  </div>
                </div>
                <div style={{marginTop: '10px'}}>
                  <label style={{display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer'}}>
                    <input
                      type="checkbox"
                      checked={editingQuiz.show_correct_answers ?? true}
                      onChange={(e) => setEditingQuiz({...editingQuiz, show_correct_answers: e.target.checked})}
                    />
                    <span>Show correct answers after completion</span>
                  </label>
                </div>
              </div>

              {/* Questions List */}
              <div style={{marginBottom: '20px'}}>
                <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
                  <h3>Questions ({editingQuiz.questions?.length || 0})</h3>
                </div>

                {(!editingQuiz.questions || editingQuiz.questions.length === 0) ? (
                  <div style={{padding: '30px', textAlign: 'center', background: '#f5f5f5', borderRadius: '8px'}}>
                    <p style={{color: '#666'}}>No questions yet. Click "Add Question" below to create your first question.</p>
                  </div>
                ) : (
                  <div>
                    {editingQuiz.questions.map((question, qIndex) => (
                      <div key={question.id || qIndex} style={{
                        padding: '20px',
                        background: '#fff',
                        border: '2px solid #e0e0e0',
                        borderRadius: '12px',
                        marginBottom: '15px'
                      }}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px'}}>
                          <h4 style={{margin: 0}}>Question {qIndex + 1}</h4>
                          <button
                            onClick={() => {
                              setEditingQuiz(prev => ({
                                ...prev,
                                questions: prev.questions.filter((_, i) => i !== qIndex)
                              }));
                            }}
                            className="btn-icon btn-danger"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>

                        <div className="form-group">
                          <label>Question Text *</label>
                          <textarea
                            value={question.question_text || ''}
                            onChange={(e) => {
                              const updated = [...editingQuiz.questions];
                              updated[qIndex].question_text = e.target.value;
                              setEditingQuiz({...editingQuiz, questions: updated});
                            }}
                            placeholder="Enter your question..."
                            rows="2"
                          />
                        </div>

                        <div style={{display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '15px', marginBottom: '15px'}}>
                          <div className="form-group">
                            <label>Question Type</label>
                            <select
                              value={question.type || 'multiple_choice'}
                              onChange={(e) => {
                                const updated = [...editingQuiz.questions];
                                updated[qIndex].type = e.target.value;
                                
                                // Reset answers based on type
                                if (e.target.value === 'true_false') {
                                  updated[qIndex].answers = [
                                    { id: `temp-ans-${Date.now()}-1`, answer_text: 'True', is_correct: false, order: 0 },
                                    { id: `temp-ans-${Date.now()}-2`, answer_text: 'False', is_correct: false, order: 1 }
                                  ];
                                } else if (e.target.value === 'matching') {
                                  updated[qIndex].matching_pairs = [
                                    { term: '', definition: '' },
                                    { term: '', definition: '' },
                                    { term: '', definition: '' }
                                  ];
                                  updated[qIndex].answers = [];
                                } else {
                                  if (!updated[qIndex].answers || updated[qIndex].answers.length === 0) {
                                    updated[qIndex].answers = [
                                      { id: `temp-ans-${Date.now()}-1`, answer_text: '', is_correct: false, order: 0 },
                                      { id: `temp-ans-${Date.now()}-2`, answer_text: '', is_correct: false, order: 1 }
                                    ];
                                  }
                                }
                                
                                setEditingQuiz({...editingQuiz, questions: updated});
                              }}
                            >
                              <option value="multiple_choice">Multiple Choice</option>
                              <option value="multi_select">Multiple Selection</option>
                              <option value="true_false">True/False</option>
                              <option value="matching">Matching</option>
                            </select>
                          </div>
                          <div className="form-group">
                            <label>Points</label>
                            <input
                              type="number"
                              value={question.points || 1}
                              onChange={(e) => {
                                const updated = [...editingQuiz.questions];
                                updated[qIndex].points = parseInt(e.target.value) || 1;
                                setEditingQuiz({...editingQuiz, questions: updated});
                              }}
                              min="1"
                            />
                          </div>
                        </div>

                        {/* Matching Type */}
                        {question.type === 'matching' && (
                          <div>
                            <label style={{fontWeight: '500', marginBottom: '10px', display: 'block'}}>
                              Matching Pairs
                            </label>
                            {(question.matching_pairs || []).map((pair, pIndex) => (
                              <div key={pIndex} style={{display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: '10px', marginBottom: '10px'}}>
                                <input
                                  type="text"
                                  value={pair.term || ''}
                                  onChange={(e) => {
                                    const updated = [...editingQuiz.questions];
                                    updated[qIndex].matching_pairs[pIndex].term = e.target.value;
                                    setEditingQuiz({...editingQuiz, questions: updated});
                                  }}
                                  placeholder={`Term ${pIndex + 1}`}
                                />
                                <input
                                  type="text"
                                  value={pair.definition || ''}
                                  onChange={(e) => {
                                    const updated = [...editingQuiz.questions];
                                    updated[qIndex].matching_pairs[pIndex].definition = e.target.value;
                                    setEditingQuiz({...editingQuiz, questions: updated});
                                  }}
                                  placeholder={`Definition ${pIndex + 1}`}
                                />
                                <button
                                  onClick={() => {
                                    const updated = [...editingQuiz.questions];
                                    updated[qIndex].matching_pairs.splice(pIndex, 1);
                                    setEditingQuiz({...editingQuiz, questions: updated});
                                  }}
                                  className="btn-icon btn-danger"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                            <button
                              onClick={() => {
                                const updated = [...editingQuiz.questions];
                                if (!updated[qIndex].matching_pairs) updated[qIndex].matching_pairs = [];
                                updated[qIndex].matching_pairs.push({ term: '', definition: '' });
                                setEditingQuiz({...editingQuiz, questions: updated});
                              }}
                              className="btn-secondary btn-small"
                            >
                              <Plus size={14} />
                              Add Pair
                            </button>
                          </div>
                        )}

                        {/* Regular Answers */}
                        {question.type !== 'matching' && (
                          <div>
                            <label style={{fontWeight: '500', marginBottom: '10px', display: 'block'}}>
                              Answer Options
                            </label>
                            {(question.answers || []).map((answer, aIndex) => (
                              <div key={answer.id || aIndex} style={{display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'center'}}>
                                <input
                                  type={question.type === 'multi_select' ? 'checkbox' : 'radio'}
                                  name={`correct-${qIndex}`}
                                  checked={answer.is_correct || false}
                                  onChange={(e) => {
                                    const updated = [...editingQuiz.questions];
                                    if (question.type === 'multi_select') {
                                      updated[qIndex].answers[aIndex].is_correct = e.target.checked;
                                    } else {
                                      // For single answer, uncheck all others
                                      updated[qIndex].answers.forEach((ans, i) => {
                                        ans.is_correct = i === aIndex;
                                      });
                                    }
                                    setEditingQuiz({...editingQuiz, questions: updated});
                                  }}
                                />
                                <input
                                  type="text"
                                  value={answer.answer_text || ''}
                                  onChange={(e) => {
                                    const updated = [...editingQuiz.questions];
                                    updated[qIndex].answers[aIndex].answer_text = e.target.value;
                                    setEditingQuiz({...editingQuiz, questions: updated});
                                  }}
                                  placeholder={`Answer ${aIndex + 1}`}
                                  style={{flex: 1}}
                                  disabled={question.type === 'true_false'}
                                />
                                {question.type !== 'true_false' && (
                                  <button
                                    onClick={() => {
                                      const updated = [...editingQuiz.questions];
                                      updated[qIndex].answers.splice(aIndex, 1);
                                      setEditingQuiz({...editingQuiz, questions: updated});
                                    }}
                                    className="btn-icon btn-danger"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                )}
                              </div>
                            ))}
                            {question.type !== 'true_false' && (
                              <button
                                onClick={() => {
                                  const updated = [...editingQuiz.questions];
                                  if (!updated[qIndex].answers) updated[qIndex].answers = [];
                                  updated[qIndex].answers.push({
                                    id: `temp-ans-${Date.now()}`,
                                    answer_text: '',
                                    is_correct: false,
                                    order: updated[qIndex].answers.length
                                  });
                                  setEditingQuiz({...editingQuiz, questions: updated});
                                }}
                                className="btn-secondary btn-small"
                              >
                                <Plus size={14} />
                                Add Answer
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                
                {/* Add Question Button - Moved to Bottom */}
                <div style={{marginTop: '20px', textAlign: 'center'}}>
                  <button
                    onClick={() => {
                      const newQuestion = {
                        id: `temp-${Date.now()}`,
                        question_text: '',
                        type: 'multiple_choice',
                        points: 1,
                        order: editingQuiz.questions?.length || 0,
                        answers: [
                          { id: `temp-ans-${Date.now()}-1`, answer_text: '', is_correct: false, order: 0 },
                          { id: `temp-ans-${Date.now()}-2`, answer_text: '', is_correct: false, order: 1 }
                        ]
                      };
                      setEditingQuiz(prev => ({
                        ...prev,
                        questions: [...(prev.questions || []), newQuestion]
                      }));
                    }}
                    className="btn-primary"
                  >
                    <Plus size={16} />
                    Add Question
                  </button>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => {
                setShowQuizBuilder(false);
                setEditingQuiz(null);
              }} className="btn-secondary">
                Cancel
              </button>
              <button
                onClick={async () => {
                  if (!editingQuiz.title?.trim()) {
                    alert('Please enter a quiz title');
                    return;
                  }
                  if (!editingQuiz.questions || editingQuiz.questions.length === 0) {
                    alert('Please add at least one question');
                    return;
                  }

                  // Validate questions
                  for (let i = 0; i < editingQuiz.questions.length; i++) {
                    const q = editingQuiz.questions[i];
                    if (!q.question_text?.trim()) {
                      alert(`Question ${i + 1}: Please enter question text`);
                      return;
                    }
                    if (q.type === 'matching') {
                      if (!q.matching_pairs || q.matching_pairs.length < 2) {
                        alert(`Question ${i + 1}: Please add at least 2 matching pairs`);
                        return;
                      }
                    } else {
                      if (!q.answers || q.answers.length < 2) {
                        alert(`Question ${i + 1}: Please add at least 2 answers`);
                        return;
                      }
                      const hasCorrect = q.answers.some(a => a.is_correct);
                      if (!hasCorrect) {
                        alert(`Question ${i + 1}: Please mark at least one answer as correct`);
                        return;
                      }
                    }
                  }

                  try {
                    const quizData = {
                      section_id: editingQuiz.section_id,
                      lesson_id: editingQuiz.lesson_id,
                      title: editingQuiz.title,
                      description: editingQuiz.description || '',
                      time_limit: editingQuiz.time_limit || null,
                      passing_score: editingQuiz.passing_score || 70,
                      max_attempts: editingQuiz.max_attempts || 3,
                      show_correct_answers: editingQuiz.show_correct_answers ?? true,
                      randomize_questions: false,
                      is_published: true,
                      questions: editingQuiz.questions.map((q, idx) => ({
                        question_text: q.question_text,
                        type: q.type,
                        points: q.points || 1,
                        order: idx,
                        matching_pairs: q.type === 'matching' ? (q.matching_pairs || []) : [],
                        answers: q.type === 'matching' ? [] : q.answers.map((a, aIdx) => ({
                          answer_text: a.answer_text,
                          is_correct: a.is_correct || false,
                          order: aIdx
                        }))
                      }))
                    };

                    console.log('💾 Saving quiz data:', quizData);

                    let response;
                    if (editingQuiz.id) {
                      console.log('📝 Updating quiz ID:', editingQuiz.id);
                      response = await api.put(`/quizzes/${editingQuiz.id}`, quizData);
                    } else {
                      console.log('✨ Creating new quiz');
                      response = await api.post('/quizzes', quizData);
                    }

                    console.log('✅ Quiz saved successfully:', response.data);

                    // Reload course modules to show new quiz
                    await queryClient.invalidateQueries(['course-modules', course?.id]);
                    await queryClient.refetchQueries(['course-modules', course?.id]);
                    
                    setShowQuizBuilder(false);
                    setEditingQuiz(null);
                    alert('✅ Quiz saved successfully!');
                  } catch (error) {
                    console.error('❌ Error saving quiz:', error);
                    console.error('Error response:', error.response?.data);
                    alert('Error saving quiz: ' + (error.response?.data?.message || error.message));
                  }
                }}
                className="btn-primary"
              >
                <Save size={18} />
                Save Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {showVideoPlayer && currentVideo && (
        <div className="modal-overlay" onClick={() => setShowVideoPlayer(false)}>
          <div className="modal-content" style={{maxWidth: '900px'}} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{currentVideo.title}</h2>
              <button onClick={() => setShowVideoPlayer(false)} className="close-btn">×</button>
            </div>
            <div className="modal-body" style={{padding: '0'}}>
              <video 
                controls 
                autoPlay
                style={{width: '100%', maxHeight: '500px', backgroundColor: '#000'}}
                src={currentVideo.url}
              >
                Your browser does not support the video tag.
              </video>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowVideoPlayer(false)} className="btn-secondary">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CourseModules;
