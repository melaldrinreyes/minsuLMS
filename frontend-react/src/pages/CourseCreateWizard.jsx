import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { Save, X, Plus, Trash2, ChevronRight, ChevronLeft, BookOpen, FileText } from 'lucide-react';
import api from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import './AdminPages.css';
import './CourseWizard.css';

function CourseCreateWizard() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const toast = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [error, setError] = useState('');
  const [createdCourseId, setCreatedCourseId] = useState(null);

  const { data: certifications, isLoading: certsLoading } = useQuery({
    queryKey: ['certifications'],
    queryFn: async () => {
      const response = await api.get('/certifications');
      return response.data;
    },
  });

  const { data: instructors } = useQuery({
    queryKey: ['instructors'],
    queryFn: async () => {
      const response = await api.get('/admin/users?role=instructor');
      return response.data;
    },
    enabled: user?.role === 'admin', // Only admin can fetch instructor list
  });

  // Step 1: Course Details
  const [courseData, setCourseData] = useState({
    certification_id: '',
    instructor_id: '',
    title: '',
    slug: '',
    description: '',
    learning_objectives: '',
    difficulty_level: 'Beginner',
    estimated_hours: '',
    thumbnail_url: '',
    materials: [],
    is_published: true,
  });

  // Step 2: Modules/Topics
  const [modules, setModules] = useState([
    { id: Date.now(), title: '', description: '', estimated_hours: '', order: 1, lessons: [] }
  ]);

  const createCourseMutation = useMutation({
    mutationFn: async (data) => {
      const formData = new FormData();
      Object.keys(data).forEach(key => {
        if (key === 'materials' && data.materials?.length > 0) {
          data.materials.forEach(file => {
            formData.append('materials[]', file);
          });
        } else if (key !== 'materials') {
          formData.append(key, data[key] || '');
        }
      });
      
      const response = await api.post('/courses', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data;
    },
    onSuccess: (data) => {
      setCreatedCourseId(data.id);
      toast.success('Course details saved! Add topics next.');
      setCurrentStep(2);
    },
    onError: (err) => {
      const errorMsg = err.response?.data?.message || 'Failed to create course';
      setError(errorMsg);
      toast.error(errorMsg);
    },
  });

  const createModulesMutation = useMutation({
    mutationFn: async ({ courseId, modules }) => {
      const promises = modules.map(module => 
        api.post(`/courses/${courseId}/modules`, {
          title: module.title,
          description: module.description,
          estimated_hours: module.estimated_hours || null,
          order: module.order,
          is_published: true,
        })
      );
      return Promise.all(promises);
    },
    onSuccess: (createdModules) => {
      // Update modules with created IDs
      const updatedModules = modules.map((module, index) => ({
        ...module,
        id: createdModules[index].data.id
      }));
      setModules(updatedModules);
      toast.success('Topics created! Now add lessons.');
      setCurrentStep(3);
    },
    onError: (err) => {
      const errorMsg = err.response?.data?.message || 'Failed to create modules';
      setError(errorMsg);
      toast.error(errorMsg);
    },
  });

  const createLessonsMutation = useMutation({
    mutationFn: async (modules) => {
      const promises = [];
      modules.forEach(module => {
        if (module.lessons && module.lessons.length > 0) {
          module.lessons.forEach(lesson => {
            const lessonPromise = api.post(`/modules/${module.id}/lessons`, {
              title: lesson.title,
              content: lesson.content || '',
              type: lesson.type,
              video_url: lesson.video_url || null,
              video_duration: lesson.video_duration || null,
              order: lesson.order,
              is_published: true,
              is_free_preview: lesson.is_free_preview || false,
            }).then(async (lessonResponse) => {
              const createdLesson = lessonResponse.data;
              
              // If it's a quiz, create the quiz and questions
              if (lesson.type === 'quiz' && lesson.quiz_questions && lesson.quiz_questions.length > 0) {
                const quizData = {
                  lesson_id: createdLesson.id,
                  title: lesson.title,
                  description: lesson.content || '',
                  time_limit: lesson.quiz_time_limit || null,
                  passing_score: lesson.quiz_passing_score || 70,
                  max_attempts: lesson.quiz_max_attempts || null,
                  show_answers: lesson.quiz_show_answers || false,
                  is_published: true,
                };
                
                const quizResponse = await api.post('/quizzes', quizData);
                const createdQuiz = quizResponse.data;
                
                // Create questions and answers
                for (const question of lesson.quiz_questions) {
                  if (question.question_text.trim()) {
                    const questionData = {
                      quiz_id: createdQuiz.id,
                      question_text: question.question_text,
                      question_type: question.question_type,
                      points: question.points || 1,
                      order: question.order,
                    };
                    
                    const questionResponse = await api.post('/quizzes/questions', questionData);
                    const createdQuestion = questionResponse.data;
                    
                    // Create answers
                    if (question.answers && question.answers.length > 0) {
                      for (const answer of question.answers) {
                        if (answer.answer_text.trim()) {
                          await api.post('/quizzes/questions/answers', {
                            question_id: createdQuestion.id,
                            answer_text: answer.answer_text,
                            is_correct: answer.is_correct || false,
                            order: answer.order,
                          });
                        }
                      }
                    }
                  }
                }
              }
              
              // If it's a lab, create the lab
              if (lesson.type === 'lab') {
                await api.post('/labs', {
                  lesson_id: createdLesson.id,
                  title: lesson.title,
                  description: lesson.content || '',
                  instructions: lesson.lab_instructions || '',
                  difficulty: lesson.lab_difficulty || 'medium',
                  estimated_time: lesson.lab_duration || null,
                  required_tools: lesson.lab_requirements || '',
                  is_published: true,
                });
              }
              
              return createdLesson;
            });
            
            promises.push(lessonPromise);
          });
        }
      });
      return Promise.all(promises);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['instructor-courses']);
      queryClient.invalidateQueries(['admin-courses']);
      toast.success('Course created successfully!');
      navigate('/admin/courses');
    },
    onError: (err) => {
      const errorMsg = err.response?.data?.message || 'Failed to create lessons';
      setError(errorMsg);
      toast.error(errorMsg);
    },
  });

  const handleCourseChange = (e) => {
    const { name, value, type, checked } = e.target;
    setCourseData(prev => ({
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
    
    setCourseData(prev => ({
      ...prev,
      title,
      slug
    }));
  };

  const addModule = () => {
    setModules([...modules, {
      id: Date.now(),
      title: '',
      description: '',
      estimated_hours: '',
      order: modules.length + 1,
      lessons: []
    }]);
  };

  const removeModule = (index) => {
    setModules(modules.filter((_, i) => i !== index));
  };

  const updateModule = (index, field, value) => {
    const updated = [...modules];
    updated[index][field] = value;
    setModules(updated);
  };

  const addLesson = (moduleIndex) => {
    const updated = [...modules];
    updated[moduleIndex].lessons.push({
      id: Date.now(),
      title: '',
      content: '',
      type: 'reading',
      video_url: '',
      video_duration: '',
      order: (updated[moduleIndex].lessons?.length || 0) + 1,
      is_free_preview: false,
      // Quiz fields
      quiz_time_limit: '',
      quiz_passing_score: '',
      quiz_max_attempts: '',
      quiz_show_answers: false,
      quiz_questions: [],
      // Lab fields
      lab_duration: '',
      lab_difficulty: 'medium',
      lab_instructions: '',
      lab_requirements: '',
    });
    setModules(updated);
  };

  const removeLesson = (moduleIndex, lessonIndex) => {
    const updated = [...modules];
    updated[moduleIndex].lessons.splice(lessonIndex, 1);
    setModules(updated);
  };

  const updateLesson = (moduleIndex, lessonIndex, field, value) => {
    const updated = [...modules];
    updated[moduleIndex].lessons[lessonIndex][field] = value;
    setModules(updated);
  };

  // Quiz question management
  const addQuizQuestion = (moduleIndex, lessonIndex) => {
    const updated = [...modules];
    if (!updated[moduleIndex].lessons[lessonIndex].quiz_questions) {
      updated[moduleIndex].lessons[lessonIndex].quiz_questions = [];
    }
    updated[moduleIndex].lessons[lessonIndex].quiz_questions.push({
      id: Date.now(),
      question_text: '',
      question_type: 'multiple_choice',
      points: 1,
      order: updated[moduleIndex].lessons[lessonIndex].quiz_questions.length + 1,
      answers: [
        { id: Date.now() + 1, answer_text: '', is_correct: false, order: 1 },
        { id: Date.now() + 2, answer_text: '', is_correct: false, order: 2 },
      ]
    });
    setModules(updated);
  };

  const removeQuizQuestion = (moduleIndex, lessonIndex, questionIndex) => {
    const updated = [...modules];
    updated[moduleIndex].lessons[lessonIndex].quiz_questions.splice(questionIndex, 1);
    setModules(updated);
  };

  const updateQuizQuestion = (moduleIndex, lessonIndex, questionIndex, field, value) => {
    const updated = [...modules];
    updated[moduleIndex].lessons[lessonIndex].quiz_questions[questionIndex][field] = value;
    setModules(updated);
  };

  const addQuizAnswer = (moduleIndex, lessonIndex, questionIndex) => {
    const updated = [...modules];
    const question = updated[moduleIndex].lessons[lessonIndex].quiz_questions[questionIndex];
    question.answers.push({
      id: Date.now(),
      answer_text: '',
      is_correct: false,
      order: question.answers.length + 1
    });
    setModules(updated);
  };

  const removeQuizAnswer = (moduleIndex, lessonIndex, questionIndex, answerIndex) => {
    const updated = [...modules];
    updated[moduleIndex].lessons[lessonIndex].quiz_questions[questionIndex].answers.splice(answerIndex, 1);
    setModules(updated);
  };

  const updateQuizAnswer = (moduleIndex, lessonIndex, questionIndex, answerIndex, field, value) => {
    const updated = [...modules];
    updated[moduleIndex].lessons[lessonIndex].quiz_questions[questionIndex].answers[answerIndex][field] = value;
    setModules(updated);
  };

  const handleStep1Submit = (e) => {
    e.preventDefault();
    setError('');
    
    const slug = courseData.slug || courseData.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    
    createCourseMutation.mutate({ ...courseData, slug });
  };

  const handleStep2Submit = (e) => {
    e.preventDefault();
    setError('');
    
    if (modules.length === 0 || !modules.some(m => m.title)) {
      setError('Please add at least one module with a title');
      return;
    }

    const validModules = modules.filter(m => m.title.trim() !== '');
    createModulesMutation.mutate({ courseId: createdCourseId, modules: validModules });
  };

  const handleStep3Submit = (e) => {
    e.preventDefault();
    setError('');
    
    createLessonsMutation.mutate(modules);
  };

  const handleSkipLessons = () => {
    queryClient.invalidateQueries(['instructor-courses']);
    queryClient.invalidateQueries(['admin-courses']);
    navigate('/admin/courses');
  };

  if (certsLoading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="admin-page">
      <div className="wizard-header">
        <h1>Create New Course</h1>
        <div className="wizard-steps">
          <div className={`step ${currentStep >= 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}>
            <div className="step-number">1</div>
            <div className="step-label">Course Details</div>
          </div>
          <div className={`step ${currentStep >= 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}>
            <div className="step-number">2</div>
            <div className="step-label">Topics/Modules</div>
          </div>
          <div className={`step ${currentStep >= 3 ? 'active' : ''}`}>
            <div className="step-number">3</div>
            <div className="step-label">Lessons</div>
          </div>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}

      {/* STEP 1: Course Details */}
      {currentStep === 1 && (
        <form onSubmit={handleStep1Submit} className="wizard-form">
          <div className="form-section">
            <h2>Course Information</h2>
            
            <div className="form-group">
              <label>Course Title *</label>
              <input
                type="text"
                name="title"
                value={courseData.title}
                onChange={handleTitleChange}
                required
                placeholder="e.g., CCNA 200-301 Complete Course"
              />
            </div>

            <div className="form-group">
              <label>Slug (URL)</label>
              <input
                type="text"
                name="slug"
                value={courseData.slug}
                onChange={handleCourseChange}
                placeholder="Auto-generated from title"
              />
            </div>

            <div className="form-group">
              <label>Certification *</label>
              <select
                name="certification_id"
                value={courseData.certification_id}
                onChange={handleCourseChange}
                required
              >
                <option value="">Select Certification</option>
                {certifications?.data?.map(cert => (
                  <option key={cert.id} value={cert.id}>{cert.name}</option>
                ))}
              </select>
            </div>

            {user?.role === 'admin' && (
              <div className="form-group">
                <label>Assign Instructor</label>
                <select
                  name="instructor_id"
                  value={courseData.instructor_id}
                  onChange={handleCourseChange}
                >
                  <option value="">Select Instructor</option>
                  {instructors?.data?.map(instructor => (
                    <option key={instructor.id} value={instructor.id}>
                      {instructor.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="form-group">
              <label>Description *</label>
              <textarea
                name="description"
                value={courseData.description}
                onChange={handleCourseChange}
                rows="4"
                required
                placeholder="Describe what students will learn..."
              />
            </div>

            <div className="form-group">
              <label>Learning Objectives</label>
              <textarea
                name="learning_objectives"
                value={courseData.learning_objectives}
                onChange={handleCourseChange}
                rows="4"
                placeholder="List the key learning outcomes..."
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Difficulty Level</label>
                <select
                  name="difficulty_level"
                  value={courseData.difficulty_level}
                  onChange={handleCourseChange}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>

              <div className="form-group">
                <label>Estimated Hours</label>
                <input
                  type="number"
                  name="estimated_hours"
                  value={courseData.estimated_hours}
                  onChange={handleCourseChange}
                  min="1"
                  placeholder="e.g., 40"
                />
              </div>
            </div>

            <div className="form-group">
              <label>Thumbnail URL</label>
              <input
                type="url"
                name="thumbnail_url"
                value={courseData.thumbnail_url}
                onChange={handleCourseChange}
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="form-group">
              <label>Course Materials (PDF, DOC, PPT, ZIP, etc.)</label>
              <input
                type="file"
                name="materials"
                multiple
                accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.rar"
                onChange={(e) => setCourseData({...courseData, materials: Array.from(e.target.files)})}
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
                  checked={courseData.is_published}
                  onChange={handleCourseChange}
                />
                <span>Publish immediately</span>
              </label>
            </div>
          </div>

          <div className="wizard-actions">
            <button type="button" onClick={() => navigate('/admin/courses')} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={createCourseMutation.isPending}>
              <span>Next: Add Topics</span>
              <ChevronRight size={20} />
            </button>
          </div>
        </form>
      )}

      {/* STEP 2: Modules/Topics */}
      {currentStep === 2 && (
        <form onSubmit={handleStep2Submit} className="wizard-form">
          <div className="form-section">
            <div className="section-header">
              <h2>Course Topics/Modules</h2>
              <button type="button" onClick={addModule} className="btn-primary btn-small">
                <Plus size={16} />
                Add Topic
              </button>
            </div>

            <div className="modules-builder">
              {modules.map((module, index) => (
                <div key={module.id} className="module-builder-item">
                  <div className="item-header">
                    <BookOpen size={20} />
                    <span>Topic {index + 1}</span>
                    {modules.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeModule(index)}
                        className="btn-icon btn-danger"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  <div className="form-group">
                    <label>Topic Title *</label>
                    <input
                      type="text"
                      value={module.title}
                      onChange={(e) => updateModule(index, 'title', e.target.value)}
                      placeholder="e.g., Network Fundamentals"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label>Description</label>
                    <textarea
                      value={module.description}
                      onChange={(e) => updateModule(index, 'description', e.target.value)}
                      rows="2"
                      placeholder="Brief description of this topic..."
                    />
                  </div>

                  <div className="form-group">
                    <label>Estimated Hours</label>
                    <input
                      type="number"
                      value={module.estimated_hours}
                      onChange={(e) => updateModule(index, 'estimated_hours', e.target.value)}
                      min="1"
                      placeholder="e.g., 5"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="wizard-actions">
            <button type="button" onClick={() => setCurrentStep(1)} className="btn-secondary">
              <ChevronLeft size={20} />
              Back
            </button>
            <button type="submit" className="btn-primary" disabled={createModulesMutation.isPending}>
              <span>Next: Add Lessons</span>
              <ChevronRight size={20} />
            </button>
          </div>
        </form>
      )}

      {/* STEP 3: Lessons/Subtopics */}
      {currentStep === 3 && (
        <form onSubmit={handleStep3Submit} className="wizard-form">
          <div className="form-section">
            <div className="section-header">
              <h2>Add Lessons to Topics</h2>
              <p className="help-text">Add lessons (subtopics) to each topic. You can skip this and add lessons later.</p>
            </div>

            <div className="lessons-builder">
              {modules.map((module, moduleIndex) => (
                <div key={module.id} className="topic-lessons-section">
                  <div className="topic-header">
                    <BookOpen size={20} />
                    <h3>{module.title}</h3>
                    <button
                      type="button"
                      onClick={() => addLesson(moduleIndex)}
                      className="btn-primary btn-small"
                    >
                      <Plus size={16} />
                      Add Lesson
                    </button>
                  </div>

                  {module.lessons && module.lessons.length > 0 ? (
                    <div className="lessons-list">
                      {module.lessons.map((lesson, lessonIndex) => (
                        <div key={lesson.id} className="lesson-builder-item">
                          <div className="item-header">
                            <FileText size={16} />
                            <span>Lesson {lessonIndex + 1}</span>
                            <button
                              type="button"
                              onClick={() => removeLesson(moduleIndex, lessonIndex)}
                              className="btn-icon btn-danger"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          <div className="form-row">
                            <div className="form-group" style={{flex: 2}}>
                              <label>Lesson Title *</label>
                              <input
                                type="text"
                                value={lesson.title}
                                onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'title', e.target.value)}
                                placeholder="e.g., Introduction to Networking"
                                required
                              />
                            </div>

                            <div className="form-group">
                              <label>Type</label>
                              <select
                                value={lesson.type}
                                onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'type', e.target.value)}
                              >
                                <option value="reading">Reading</option>
                                <option value="video">Video</option>
                                <option value="lab">Lab</option>
                                <option value="quiz">Quiz</option>
                              </select>
                            </div>
                          </div>

                          {lesson.type === 'video' && (
                            <div className="form-row">
                              <div className="form-group">
                                <label>Video URL</label>
                                <input
                                  type="url"
                                  value={lesson.video_url}
                                  onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'video_url', e.target.value)}
                                  placeholder="https://youtube.com/..."
                                />
                              </div>
                              <div className="form-group">
                                <label>Duration (seconds)</label>
                                <input
                                  type="number"
                                  value={lesson.video_duration}
                                  onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'video_duration', e.target.value)}
                                  placeholder="e.g., 600"
                                />
                              </div>
                            </div>
                          )}

                          {lesson.type === 'quiz' && (
                            <div className="quiz-info-box">
                              <p><strong>Quiz Settings:</strong></p>
                              <div className="form-row">
                                <div className="form-group">
                                  <label>Time Limit (minutes)</label>
                                  <input
                                    type="number"
                                    value={lesson.quiz_time_limit || ''}
                                    onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'quiz_time_limit', e.target.value)}
                                    placeholder="e.g., 30"
                                    min="1"
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Passing Score (%)</label>
                                  <input
                                    type="number"
                                    value={lesson.quiz_passing_score || ''}
                                    onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'quiz_passing_score', e.target.value)}
                                    placeholder="e.g., 70"
                                    min="0"
                                    max="100"
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Max Attempts</label>
                                  <input
                                    type="number"
                                    value={lesson.quiz_max_attempts || ''}
                                    onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'quiz_max_attempts', e.target.value)}
                                    placeholder="e.g., 3"
                                    min="1"
                                  />
                                </div>
                              </div>
                              <div className="form-group-checkbox">
                                <label>
                                  <input
                                    type="checkbox"
                                    checked={lesson.quiz_show_answers || false}
                                    onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'quiz_show_answers', e.target.checked)}
                                  />
                                  <span>Show correct answers after completion</span>
                                </label>
                              </div>

                              {/* Quiz Questions Builder */}
                              <div className="quiz-questions-section">
                                <div className="section-header" style={{marginTop: '1.5rem'}}>
                                  <h4>Quiz Questions</h4>
                                  <button
                                    type="button"
                                    onClick={() => addQuizQuestion(moduleIndex, lessonIndex)}
                                    className="btn-primary btn-small"
                                  >
                                    <Plus size={14} />
                                    Add Question
                                  </button>
                                </div>

                                {lesson.quiz_questions && lesson.quiz_questions.length > 0 ? (
                                  <div className="questions-list">
                                    {lesson.quiz_questions.map((question, qIndex) => (
                                      <div key={question.id} className="question-builder-item">
                                        <div className="question-header">
                                          <span>Question {qIndex + 1}</span>
                                          <button
                                            type="button"
                                            onClick={() => removeQuizQuestion(moduleIndex, lessonIndex, qIndex)}
                                            className="btn-icon btn-danger"
                                          >
                                            <Trash2 size={14} />
                                          </button>
                                        </div>

                                        <div className="form-group">
                                          <label>Question Text *</label>
                                          <textarea
                                            value={question.question_text}
                                            onChange={(e) => updateQuizQuestion(moduleIndex, lessonIndex, qIndex, 'question_text', e.target.value)}
                                            rows="2"
                                            placeholder="Enter your question here..."
                                            required
                                          />
                                        </div>

                                        <div className="form-row">
                                          <div className="form-group">
                                            <label>Question Type</label>
                                            <select
                                              value={question.question_type}
                                              onChange={(e) => updateQuizQuestion(moduleIndex, lessonIndex, qIndex, 'question_type', e.target.value)}
                                            >
                                              <option value="multiple_choice">Multiple Choice</option>
                                              <option value="true_false">True/False</option>
                                              <option value="short_answer">Short Answer</option>
                                            </select>
                                          </div>
                                          <div className="form-group">
                                            <label>Points</label>
                                            <input
                                              type="number"
                                              value={question.points}
                                              onChange={(e) => updateQuizQuestion(moduleIndex, lessonIndex, qIndex, 'points', e.target.value)}
                                              min="1"
                                              placeholder="1"
                                            />
                                          </div>
                                        </div>

                                        {/* Answers Section */}
                                        {(question.question_type === 'multiple_choice' || question.question_type === 'true_false') && (
                                          <div className="answers-section">
                                            <div className="answers-header">
                                              <label>Answer Choices</label>
                                              {question.question_type === 'multiple_choice' && (
                                                <button
                                                  type="button"
                                                  onClick={() => addQuizAnswer(moduleIndex, lessonIndex, qIndex)}
                                                  className="btn-secondary btn-small"
                                                >
                                                  <Plus size={12} />
                                                  Add Answer
                                                </button>
                                              )}
                                            </div>

                                            {question.answers.map((answer, aIndex) => (
                                              <div key={answer.id} className="answer-item">
                                                <div className="answer-correct-checkbox">
                                                  <input
                                                    type={question.question_type === 'multiple_choice' ? 'radio' : 'checkbox'}
                                                    name={`correct-${moduleIndex}-${lessonIndex}-${qIndex}`}
                                                    checked={answer.is_correct}
                                                    onChange={(e) => {
                                                      // For multiple choice, uncheck all others
                                                      if (question.question_type === 'multiple_choice') {
                                                        const updated = [...modules];
                                                        updated[moduleIndex].lessons[lessonIndex].quiz_questions[qIndex].answers.forEach((a, i) => {
                                                          a.is_correct = i === aIndex;
                                                        });
                                                        setModules(updated);
                                                      } else {
                                                        updateQuizAnswer(moduleIndex, lessonIndex, qIndex, aIndex, 'is_correct', e.target.checked);
                                                      }
                                                    }}
                                                  />
                                                </div>
                                                <input
                                                  type="text"
                                                  value={answer.answer_text}
                                                  onChange={(e) => updateQuizAnswer(moduleIndex, lessonIndex, qIndex, aIndex, 'answer_text', e.target.value)}
                                                  placeholder={`Answer ${aIndex + 1}`}
                                                  className="answer-input"
                                                />
                                                {question.question_type === 'multiple_choice' && question.answers.length > 2 && (
                                                  <button
                                                    type="button"
                                                    onClick={() => removeQuizAnswer(moduleIndex, lessonIndex, qIndex, aIndex)}
                                                    className="btn-icon btn-danger"
                                                  >
                                                    <X size={14} />
                                                  </button>
                                                )}
                                              </div>
                                            ))}
                                            <small style={{display: 'block', marginTop: '5px', color: '#666'}}>
                                              {question.question_type === 'multiple_choice' 
                                                ? 'Select the correct answer by clicking the radio button' 
                                                : 'Check the correct answer'}
                                            </small>
                                          </div>
                                        )}
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="empty-questions">
                                    <p>No questions added yet. Click "Add Question" to create one.</p>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}

                          {lesson.type === 'lab' && (
                            <div className="lab-info-box">
                              <p><strong>Lab Settings:</strong></p>
                              <div className="form-row">
                                <div className="form-group">
                                  <label>Estimated Duration (minutes)</label>
                                  <input
                                    type="number"
                                    value={lesson.lab_duration || ''}
                                    onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'lab_duration', e.target.value)}
                                    placeholder="e.g., 60"
                                    min="1"
                                  />
                                </div>
                                <div className="form-group">
                                  <label>Difficulty</label>
                                  <select
                                    value={lesson.lab_difficulty || 'medium'}
                                    onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'lab_difficulty', e.target.value)}
                                  >
                                    <option value="easy">Easy</option>
                                    <option value="medium">Medium</option>
                                    <option value="hard">Hard</option>
                                  </select>
                                </div>
                              </div>
                              <div className="form-group">
                                <label>Lab Instructions</label>
                                <textarea
                                  value={lesson.lab_instructions || ''}
                                  onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'lab_instructions', e.target.value)}
                                  rows="4"
                                  placeholder="Detailed instructions for completing this lab exercise..."
                                />
                              </div>
                              <div className="form-group">
                                <label>Required Tools/Software</label>
                                <input
                                  type="text"
                                  value={lesson.lab_requirements || ''}
                                  onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'lab_requirements', e.target.value)}
                                  placeholder="e.g., Packet Tracer, GNS3, Virtual Box"
                                />
                              </div>
                            </div>
                          )}

                          <div className="form-group">
                            <label>Content</label>
                            <textarea
                              value={lesson.content}
                              onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'content', e.target.value)}
                              rows="3"
                              placeholder="Lesson content or description..."
                            />
                          </div>

                          <div className="form-group-checkbox">
                            <label>
                              <input
                                type="checkbox"
                                checked={lesson.is_free_preview}
                                onChange={(e) => updateLesson(moduleIndex, lessonIndex, 'is_free_preview', e.target.checked)}
                              />
                              <span>Free Preview</span>
                            </label>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="empty-lessons">
                      <p>No lessons added yet. Click "Add Lesson" to create one.</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="wizard-actions">
            <button type="button" onClick={() => setCurrentStep(2)} className="btn-secondary">
              <ChevronLeft size={20} />
              Back
            </button>
            <button type="button" onClick={handleSkipLessons} className="btn-secondary">
              Skip & Finish Later
            </button>
            <button type="submit" className="btn-primary" disabled={createLessonsMutation.isPending}>
              <Save size={20} />
              Create Course
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

export default CourseCreateWizard;
