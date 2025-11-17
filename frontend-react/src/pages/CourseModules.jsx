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
      // Log quiz data from sections
      response.data?.modules?.forEach((mod, mIdx) => {
        mod?.lessons?.forEach((les, lIdx) => {
          les?.sections?.forEach((sec, sIdx) => {
            if (sec.type === 'quiz' && sec.quiz) {
              console.log(`📝 Quiz found in Module ${mIdx+1} > Lesson ${lIdx+1} > Section ${sIdx+1}:`, {
                quiz_id: sec.quiz.id,
                quiz_title: sec.quiz.title,
                questions_count: sec.quiz.questions?.length || 0
              });
            }
          });
        });
      });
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

  const { data: quizzes } = useQuery({
    queryKey: ['quizzes', course?.id],
    queryFn: async () => {
      const response = await api.get(`/quizzes?course_id=${course.id}`);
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
    quiz_id: '',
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
      setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', order: '', is_published: true });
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
      setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', order: '', is_published: true });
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
    formData.append('quiz_id', lessonForm.quiz_id || '');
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
      // If creating quiz lesson, automatically create section and open quiz builder
      if (lessonForm.type === 'quiz') {
        try {
          const lessonResponse = await api.post(`/modules/${selectedModuleId}/lessons`, formData, config);
          const createdLesson = lessonResponse.data;
          
          // Create a quiz section for this lesson
          const sectionResponse = await api.post(`/lessons/${createdLesson.id}/sections`, {
            title: lessonForm.title + ' Quiz',
            type: 'quiz',
            order: 1,
            is_published: true
          });
          
          const createdSection = sectionResponse.data;
          
          // Open quiz builder with empty form
          setEditingSection(createdSection);
          setEditingQuiz({
            section_id: createdSection.id,
            lesson_id: createdLesson.id,
            title: '',
            description: '',
            time_limit: '',
            passing_score: 70,
            max_attempts: 3,
            questions: []
          });
          setShowLessonForm(false);
          setShowQuizBuilder(true);
          queryClient.invalidateQueries(['course-modules']);
        } catch (error) {
          console.error('Error creating quiz lesson:', error);
          alert('Error creating quiz lesson: ' + (error.response?.data?.message || error.message));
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
    }
  };

  const handleSectionSubmit = async (e) => {
    e.preventDefault();
    
    const formData = new FormData();
    formData.append('title', sectionForm.title);
    formData.append('content', sectionForm.content || '');
    formData.append('type', sectionForm.type);
    formData.append('video_url', sectionForm.video_url || '');
    
    const hasFile = sectionForm.video_file && sectionForm.video_file instanceof File;
    if (hasFile) {
      formData.append('video_file', sectionForm.video_file);
      setIsUploading(true);
      setUploadProgress(0);
    }
    
    formData.append('video_duration', sectionForm.video_duration || '');
    formData.append('order', sectionForm.order || '');
    formData.append('is_published', sectionForm.is_published ? '1' : '0');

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
        await api.post(`/sections/${editingSection.id}?_method=PUT`, formData, config);
        queryClient.invalidateQueries(['course-modules']);
        setShowSectionForm(false);
        setEditingSection(null);
        setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', order: '', is_published: true });
      } else {
        // If creating a quiz section, open quiz builder modal after creating section
        if (sectionForm.type === 'quiz') {
          const response = await api.post(`/lessons/${selectedLessonId}/sections`, formData, config);
          const createdSection = response.data;
          
          // Open quiz builder modal with empty form
          setEditingSection(createdSection);
          setEditingQuiz({
            section_id: createdSection.id,
            lesson_id: selectedLessonId,
            title: '',
            description: '',
            time_limit: '',
            passing_score: 70,
            max_attempts: 3,
            questions: []
          });
          setShowSectionForm(false);
          setShowQuizBuilder(true);
        } else {
          await api.post(`/lessons/${selectedLessonId}/sections`, formData, config);
          queryClient.invalidateQueries(['course-modules']);
          setShowSectionForm(false);
          setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', order: '', is_published: true });
        }
      }
    } catch (error) {
      console.error('❌ Section submit error:', error);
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
      quiz_id: lesson.quiz_id || '',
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
    setLessonForm({ title: '', content: '', type: 'reading', quiz_id: '', video_url: '', video_file: null, video_duration: '', order: '', is_published: true, is_free_preview: false });
    setShowLessonForm(true);
  };

  const handleAddSection = (lessonId) => {
    setSelectedLessonId(lessonId);
    setEditingSection(null);
    setSectionForm({ title: '', content: '', type: 'text', video_url: '', video_file: null, video_duration: '', order: '', is_published: true });
    setShowSectionForm(true);
  };

  const handleEditSection = (section, lesson) => {
    // If it's a quiz section, open quiz builder instead
    if (section.type === 'quiz') {
      setEditingSection(section);
      
      if (section.quiz) {
        const quizToEdit = {
          id: section.quiz.id,
          section_id: section.id,
          lesson_id: lesson.id,
          title: section.quiz.title,
          description: section.quiz.description || '',
          time_limit: section.quiz.time_limit,
          passing_score: section.quiz.passing_score,
          max_attempts: section.quiz.max_attempts,
          questions: section.quiz.questions || []
        };
        setEditingQuiz(quizToEdit);
      } else {
        // Create new quiz - empty form
        setEditingQuiz({
          section_id: section.id,
          lesson_id: lesson.id,
          title: '',
          description: '',
          time_limit: '',
          passing_score: 70,
          max_attempts: 3,
          questions: []
        });
      }
      setShowQuizBuilder(true);
      return;
    }
    
    // Regular section edit
    setEditingSection(section);
    setSectionForm({
      title: section.title,
      content: section.content || '',
      type: section.type,
      video_url: section.video_url || '',
      video_file: null,
      video_duration: section.video_duration || '',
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
                <label htmlFor="lesson-title">Lesson Title *</label>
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
                  placeholder={
                    sectionForm.type === 'quiz' 
                      ? 'Optional quiz instructions (you will create questions next)...'
                      : sectionForm.type === 'code'
                      ? 'Code exercise instructions and requirements...'
                      : 'Section content in HTML or markdown...'
                  }
                />
              </div>
              {sectionForm.type === 'quiz' && (
                <div className="form-help-text" style={{marginTop: '-10px', marginBottom: '15px', padding: '10px', background: '#e3f2fd', borderRadius: '4px', fontSize: '14px'}}>
                  ℹ️ After creating this section, you'll be redirected to the Quiz Builder to add questions.
                </div>
              )}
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
                    <option value="code">Code Exercise</option>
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
              {sectionForm.type === 'code' && (
                <div className="form-group">
                  <label htmlFor="section-code-starter">Starter Code (optional)</label>
                  <textarea
                    id="section-code-starter"
                    name="starter_code"
                    value={sectionForm.starter_code || ''}
                    onChange={(e) => setSectionForm({...sectionForm, starter_code: e.target.value})}
                    rows="8"
                    placeholder="// Initial code for students..."
                    style={{fontFamily: 'monospace', fontSize: '13px'}}
                  />
                </div>
              )}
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
                                  style={{cursor: section.type === 'quiz' ? 'pointer' : 'default'}}
                                  onClick={() => {
                                    if (section.type === 'quiz') {
                                      // Open quiz builder modal for this section
                                      setEditingSection(section);
                                      
                                      // If quiz already exists, load it; otherwise create new
                                      if (section.quiz) {
                                        console.log('🔍 Loading existing quiz:', section.quiz);
                                        console.log('📝 Quiz ID:', section.quiz.id);
                                        console.log('❓ Questions count:', section.quiz.questions?.length || 0);
                                        console.log('📋 Full section data:', section);
                                        
                                        const quizToEdit = {
                                          id: section.quiz.id,
                                          section_id: section.id,
                                          lesson_id: lesson.id,
                                          title: section.quiz.title,
                                          description: section.quiz.description || '',
                                          time_limit: section.quiz.time_limit,
                                          passing_score: section.quiz.passing_score,
                                          max_attempts: section.quiz.max_attempts,
                                          questions: section.quiz.questions || []
                                        };
                                        
                                        console.log('✨ Quiz to edit object:', quizToEdit);
                                        console.log('🆔 Quiz ID in object:', quizToEdit.id);
                                        
                                        setEditingQuiz(quizToEdit);
                                      } else {
                                        // Create new quiz - start with empty form
                                        setEditingQuiz({
                                          section_id: section.id,
                                          lesson_id: lesson.id,
                                          title: '',
                                          description: '',
                                          time_limit: '',
                                          passing_score: 70,
                                          max_attempts: 3,
                                          questions: []
                                        });
                                      }
                                      setShowQuizBuilder(true);
                                    }
                                  }}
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
        <div className="modal-overlay" style={{zIndex: 1001}}>
          <div className="modal-content" style={{maxWidth: '1000px', maxHeight: '90vh', overflow: 'auto'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px'}}>
              <h2>📝 {editingQuiz.id ? 'Edit' : 'Create'} Quiz</h2>
              <button 
                onClick={() => {
                  if (confirm('Close quiz builder? Any unsaved changes will be lost.')) {
                    setShowQuizBuilder(false);
                    setEditingQuiz(null);
                    queryClient.invalidateQueries(['course-modules']);
                  }
                }}
                className="btn-secondary"
              >
                Close
              </button>
            </div>
            
            <div className="quiz-builder-inline">
              {/* Quiz Title and Description */}
              <div style={{marginBottom: '20px', padding: '15px', background: '#fff', border: '1px solid #e0e0e0', borderRadius: '8px'}}>
                <div style={{marginBottom: '15px'}}>
                  <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                    Quiz Title *
                  </label>
                  <input
                    type="text"
                    value={editingQuiz.title || ''}
                    onChange={(e) => setEditingQuiz({...editingQuiz, title: e.target.value})}
                    placeholder="Enter quiz title"
                    style={{width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '16px'}}
                  />
                </div>
                <div>
                  <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                    Description
                  </label>
                  <textarea
                    value={editingQuiz.description || ''}
                    onChange={(e) => setEditingQuiz({...editingQuiz, description: e.target.value})}
                    placeholder="Enter quiz description (optional)"
                    rows="3"
                    style={{width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px', fontSize: '14px', resize: 'vertical'}}
                  />
                </div>
              </div>

              {/* Quiz Settings */}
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
              </div>

              {/* Questions List */}
              <div style={{marginBottom: '20px'}}>
                <h3 style={{marginBottom: '15px'}}>Questions</h3>
                {(!editingQuiz.questions || editingQuiz.questions.length === 0) ? (
                  <div style={{padding: '30px', textAlign: 'center', background: '#f5f5f5', borderRadius: '8px', marginBottom: '15px'}}>
                    <p style={{color: '#666'}}>No questions yet. Add your first question below.</p>
                  </div>
                ) : (
                  <div style={{marginBottom: '15px'}}>
                    {editingQuiz.questions.map((question, index) => (
                      <div key={index} style={{
                        padding: '15px',
                        background: '#fff',
                        border: '1px solid #e0e0e0',
                        borderRadius: '8px',
                        marginBottom: '10px'
                      }}>
                        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start'}}>
                          <div style={{flex: 1}}>
                            <div style={{display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px'}}>
                              <strong>{index + 1}. </strong>
                              <span style={{
                                fontSize: '11px',
                                padding: '3px 8px',
                                background: question.type === 'multiple_choice' ? '#e3f2fd' : 
                                           question.type === 'true_false' ? '#fff3e0' : '#e8f5e9',
                                color: question.type === 'multiple_choice' ? '#1976d2' : 
                                       question.type === 'true_false' ? '#f57c00' : '#388e3c',
                                borderRadius: '4px',
                                fontWeight: '500'
                              }}>
                                {question.type === 'multiple_choice' ? 'Multiple Choice' :
                                 question.type === 'multi_select' ? 'Multiple Selection' :
                                 question.type === 'true_false' ? 'True/False' : 'Matching'}
                              </span>
                            </div>
                            {question.question_text}
                            <div style={{marginTop: '10px', fontSize: '14px', color: '#666'}}>
                              {question.matching_pairs ? (
                                <div style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '8px'
                                }}>
                                  <div style={{
                                    fontSize: '12px',
                                    color: '#1976d2',
                                    fontWeight: '500',
                                    marginBottom: '5px'
                                  }}>
                                    Correct Matches:
                                  </div>
                                  {question.matching_pairs.map((pair, pIndex) => (
                                    <div key={pIndex} style={{
                                      display: 'grid',
                                      gridTemplateColumns: '30px 1fr 30px 1fr',
                                      gap: '10px',
                                      padding: '8px 12px',
                                      background: '#f5f5f5',
                                      borderRadius: '6px',
                                      alignItems: 'center'
                                    }}>
                                      <div style={{
                                        width: '22px',
                                        height: '22px',
                                        borderRadius: '50%',
                                        background: '#1976d2',
                                        color: 'white',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '11px',
                                        fontWeight: 'bold'
                                      }}>
                                        {pIndex + 1}
                                      </div>
                                      <span style={{fontWeight: '500'}}>{pair.term}</span>
                                      <span style={{textAlign: 'center', color: '#4caf50'}}>✓</span>
                                      <span>{pair.definition}</span>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                question.answers?.map((answer, aIndex) => (
                                  <div key={aIndex} style={{
                                    padding: '5px 10px',
                                    marginBottom: '5px',
                                    background: answer.is_correct ? '#e8f5e9' : '#f5f5f5',
                                    borderRadius: '4px'
                                  }}>
                                    {answer.is_correct && '✓ '}{answer.answer_text}
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                          <div style={{display: 'flex', gap: '8px'}}>
                            <button
                              onClick={() => {
                                // Edit question - convert back to form
                                const q = editingQuiz.questions[index];
                                
                                // Pre-fill the form fields
                                document.getElementById('new-question-text').value = q.question_text;
                                document.getElementById('question-type').value = q.type;
                                
                                // Show appropriate section
                                if (q.type === 'matching') {
                                  document.getElementById('answers-section').style.display = 'none';
                                  document.getElementById('matching-section').style.display = 'block';
                                  // Fill matching pairs
                                  q.matching_pairs?.forEach((pair, idx) => {
                                    document.getElementById(`match-term-${idx + 1}`).value = pair.term || '';
                                    document.getElementById(`match-def-${idx + 1}`).value = pair.definition || '';
                                  });
                                } else {
                                  document.getElementById('answers-section').style.display = 'block';
                                  document.getElementById('matching-section').style.display = 'none';
                                  
                                  // Set answer count and fill answers
                                  const ansCount = q.answers?.length || 4;
                                  setAnswerCount(ansCount);
                                  
                                  setTimeout(() => {
                                    q.answers?.forEach((ans, idx) => {
                                      const textEl = document.getElementById(`answer-${idx + 1}-text`);
                                      const correctEl = document.getElementById(`answer-${idx + 1}-correct`);
                                      if (textEl && correctEl) {
                                        textEl.value = ans.answer_text;
                                        correctEl.checked = ans.is_correct;
                                        
                                        // Handle true/false radio vs checkbox
                                        if (q.type === 'true_false') {
                                          textEl.disabled = true;
                                        }
                                      }
                                    });
                                  }, 100);
                                }
                                
                                // Remove the question from the list (will be re-added when saved)
                                const newQuestions = editingQuiz.questions.filter((_, i) => i !== index);
                                setEditingQuiz({...editingQuiz, questions: newQuestions});
                                
                                // Scroll to form
                                document.getElementById('add-question-section')?.scrollIntoView({ behavior: 'smooth' });
                              }}
                              style={{
                                padding: '5px 10px',
                                background: '#2196f3',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                const newQuestions = editingQuiz.questions.filter((_, i) => i !== index);
                                setEditingQuiz({...editingQuiz, questions: newQuestions});
                              }}
                              style={{
                                padding: '5px 10px',
                                background: '#f44336',
                                color: 'white',
                                border: 'none',
                                borderRadius: '4px',
                                cursor: 'pointer',
                                fontSize: '12px'
                              }}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add Question Form */}
                <div id="add-question-section" style={{padding: '20px', background: '#f8f9fa', borderRadius: '8px'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px'}}>
                    <h4 style={{margin: 0}}>Add New Question</h4>
                    <div style={{
                      padding: '8px 12px',
                      background: '#2196f3',
                      color: 'white',
                      borderRadius: '6px',
                      fontSize: '13px',
                      fontWeight: '500'
                    }}>
                      ⚠️ Click "Add Question" button after filling each question!
                    </div>
                  </div>
                  
                  <div style={{marginBottom: '15px'}}>
                    <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                      Question Type *
                    </label>
                    <select
                      id="question-type"
                      defaultValue="multiple_choice"
                      onChange={(e) => {
                        const type = e.target.value;
                        // Show/hide answer options based on type
                        document.getElementById('answers-section').style.display = 
                          type === 'matching' ? 'none' : 'block';
                        document.getElementById('matching-section').style.display = 
                          type === 'matching' ? 'block' : 'none';
                        
                        // For true/false, pre-fill answers and set up radio buttons
                        if (type === 'true_false') {
                          setAnswerCount(2);
                          setTimeout(() => {
                            document.getElementById('answer-1-text').value = 'True';
                            document.getElementById('answer-2-text').value = 'False';
                            document.getElementById('answer-1-text').disabled = true;
                            document.getElementById('answer-2-text').disabled = true;
                            // Change checkboxes to radio buttons for true/false
                            document.getElementById('answer-1-correct').type = 'radio';
                            document.getElementById('answer-2-correct').type = 'radio';
                            document.getElementById('answer-1-correct').name = 'true-false-answer';
                            document.getElementById('answer-2-correct').name = 'true-false-answer';
                            document.getElementById('answer-1-correct').checked = false;
                            document.getElementById('answer-2-correct').checked = false;
                          }, 0);
                        } else if (type === 'multiple_choice') {
                          // Single answer - use radio buttons
                          setAnswerCount(4);
                          setTimeout(() => {
                            for (let i = 1; i <= 4; i++) {
                              if (document.getElementById(`answer-${i}-text`)) {
                                document.getElementById(`answer-${i}-text`).value = '';
                                document.getElementById(`answer-${i}-text`).disabled = false;
                                document.getElementById(`answer-${i}-correct`).type = 'radio';
                                document.getElementById(`answer-${i}-correct`).name = 'multiple-choice-answer';
                                document.getElementById(`answer-${i}-correct`).checked = false;
                              }
                            }
                          }, 0);
                        } else if (type === 'multi_select') {
                          // Multiple answers - use checkboxes
                          setAnswerCount(4);
                          setTimeout(() => {
                            for (let i = 1; i <= 4; i++) {
                              if (document.getElementById(`answer-${i}-text`)) {
                                document.getElementById(`answer-${i}-text`).value = '';
                                document.getElementById(`answer-${i}-text`).disabled = false;
                                document.getElementById(`answer-${i}-correct`).type = 'checkbox';
                                document.getElementById(`answer-${i}-correct`).name = '';
                                document.getElementById(`answer-${i}-correct`).checked = false;
                              }
                            }
                          }, 0);
                        } else {
                          // Reset to checkboxes for other types
                          setAnswerCount(4);
                          setTimeout(() => {
                            for (let i = 1; i <= answerCount; i++) {
                              if (document.getElementById(`answer-${i}-text`)) {
                                document.getElementById(`answer-${i}-text`).value = '';
                                document.getElementById(`answer-${i}-text`).disabled = false;
                                document.getElementById(`answer-${i}-correct`).type = 'checkbox';
                                document.getElementById(`answer-${i}-correct`).name = '';
                                document.getElementById(`answer-${i}-correct`).checked = false;
                              }
                            }
                          }, 0);
                        }
                      }}
                      style={{width: '100%', padding: '8px', border: '1px solid #ddd', borderRadius: '4px'}}
                    >
                      <option value="multiple_choice">Multiple Choice (Single Answer)</option>
                      <option value="multi_select">Multiple Selection (Multiple Answers)</option>
                      <option value="true_false">True or False</option>
                      <option value="matching">Matching Type</option>
                    </select>
                  </div>
                  
                  <div style={{marginBottom: '15px'}}>
                    <label style={{display: 'block', marginBottom: '5px', fontSize: '14px', fontWeight: '500'}}>
                      Question Text *
                    </label>
                    <textarea
                      placeholder="Enter your question..."
                      rows="3"
                      style={{width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px', resize: 'vertical'}}
                      id="new-question-text"
                    />
                  </div>
                  
                  {/* Multiple Choice / True False Answers */}
                  <div id="answers-section" style={{marginBottom: '15px'}}>
                    <label style={{display: 'block', marginBottom: '10px', fontSize: '14px', fontWeight: '500'}}>
                      Answer Options (check correct answer)
                    </label>
                    {Array.from({ length: answerCount }, (_, i) => i + 1).map(num => (
                      <div key={num} id={`answer-${num}-row`} style={{display: 'flex', gap: '10px', marginBottom: '8px', alignItems: 'center'}}>
                        <input
                          type="checkbox"
                          id={`answer-${num}-correct`}
                          style={{width: '20px', height: '20px'}}
                        />
                        <input
                          type="text"
                          placeholder={`Answer ${num}`}
                          id={`answer-${num}-text`}
                          style={{flex: 1, padding: '8px', border: '1px solid #ddd', borderRadius: '4px'}}
                        />
                        {num > 2 && document.getElementById('question-type')?.value === 'multiple_choice' && (
                          <button
                            type="button"
                            onClick={() => {
                              if (answerCount > 2) {
                                setAnswerCount(answerCount - 1);
                              }
                            }}
                            style={{
                              padding: '6px 10px',
                              background: '#f44336',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            ✕
                          </button>
                        )}
                      </div>
                    ))}
                    {document.getElementById('question-type')?.value !== 'true_false' && (
                      <button
                        type="button"
                        onClick={() => setAnswerCount(answerCount + 1)}
                        style={{
                          padding: '8px 16px',
                          background: '#2196f3',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '13px',
                          marginTop: '5px'
                        }}
                      >
                        + Add Choice
                      </button>
                    )}
                  </div>

                  {/* Matching Type Section */}
                  <div id="matching-section" style={{display: 'none', marginBottom: '15px'}}>
                    <label style={{display: 'block', marginBottom: '10px', fontSize: '14px', fontWeight: '500'}}>
                      Matching Pairs (Items will be shuffled for students)
                    </label>
                    <p style={{fontSize: '12px', color: '#666', marginBottom: '10px'}}>
                      Create terms (Column A) and their matching definitions (Column B). 
                      Each term has a corresponding definition in the same row.
                    </p>
                    <div style={{marginBottom: '10px'}}>
                      {[1, 2, 3, 4, 5].map(num => (
                        <div key={num} style={{
                          display: 'grid', 
                          gridTemplateColumns: '30px 1fr 30px 1fr', 
                          gap: '10px', 
                          marginBottom: '10px',
                          alignItems: 'center',
                          padding: '10px',
                          background: '#fff',
                          borderRadius: '6px',
                          border: '1px solid #e0e0e0'
                        }}>
                          <div style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: '#1976d2',
                            color: 'white',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '12px',
                            fontWeight: 'bold'
                          }}>
                            {num}
                          </div>
                          <input
                            type="text"
                            placeholder={`Term ${num}`}
                            id={`match-term-${num}`}
                            style={{
                              padding: '8px 12px',
                              border: '1px solid #ddd',
                              borderRadius: '4px',
                              fontSize: '14px'
                            }}
                          />
                          <div style={{
                            fontSize: '16px',
                            color: '#666',
                            textAlign: 'center'
                          }}>
                            →
                          </div>
                          <input
                            type="text"
                            placeholder={`Definition ${num}`}
                            id={`match-def-${num}`}
                            style={{
                              padding: '8px 12px',
                              border: '1px solid #ddd',
                              borderRadius: '4px',
                              fontSize: '14px'
                            }}
                          />
                        </div>
                      ))}
                    </div>
                    <div style={{
                      padding: '10px',
                      background: '#e3f2fd',
                      borderRadius: '4px',
                      fontSize: '13px',
                      color: '#1565c0'
                    }}>
                      💡 Tip: Each term will automatically match with its corresponding definition in the same row. 
                      Students will see shuffled options and must match them correctly.
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      console.log('Add Question button clicked');
                      
                      const questionText = document.getElementById('new-question-text').value;
                      const questionType = document.getElementById('question-type').value;
                      
                      console.log('Question text:', questionText);
                      console.log('Question type:', questionType);
                      
                      if (!questionText.trim()) {
                        alert('Please enter a question');
                        return;
                      }

                      let newQuestion = {
                        question_text: questionText,
                        type: questionType,
                        points: 1,
                        order: (editingQuiz.questions || []).length, // Set order based on current question count
                        answers: []
                      };

                      if (questionType === 'matching') {
                        // Handle matching type
                        const pairs = [];
                        for (let i = 1; i <= 5; i++) {
                          const term = document.getElementById(`match-term-${i}`).value;
                          const def = document.getElementById(`match-def-${i}`).value;
                          if (term.trim() && def.trim()) {
                            pairs.push({
                              term: term.trim(),
                              definition: def.trim(),
                              correct_match: i // Each term matches with its corresponding definition
                            });
                          }
                        }
                        
                        if (pairs.length < 3) {
                          alert('Please add at least 3 matching pairs');
                          return;
                        }
                        
                        newQuestion.matching_pairs = pairs;
                        // Store as JSON string for the backend
                        newQuestion.correct_answer = JSON.stringify(
                          pairs.reduce((acc, pair, idx) => {
                            acc[idx + 1] = idx + 1; // Term 1 matches Definition 1, etc.
                            return acc;
                          }, {})
                        );
                        newQuestion.answers = pairs.map((p, idx) => ({
                          answer_text: `${p.term}||${p.definition}`,
                          is_correct: true,
                          order: idx
                        }));
                      } else {
                        // Handle multiple choice and true/false
                        const answers = [];
                        let hasCorrect = false;
                        
                        for (let i = 1; i <= answerCount; i++) {
                          const textEl = document.getElementById(`answer-${i}-text`);
                          const correctEl = document.getElementById(`answer-${i}-correct`);
                          if (textEl && correctEl) {
                            const text = textEl.value;
                            const isCorrect = correctEl.checked;
                            if (text.trim()) {
                              answers.push({ 
                                answer_text: text, 
                                is_correct: isCorrect,
                                order: answers.length // Set order based on current answers count
                              });
                              if (isCorrect) hasCorrect = true;
                            }
                          }
                        }

                        if (answers.length < 2) {
                          alert('Please add at least 2 answers');
                          return;
                        }
                        if (!hasCorrect) {
                          alert('Please mark at least one answer as correct');
                          return;
                        }
                        
                        newQuestion.answers = answers;
                      }

                      console.log('Adding new question:', newQuestion);
                      console.log('Current questions:', editingQuiz.questions);

                      setEditingQuiz({
                        ...editingQuiz,
                        questions: [...(editingQuiz.questions || []), newQuestion]
                      });

                      console.log('Question added successfully');

                      // Clear form
                      document.getElementById('new-question-text').value = '';
                      if (questionType === 'matching') {
                        for (let i = 1; i <= 5; i++) {
                          document.getElementById(`match-term-${i}`).value = '';
                          document.getElementById(`match-def-${i}`).value = '';
                        }
                      } else {
                        for (let i = 1; i <= answerCount; i++) {
                          const textEl = document.getElementById(`answer-${i}-text`);
                          const correctEl = document.getElementById(`answer-${i}-correct`);
                          if (textEl && correctEl) {
                            textEl.value = '';
                            textEl.disabled = false;
                            correctEl.checked = false;
                          }
                        }
                      }
                      document.getElementById('question-type').value = 'multiple_choice';
                      document.getElementById('answers-section').style.display = 'block';
                      document.getElementById('matching-section').style.display = 'none';
                      setAnswerCount(4); // Reset to 4 choices
                    }}
                    className="btn-primary"
                    style={{
                      padding: '12px 24px',
                      fontSize: '16px',
                      fontWeight: 'bold',
                      background: '#4caf50',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <Plus size={20} />
                    Add Question to List
                  </button>
                </div>
              </div>

              {/* Save Quiz Button */}
              <div style={{display: 'flex', gap: '10px', justifyContent: 'flex-end'}}>
                <button
                  onClick={() => {
                    if (!editingQuiz.questions || editingQuiz.questions.length === 0) {
                      alert('Please add at least one question');
                      return;
                    }

                    // Save quiz via API
                    const quizData = {
                      lesson_id: editingQuiz.lesson_id,
                      section_id: editingQuiz.section_id,
                      title: editingQuiz.title,
                      description: editingQuiz.description || '',
                      type: 'graded',
                      time_limit: editingQuiz.time_limit || null,
                      passing_score: editingQuiz.passing_score || 70,
                      max_attempts: editingQuiz.max_attempts || 3,
                      show_correct_answers: true,
                      randomize_questions: false,
                      is_published: true,
                      questions: editingQuiz.questions
                    };

                    console.log('💾 Saving quiz...');
                    console.log('📋 editingQuiz object:', editingQuiz);
                    console.log('🆔 editingQuiz.id:', editingQuiz.id);
                    console.log('📝 Quiz ID type:', typeof editingQuiz.id);
                    console.log('✅ Will use:', editingQuiz.id ? 'PUT (update)' : 'POST (create)');
                    console.log('🔢 Total questions:', editingQuiz.questions.length);
                    console.log('📊 Questions:', editingQuiz.questions);
                    console.log('Quiz data:', quizData);

                    // Check if updating existing quiz or creating new
                    const apiCall = editingQuiz.id 
                      ? api.put(`/quizzes/${editingQuiz.id}`, quizData)
                      : api.post('/quizzes', quizData);

                    console.log('🌐 API Call:', editingQuiz.id ? `PUT /quizzes/${editingQuiz.id}` : 'POST /quizzes');

                    apiCall
                      .then((response) => {
                        console.log('✅ Quiz saved successfully!', response.data);
                        
                        // Update editingQuiz with returned quiz data (including ID if newly created)
                        if (!editingQuiz.id && response.data.id) {
                          console.log('📝 New quiz created with ID:', response.data.id);
                          setEditingQuiz({
                            ...editingQuiz,
                            id: response.data.id
                          });
                        }
                        
                        alert(`Quiz ${editingQuiz.id ? 'updated' : 'created'} successfully!`);
                        setShowQuizBuilder(false);
                        setEditingQuiz(null);
                        queryClient.invalidateQueries(['course', slug]);
                      })
                      .catch(error => {
                        console.error('❌ Error saving quiz:', error);
                        alert('Error saving quiz: ' + (error.response?.data?.message || error.message));
                      });
                  }}
                  className="btn-primary"
                  style={{padding: '12px 24px'}}
                >
                  <Save size={18} />
                  Save Quiz
                </button>
              </div>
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
