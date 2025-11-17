import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Circle, Play, BookOpen, FileText, AlertCircle, Bookmark, BookmarkCheck, StickyNote, X, Save, Plus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import Quiz from '../components/Quiz';
import './CoursePlayer.css';

function CoursePlayer() {
  const { enrollmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [selectedSection, setSelectedSection] = useState(null);
  const [existingAttempt, setExistingAttempt] = useState(null);
  const [expandedModules, setExpandedModules] = useState(new Set());
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoWatched, setVideoWatched] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const queryClient = useQueryClient();

  // Helper function to get embed URL from various video platforms
  const getEmbedUrl = (url) => {
    if (!url) return null;

    // YouTube - use privacy-enhanced mode to reduce tracking
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    if (youtubeMatch) {
      return `https://www.youtube-nocookie.com/embed/${youtubeMatch[1]}`;
    }

    // Vimeo
    const vimeoRegex = /vimeo\.com\/(\d+)/;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
    }

    // If it's already an embed URL or direct video file, return as is
    return url;
  };

  const { data: enrollment, isLoading } = useQuery({
    queryKey: ['enrollment', enrollmentId],
    queryFn: async () => {
      const response = await api.get(`/enrollments/${enrollmentId}`);
      return response.data;
    },
  });

  const progressMutation = useMutation({
    mutationFn: async ({ lessonId, status }) => {
      const response = await api.post('/progress/lesson', {
        lesson_id: lessonId,
        enrollment_id: enrollmentId,
        status: status,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['enrollment', enrollmentId]);
    },
  });

  const sectionProgressMutation = useMutation({
    mutationFn: async ({ sectionId, lessonId }) => {
      const response = await api.post('/progress/section', {
        section_id: sectionId,
        lesson_id: lessonId,
        enrollment_id: enrollmentId,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['enrollment', enrollmentId]);
    },
  });

  // Notes functionality
  const { data: notes } = useQuery({
    queryKey: ['notes', selectedLesson?.id],
    queryFn: async () => {
      const response = await api.get(`/notes?lesson_id=${selectedLesson.id}`);
      return response.data;
    },
    enabled: !!selectedLesson
  });

  const createNoteMutation = useMutation({
    mutationFn: async (noteData) => {
      const response = await api.post('/notes', noteData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notes']);
      setNoteContent('');
      setShowNotes(false);
    }
  });

  const deleteNoteMutation = useMutation({
    mutationFn: async (noteId) => {
      await api.delete(`/notes/${noteId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notes']);
    }
  });

  // Bookmark functionality
  const { data: bookmarkStatus } = useQuery({
    queryKey: ['bookmark', selectedLesson?.id],
    queryFn: async () => {
      const response = await api.get(`/bookmarks/check/${selectedLesson.id}`);
      return response.data;
    },
    enabled: !!selectedLesson,
    onSuccess: (data) => {
      setIsBookmarked(data.bookmarked);
    }
  });

  const toggleBookmarkMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/bookmarks/toggle', {
        lesson_id: selectedLesson.id,
        enrollment_id: enrollmentId
      });
      return response.data;
    },
    onSuccess: (data) => {
      setIsBookmarked(data.bookmarked);
      queryClient.invalidateQueries(['bookmark']);
    }
  });

  const handleSaveNote = () => {
    if (!noteContent.trim()) return;
    
    createNoteMutation.mutate({
      lesson_id: selectedLesson.id,
      enrollment_id: enrollmentId,
      content: noteContent,
      video_timestamp: Math.floor(videoProgress)
    });
  };



  const handleLessonClick = async (lesson) => {
    setSelectedLesson(lesson);
    setSelectedSection(null);
    setExistingAttempt(null);
    setVideoProgress(0);
    setVideoDuration(0);
    setVideoWatched(false);
    
    // Check if quiz has existing attempt
    if (lesson.type === 'quiz' && lesson.quiz) {
      try {
        const { data } = await api.get(`/quizzes/${lesson.quiz.id}/my-attempt`);
        if (data.attempt) {
          setExistingAttempt(data.attempt);
          return;
        }
      } catch (error) {
        // No existing attempt, continue
      }
    }
    
    if (!getLessonProgress(lesson.id)) {
      progressMutation.mutate({
        lessonId: lesson.id,
        status: 'in_progress',
      });
    }
  };

  const handleSectionClick = async (section, lesson) => {
    setSelectedLesson(lesson);
    setSelectedSection(section);
    setExistingAttempt(null);
    setVideoProgress(0);
    setVideoDuration(0);
    setVideoWatched(false);
    
    // Check if quiz section has existing attempt
    if (section.type === 'quiz' && section.quiz) {
      try {
        const { data } = await api.get(`/quizzes/${section.quiz.id}/my-attempt`);
        if (data.attempt) {
          console.log('📝 Found existing quiz attempt:', data.attempt);
          setExistingAttempt(data.attempt);
        }
      } catch (error) {
        console.log('No existing attempt found');
      }
    }
  };

  const handleVideoTimeUpdate = (e) => {
    const video = e.target;
    setVideoProgress(video.currentTime);
    setVideoDuration(video.duration);
    
    // Mark as watched if 90% or more of video is watched
    const watchPercentage = (video.currentTime / video.duration) * 100;
    if (watchPercentage >= 90 && !videoWatched) {
      setVideoWatched(true);
      
      // Auto-mark as complete when video reaches 90%
      if (selectedSection) {
        sectionProgressMutation.mutate({
          sectionId: selectedSection.id,
          lessonId: selectedLesson.id,
        });
      } else if (selectedLesson) {
        progressMutation.mutate({
          lessonId: selectedLesson.id,
          status: 'completed',
        });
      }
    }
  };

  const toggleModule = (moduleId) => {
    setExpandedModules(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) {
        newSet.delete(moduleId);
      } else {
        newSet.add(moduleId);
      }
      return newSet;
    });
  };



  const handleMarkComplete = () => {
    if (selectedSection) {
      // Mark section as complete
      sectionProgressMutation.mutate({
        sectionId: selectedSection.id,
        lessonId: selectedLesson.id,
      });
    } else if (selectedLesson) {
      // Mark lesson as complete
      progressMutation.mutate({
        lessonId: selectedLesson.id,
        status: 'completed',
      });
    }
  };

  const getLessonProgress = (lessonId) => {
    return enrollment?.progress?.find((p) => p.lesson_id === lessonId);
  };

  const isSectionCompleted = (sectionId, lessonId) => {
    const progress = getLessonProgress(lessonId);
    return progress?.completed_sections?.includes(sectionId) || false;
  };

  if (isLoading) {
    return <div className="loading">Loading course...</div>;
  }

  // Auto-expand first module and set first lesson if none selected
  if (!selectedLesson && enrollment?.course?.modules?.[0]?.lessons?.[0]) {
    setSelectedLesson(enrollment.course.modules[0].lessons[0]);
    setExpandedModules(new Set([enrollment.course.modules[0].id]));
  }

  return (
    <div className="course-player">
      <div className="player-sidebar">
        <div className="course-header">
          <h2>{enrollment?.course?.title}</h2>
          <div className="overall-progress">
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${enrollment?.progress_percentage || 0}%` }}
              />
            </div>
            <span className="progress-text">
              {enrollment?.progress_percentage || 0}% Complete
            </span>
          </div>
        </div>

        {/* Course Materials Section */}
        {enrollment?.course?.materials && enrollment.course.materials.length > 0 && (
          <div className="course-materials-sidebar">
            <h3>📚 Course Materials</h3>
            <div className="materials-list">
              {enrollment.course.materials.map((material, index) => (
                <a
                  key={index}
                  href={material.url}
                  download
                  className="material-item"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="material-icon">
                    {material.type?.includes('pdf') && '📄'}
                    {material.type?.includes('word') && '📝'}
                    {material.type?.includes('powerpoint') && '📊'}
                    {material.type?.includes('excel') && '📈'}
                    {material.type?.includes('zip') && '🗜️'}
                    {!material.type?.includes('pdf') && !material.type?.includes('word') && 
                     !material.type?.includes('powerpoint') && !material.type?.includes('excel') && 
                     !material.type?.includes('zip') && '📁'}
                  </span>
                  <span className="material-name">{material.name}</span>
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="modules-list">
          {enrollment?.course?.modules?.map((module) => {
            const isExpanded = expandedModules.has(module.id);
            const moduleProgress = module.lessons?.filter(lesson => 
              getLessonProgress(lesson.id)?.status === 'completed'
            ).length || 0;
            const totalLessons = module.lessons?.length || 0;
            
            return (
              <div key={module.id} className="module">
                <div 
                  className={`module-header ${isExpanded ? 'expanded' : ''}`}
                  onClick={() => toggleModule(module.id)}
                >
                  <div className="module-title-wrapper">
                    <span className="expand-icon">{isExpanded ? '▼' : '▶'}</span>
                    <h3 className="module-title">{module.title}</h3>
                  </div>
                  <span className="module-progress">{moduleProgress}/{totalLessons}</span>
                </div>
                
                {isExpanded && (
                  <div className="lessons">
                {module.lessons?.map((lesson) => {
                  const progress = getLessonProgress(lesson.id);
                  const isCompleted = progress?.status === 'completed';
                  const isActive = selectedLesson?.id === lesson.id && !selectedSection;

                  return (
                    <div key={lesson.id}>
                      <div
                        className={`lesson ${isActive ? 'active' : ''} ${
                          isCompleted ? 'completed' : ''
                        }`}
                        onClick={() => handleLessonClick(lesson)}
                      >
                        <div className="lesson-icon">
                          {isCompleted ? (
                            <CheckCircle size={20} />
                          ) : lesson.type === 'video' ? (
                            <Play size={20} />
                          ) : lesson.type === 'quiz' ? (
                            <BookOpen size={20} />
                          ) : (
                            <FileText size={20} />
                          )}
                        </div>
                        <span className="lesson-title">{lesson.title}</span>
                      </div>
                      
                      {/* Display sections (subtopics) under each lesson - ALWAYS VISIBLE */}
                      {lesson.sections && lesson.sections.length > 0 && (
                        <div className="sections">
                          {lesson.sections.map((section) => {
                            const isSectionActive = selectedSection?.id === section.id;
                            const isCompleted = isSectionCompleted(section.id, lesson.id);
                            return (
                              <div 
                                key={section.id} 
                                className={`section ${isSectionActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSectionClick(section, lesson);
                                }}
                              >
                                <div className="section-icon">
                                  {isCompleted ? (
                                    <CheckCircle size={14} />
                                  ) : (
                                    <Circle size={14} />
                                  )}
                                </div>
                                <span className="section-title">{section.title}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="player-content">
        {selectedLesson ? (
          <>
            {/* Breadcrumb Navigation */}
            <div className="breadcrumb-nav">
              <span className="breadcrumb-item">{enrollment?.course?.title}</span>
              <span className="breadcrumb-separator">›</span>
              <span className="breadcrumb-item">
                {enrollment?.course?.modules?.find(m => 
                  m.lessons?.some(l => l.id === selectedLesson.id)
                )?.title || 'Module'}
              </span>
              <span className="breadcrumb-separator">›</span>
              <span className="breadcrumb-item active">
                {selectedSection ? selectedSection.title : selectedLesson.title}
              </span>
            </div>

            <div className="lesson-header">
              <div className="lesson-header-left">
                <h1>{selectedSection ? selectedSection.title : selectedLesson.title}</h1>
                <span className="lesson-type">{selectedSection ? selectedSection.type : selectedLesson.type}</span>
              </div>
              <div className="lesson-actions-header">
                <button 
                  onClick={() => toggleBookmarkMutation.mutate()}
                  className={`btn-action ${isBookmarked ? 'bookmarked' : ''}`}
                  title={isBookmarked ? 'Remove bookmark' : 'Bookmark this lesson'}
                >
                  {isBookmarked ? <BookmarkCheck size={20} /> : <Bookmark size={20} />}
                  {isBookmarked ? 'Bookmarked' : 'Bookmark'}
                </button>
                <button 
                  onClick={() => setShowNotes(!showNotes)}
                  className="btn-action"
                  title="Take notes"
                >
                  <StickyNote size={20} />
                  Notes ({notes?.length || 0})
                </button>
              </div>
            </div>

            {/* Notes Panel */}
            {showNotes && (
              <div className="notes-panel">
                <div className="notes-panel-header">
                  <h3><StickyNote size={18} /> My Notes</h3>
                  <button onClick={() => setShowNotes(false)} className="btn-close-notes">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="note-editor">
                  <textarea
                    value={noteContent}
                    onChange={(e) => setNoteContent(e.target.value)}
                    placeholder="Take a note... (video timestamp will be saved automatically)"
                    rows={3}
                  />
                  <button 
                    onClick={handleSaveNote}
                    disabled={!noteContent.trim()}
                    className="btn-save-note"
                  >
                    <Save size={16} />
                    Save Note
                  </button>
                </div>

                <div className="notes-list">
                  {notes && notes.length > 0 ? (
                    notes.map(note => (
                      <div key={note.id} className="note-item">
                        <div className="note-header">
                          <span className="note-timestamp">
                            {note.video_timestamp ? (
                              `${Math.floor(note.video_timestamp / 60)}:${String(note.video_timestamp % 60).padStart(2, '0')}`
                            ) : (
                              new Date(note.created_at).toLocaleString()
                            )}
                          </span>
                          <button 
                            onClick={() => deleteNoteMutation.mutate(note.id)}
                            className="btn-delete-note"
                          >
                            <X size={14} />
                          </button>
                        </div>
                        <p className="note-content">{note.content}</p>
                      </div>
                    ))
                  ) : (
                    <p className="no-notes">No notes yet. Add your first note above!</p>
                  )}
                </div>
              </div>
            )}

            <div className="lesson-body">
              {/* Show section content if a section is selected */}
              {selectedSection ? (
                <>
                  {/* Quiz Section */}
                  {selectedSection.type === 'quiz' && (
                    <div className="quiz-section-container">
                      {selectedSection.quiz ? (
                        <Quiz
                          quiz={selectedSection.quiz}
                          onSubmit={async (answers) => {
                            try {
                              const { data } = await api.post(`/quizzes/${selectedSection.quiz.id}/submit`, {
                                enrollment_id: enrollmentId,
                                answers: answers
                              });
                              
                              if (data.passed) {
                                await progressMutation.mutateAsync({
                                  lessonId: selectedLesson.id,
                                  sectionId: selectedSection.id,
                                  status: 'completed',
                                });
                              }
                              
                              queryClient.invalidateQueries(['enrollment', enrollmentId]);
                              return data;
                            } catch (error) {
                              // Re-throw the error so Quiz component can handle it
                              throw error;
                            }
                          }}
                          existingAttempt={existingAttempt}
                        />
                      ) : (
                        <div className="quiz-not-ready">
                          <AlertCircle size={48} />
                          <h3>Quiz Not Ready</h3>
                          <p>The quiz for this section hasn't been created yet.</p>
                          {(user?.role === 'instructor' || user?.role === 'admin') && (
                            <button 
                              className="btn-primary"
                              onClick={() => navigate(`/quiz/create?lesson_id=${selectedLesson.id}&section_id=${selectedSection.id}&section_title=${encodeURIComponent(selectedSection.title)}`)}
                            >
                              <Plus size={20} />
                              Create Quiz
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                
                  {selectedSection.type === 'video' && selectedSection.video_url && (
                    <>
                      <div className="video-container">
                        {selectedSection.video_url.includes('youtube.com') || 
                         selectedSection.video_url.includes('youtu.be') ||
                         selectedSection.video_url.includes('vimeo.com') ? (
                          <iframe
                            src={getEmbedUrl(selectedSection.video_url)}
                            className="lesson-video"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            title={selectedSection.title}
                          />
                        ) : (
                          <video
                            controls
                            src={selectedSection.video_url}
                            className="lesson-video"
                            onTimeUpdate={handleVideoTimeUpdate}
                            onLoadedMetadata={(e) => setVideoDuration(e.target.duration)}
                          >
                            Your browser does not support the video tag.
                          </video>
                        )}
                      </div>
                      
                      {/* Video Progress Indicator */}
                      {videoDuration > 0 && (
                        <div className="video-progress-container">
                          <div className="video-progress-bar">
                            <div 
                              className="video-progress-fill"
                              style={{ width: `${(videoProgress / videoDuration) * 100}%` }}
                            />
                          </div>
                          <div className="video-progress-info">
                            <span className="video-time">
                              {Math.floor(videoProgress / 60)}:{String(Math.floor(videoProgress % 60)).padStart(2, '0')} / 
                              {Math.floor(videoDuration / 60)}:{String(Math.floor(videoDuration % 60)).padStart(2, '0')}
                            </span>
                            <span className="video-percentage">
                              {Math.floor((videoProgress / videoDuration) * 100)}% watched
                              {videoWatched && <span className="video-completed"> ✓ Completed</span>}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  
                  {selectedSection.content && (
                    <div className="lesson-content">
                      <div dangerouslySetInnerHTML={{ __html: selectedSection.content }} />
                    </div>
                  )}
                </>
              ) : (
                /* Show lesson content if no section is selected */
                <>
                  {selectedLesson.type === 'video' && (selectedLesson.video_url || selectedLesson.video_file_url) ? (
                    <>
                      <div className="video-container">
                        {/* Use uploaded file first, fallback to URL */}
                        {selectedLesson.video_file_url ? (
                          <video
                            controls
                            src={selectedLesson.video_file_url}
                            className="lesson-video"
                            onTimeUpdate={handleVideoTimeUpdate}
                            onLoadedMetadata={(e) => setVideoDuration(e.target.duration)}
                          >
                            Your browser does not support the video tag.
                          </video>
                        ) : selectedLesson.video_url.includes('youtube.com') || 
                           selectedLesson.video_url.includes('youtu.be') ||
                           selectedLesson.video_url.includes('vimeo.com') ? (
                          <iframe
                            src={getEmbedUrl(selectedLesson.video_url)}
                            className="lesson-video"
                            frameBorder="0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            title={selectedLesson.title}
                          />
                        ) : (
                          <video
                            controls
                            src={selectedLesson.video_url}
                            className="lesson-video"
                            onTimeUpdate={handleVideoTimeUpdate}
                            onLoadedMetadata={(e) => setVideoDuration(e.target.duration)}
                          >
                            Your browser does not support the video tag.
                          </video>
                        )}
                      </div>
                      
                      {/* Video Progress Indicator */}
                      {videoDuration > 0 && (
                        <div className="video-progress-container">
                          <div className="video-progress-bar">
                            <div 
                              className="video-progress-fill"
                              style={{ width: `${(videoProgress / videoDuration) * 100}%` }}
                            />
                          </div>
                          <div className="video-progress-info">
                            <span className="video-time">
                              {Math.floor(videoProgress / 60)}:{String(Math.floor(videoProgress % 60)).padStart(2, '0')} / 
                              {Math.floor(videoDuration / 60)}:{String(Math.floor(videoDuration % 60)).padStart(2, '0')}
                            </span>
                            <span className="video-percentage">
                              {Math.floor((videoProgress / videoDuration) * 100)}% watched
                              {videoWatched && <span className="video-completed"> ✓ Completed</span>}
                            </span>
                          </div>
                        </div>
                      )}
                    </>
                  ) : selectedLesson.type === 'video' ? (
                    <div className="video-placeholder">
                      <p>No video URL provided for this lesson.</p>
                    </div>
                  ) : null}

                  {/* Quiz Content */}
                  {selectedLesson.type === 'quiz' && selectedLesson.quiz && (
                    <Quiz
                      quiz={selectedLesson.quiz}
                      onSubmit={async (answers) => {
                        const { data } = await api.post(`/quizzes/${selectedLesson.quiz.id}/submit`, {
                          enrollment_id: enrollmentId,
                          answers: answers
                        });
                        
                        if (data.passed) {
                          await progressMutation.mutateAsync({
                            lessonId: selectedLesson.id,
                            status: 'completed',
                          });
                        }
                        
                        queryClient.invalidateQueries(['enrollment', enrollmentId]);
                        return data;
                      }}
                      existingAttempt={existingAttempt}
                    />
                  )}

                  {selectedLesson.content && (
                    <div className="lesson-content">
                      <div dangerouslySetInnerHTML={{ __html: selectedLesson.content }} />
                    </div>
                  )}

                  {/* Course Materials - Downloadable */}
                  {selectedLesson.materials && selectedLesson.materials.length > 0 && (
                    <div className="lesson-materials">
                      <h3>📚 Course Materials</h3>
                      <div className="materials-grid">
                        {selectedLesson.materials.map((material, index) => (
                          <a
                            key={index}
                            href={material.url}
                            download
                            className="material-card"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            <div className="material-icon">
                              {material.type?.includes('pdf') && '📄'}
                              {material.type?.includes('word') && '📝'}
                              {material.type?.includes('powerpoint') && '📊'}
                              {material.type?.includes('excel') && '📈'}
                              {material.type?.includes('zip') && '🗜️'}
                              {!material.type?.includes('pdf') && !material.type?.includes('word') && 
                               !material.type?.includes('powerpoint') && !material.type?.includes('excel') && 
                               !material.type?.includes('zip') && '📁'}
                            </div>
                            <div className="material-info">
                              <div className="material-name">{material.name}</div>
                              <div className="material-size">{(material.size / 1024).toFixed(2)} KB</div>
                            </div>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedLesson.resources && (
                    <div className="lesson-resources">
                      <h3>Resources</h3>
                      <ul>
                        {Object.entries(selectedLesson.resources).map(([key, resource]) => (
                          <li key={key}>
                            <a href={resource} target="_blank" rel="noopener noreferrer">
                              {key}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="lesson-actions">
              {selectedSection ? (
                !isSectionCompleted(selectedSection.id, selectedLesson.id) && (
                  <button
                    onClick={handleMarkComplete}
                    disabled={sectionProgressMutation.isPending}
                    className="btn-complete"
                  >
                    Mark Section as Complete
                  </button>
                )
              ) : (
                !getLessonProgress(selectedLesson.id)?.status?.includes('completed') && (
                  <button
                    onClick={handleMarkComplete}
                    disabled={progressMutation.isPending}
                    className="btn-complete"
                  >
                    Mark Lesson as Complete
                  </button>
                )
              )}
            </div>
          </>
        ) : (
          <div className="empty-state">
            <BookOpen size={48} />
            <p>Select a lesson to start learning</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default CoursePlayer;
