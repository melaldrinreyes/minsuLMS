import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { CheckCircle, Circle, Play, BookOpen, FileText, AlertCircle, Bookmark, BookmarkCheck, StickyNote, X, Save, Plus, Settings, Maximize, Volume2, SkipForward, SkipBack } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useScreenTimeTracker } from '../hooks/useScreenTimeTracker';
import api from '../lib/api';
import Quiz from '../components/Quiz';
import ScreenTimeIndicator from '../components/ScreenTimeIndicator';
import './CoursePlayer.css';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

function CoursePlayer() {
  const { enrollmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [selectedLesson, setSelectedLesson] = useState(null);
  const [existingAttempt, setExistingAttempt] = useState(null);
  const [expandedModules, setExpandedModules] = useState(new Set());
  const [videoProgress, setVideoProgress] = useState({});
  const [videoDuration, setVideoDuration] = useState({});
  const [videoWatched, setVideoWatched] = useState({});
  const [showNotes, setShowNotes] = useState(false);
  const [noteContent, setNoteContent] = useState('');
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [currentSectionIndex, setCurrentSectionIndex] = useState(0);
  const [sectionTimeSpent, setSectionTimeSpent] = useState({}); // Track time per section
  const [currentSectionStartTime, setCurrentSectionStartTime] = useState(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const videoRefs = useRef({});
  const sectionRefs = useRef([]);
  const queryClient = useQueryClient();

  // Screen time tracking - only for students
  const { isActive, formatTime } = useScreenTimeTracker(
    enrollmentId, 
    user?.role === 'student'
  );

  // Helper function to get full video URL
  const getVideoUrl = (url) => {
    if (!url) return null;
    
    // If it's a relative path (starts with /storage), prepend API base URL
    if (url.startsWith('/storage')) {
      return `${API_BASE_URL}${url}`;
    }
    
    // Otherwise return as is (external URLs)
    return url;
  };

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

  // Load all saved section times from localStorage on mount
  useEffect(() => {
    if (!enrollment?.course?.modules) return;

    const savedTimes = {};
    enrollment.course.modules.forEach(module => {
      module.lessons?.forEach(lesson => {
        lesson.sections?.forEach(section => {
          const savedTime = localStorage.getItem(`section_time_${section.id}`);
          if (savedTime) {
            savedTimes[section.id] = parseInt(savedTime, 10);
          }
        });
      });
    });

    if (Object.keys(savedTimes).length > 0) {
      setSectionTimeSpent(prev => ({ ...prev, ...savedTimes }));
    }
  }, [enrollment]);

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
    
    // Get the current section based on currentSectionIndex
    const currentSection = selectedLesson?.sections?.[currentSectionIndex];
    
    createNoteMutation.mutate({
      lesson_id: selectedLesson.id,
      section_id: currentSection?.id || null,
      enrollment_id: enrollmentId,
      content: noteContent,
      video_timestamp: currentSection ? Math.floor(videoProgress[currentSection.id] || 0) : 0
    });
  };



  const handleLessonClick = async (lesson) => {
    setSelectedLesson(lesson);
    setExistingAttempt(null);
    setVideoProgress({});
    setVideoDuration({});
    setVideoWatched({});
    setCurrentSectionIndex(0);
    setVideoDuration(0);
    setVideoWatched(false);
    
    if (!getLessonProgress(lesson.id)) {
      progressMutation.mutate({
        lessonId: lesson.id,
        status: 'in_progress',
      });
    }
  };

  // Intersection Observer for auto-advancing sections
  useEffect(() => {
    if (!selectedLesson || !selectedLesson.sections || selectedLesson.sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.5) {
            const sectionIndex = parseInt(entry.target.dataset.sectionIndex);
            const section = selectedLesson.sections[sectionIndex];
            
            setCurrentSectionIndex(sectionIndex);
            
            // Auto-mark text sections as complete when scrolled into view
            if (section && section.type === 'text' && !isSectionCompleted(section.id, selectedLesson.id)) {
              setTimeout(() => {
                sectionProgressMutation.mutate({
                  sectionId: section.id,
                  lessonId: selectedLesson.id,
                });
              }, 2000); // 2 second delay to ensure they're actually viewing
            }
          }
        });
      },
      {
        threshold: 0.5, // Trigger when 50% of section is visible
        rootMargin: '-100px 0px -100px 0px' // Add some margin to trigger earlier
      }
    );

    // Observe all section elements
    sectionRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [selectedLesson, sectionProgressMutation]);

  // Track time spent per section (Udemy-style: pause when inactive, don't reset)
  useEffect(() => {
    if (!selectedLesson) return;
    
    const currentSection = selectedLesson.sections?.[currentSectionIndex];
    if (!currentSection) return;

    // Load saved time from localStorage on mount
    const savedTime = localStorage.getItem(`section_time_${currentSection.id}`);
    if (savedTime && !sectionTimeSpent[currentSection.id]) {
      setSectionTimeSpent(prev => ({
        ...prev,
        [currentSection.id]: parseInt(savedTime, 10)
      }));
    }

    // Only run interval when page is active
    if (!isActive) return;

    const interval = setInterval(() => {
      setSectionTimeSpent(prev => {
        const newTime = (prev[currentSection.id] || 0) + 1;
        // Save to localStorage every second
        localStorage.setItem(`section_time_${currentSection.id}`, newTime.toString());
        return {
          ...prev,
          [currentSection.id]: newTime
        };
      });
    }, 1000); // Update every second

    return () => {
      clearInterval(interval);
      // Don't reset time when cleaning up - keeps accumulated time
    };
  }, [currentSectionIndex, selectedLesson, isActive]);

  const handleVideoTimeUpdate = (sectionId) => (e) => {
    const video = e.target;
    setVideoProgress(prev => ({ ...prev, [sectionId]: video.currentTime }));
    setVideoDuration(prev => ({ ...prev, [sectionId]: video.duration }));
    
    // Mark as watched if 90% or more of video is watched
    const watchPercentage = (video.currentTime / video.duration) * 100;
    if (watchPercentage >= 90 && !videoWatched[sectionId]) {
      setVideoWatched(prev => ({ ...prev, [sectionId]: true }));
      
      // Auto-mark as complete when video reaches 90%
      sectionProgressMutation.mutate({
        sectionId: sectionId,
        lessonId: selectedLesson.id,
      });
    }
  };

  const changePlaybackSpeed = (speed) => {
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
    
    // Apply speed to all video elements
    Object.values(videoRefs.current).forEach(video => {
      if (video) video.playbackRate = speed;
    });
  };

  const toggleFullscreen = (sectionId) => {
    const videoElement = videoRefs.current[sectionId];
    if (!videoElement) return;

    if (!document.fullscreenElement) {
      videoElement.requestFullscreen().catch(err => {
        console.error('Error attempting to enable fullscreen:', err);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const skipVideo = (sectionId, seconds) => {
    const videoElement = videoRefs.current[sectionId];
    if (!videoElement) return;
    
    videoElement.currentTime = Math.max(0, Math.min(videoElement.currentTime + seconds, videoElement.duration));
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
    const currentSection = selectedLesson?.sections?.[currentSectionIndex];
    
    if (currentSection) {
      // Mark current visible section as complete
      sectionProgressMutation.mutate({
        sectionId: currentSection.id,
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

        {/* Screen Time Indicator */}
        {user?.role === 'student' && (() => {
          // Calculate total estimated time from all sections
          let totalEstimatedMinutes = 0;
          enrollment?.course?.modules?.forEach(module => {
            module?.lessons?.forEach(lesson => {
              lesson?.sections?.forEach(section => {
                totalEstimatedMinutes += section.estimated_minutes || 0;
              });
            });
          });
          
          return (
            <ScreenTimeIndicator
              totalScreenTime={enrollment?.total_screen_time || 0}
              estimatedDuration={totalEstimatedMinutes / 60} // Convert to hours
              isActive={isActive}
              formatTime={formatTime}
            />
          );
        })()}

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
                  const isActive = selectedLesson?.id === lesson.id;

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
                          ) : (
                            <FileText size={20} />
                          )}
                        </div>
                        <span className="lesson-title">{lesson.title}</span>
                      </div>
                      
                      {/* Display sections (subtopics) under each lesson - ALWAYS VISIBLE */}
                      {lesson.sections && lesson.sections.length > 0 && (
                        <div className="sections">
                          {lesson.sections.map((section, sectionIndex) => {
                            const isCompleted = isSectionCompleted(section.id, lesson.id);
                            const isActive = selectedLesson?.id === lesson.id && currentSectionIndex === sectionIndex;
                            const timeSpent = sectionTimeSpent[section.id] || 0;
                            const estimatedMinutes = section.estimated_minutes || 0;
                            const timeSpentMinutes = Math.floor(timeSpent / 60);
                            const remainingMinutes = Math.max(0, estimatedMinutes - timeSpentMinutes);
                            const progressPercent = estimatedMinutes > 0 ? Math.min(100, (timeSpentMinutes / estimatedMinutes) * 100) : 0;
                            
                            return (
                              <div 
                                key={section.id} 
                                className={`section ${isActive ? 'active' : ''} ${isCompleted ? 'completed' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Scroll to section instead of clicking
                                  if (sectionRefs.current[sectionIndex]) {
                                    sectionRefs.current[sectionIndex].scrollIntoView({ 
                                      behavior: 'smooth', 
                                      block: 'start' 
                                    });
                                  }
                                }}
                              >
                                <div className="section-icon">
                                  {isCompleted ? (
                                    <CheckCircle size={14} />
                                  ) : (
                                    <Circle size={14} />
                                  )}
                                </div>
                                <div className="section-info">
                                  <span className="section-title">{section.title}</span>
                                  {estimatedMinutes > 0 && (
                                    <div className="section-time-track">
                                      <div className="time-progress-bar">
                                        <div 
                                          className="time-progress-fill" 
                                          style={{ width: `${progressPercent}%` }}
                                        />
                                      </div>
                                      <span className="time-info">
                                        {isCompleted ? (
                                          <span className="time-completed">✓ Completed</span>
                                        ) : remainingMinutes > 0 ? (
                                          <span className="time-remaining">{remainingMinutes}min left</span>
                                        ) : (
                                          <span className="time-exceeded">Time met</span>
                                        )}
                                        {isActive && (
                                          <span className="time-current"> • {timeSpentMinutes}/{estimatedMinutes}min</span>
                                        )}
                                      </span>
                                    </div>
                                  )}
                                </div>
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
                {selectedLesson.title}
              </span>
            </div>

            <div className="lesson-header">
              <div className="lesson-header-left">
                <h1>{selectedLesson.title}</h1>
                <span className="lesson-type">{selectedLesson.type}</span>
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
              {/* Continuous scroll through all sections */}
              {selectedLesson && selectedLesson.sections && selectedLesson.sections.length > 0 ? (
                <div className="continuous-sections-container">
                  {selectedLesson.sections.map((section, index) => (
                    <div
                      key={section.id}
                      ref={(el) => (sectionRefs.current[index] = el)}
                      data-section-index={index}
                      className={`section-block ${currentSectionIndex === index ? 'active' : ''}`}
                    >
                      <div className="section-header">
                        <h2 className="section-title">
                          {isSectionCompleted(section.id, selectedLesson.id) ? (
                            <CheckCircle className="section-icon completed" size={24} />
                          ) : (
                            <Circle className="section-icon" size={24} />
                          )}
                          {section.title}
                        </h2>
                        <span className="section-type-badge">{section.type}</span>
                      </div>
                    
                      {/* Video Section */}
                      {section.type === 'video' && (
                        <>
                          {!section.video_url ? (
                            <div className="no-video-message" style={{
                              padding: '40px',
                              textAlign: 'center',
                              background: '#f5f5f5',
                              borderRadius: '8px',
                              margin: '20px 0'
                            }}>
                              <p style={{ fontSize: '18px', color: '#666' }}>📹 No video available yet</p>
                              <p style={{ fontSize: '14px', color: '#999' }}>The instructor hasn't uploaded a video for this section.</p>
                            </div>
                          ) : (
                            <>
                              <div className="video-container">
                                {section.video_url.includes('youtube.com') || 
                                 section.video_url.includes('youtu.be') ||
                                 section.video_url.includes('vimeo.com') ? (
                                  <iframe
                                    src={getEmbedUrl(section.video_url)}
                                    className="lesson-video"
                                    frameBorder="0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    title={section.title}
                                  />
                                ) : (
                                  <video
                                    ref={el => videoRefs.current[section.id] = el}
                                    controls
                                    src={getVideoUrl(section.video_url)}
                                    className="lesson-video"
                                    onTimeUpdate={handleVideoTimeUpdate(section.id)}
                                    onLoadedMetadata={(e) => {
                                      setVideoDuration(prev => ({ ...prev, [section.id]: e.target.duration }));
                                      e.target.playbackRate = playbackSpeed;
                                    }}
                                  >
                                    Your browser does not support the video tag.
                                  </video>
                                )}
                              </div>

                              {/* Video Controls */}
                              {!(section.video_url.includes('youtube.com') || 
                                  section.video_url.includes('youtu.be') ||
                                  section.video_url.includes('vimeo.com')) && (
                                <div className="video-controls">
                                  <div className="control-group">
                                    <button 
                                      className="control-btn"
                                      onClick={() => skipVideo(section.id, -10)}
                                      title="Backward 10s"
                                    >
                                      <SkipBack size={18} />
                                      <span>10s</span>
                                    </button>

                                    <button 
                                      className="control-btn"
                                      onClick={() => skipVideo(section.id, 10)}
                                      title="Forward 10s"
                                    >
                                      <SkipForward size={18} />
                                      <span>10s</span>
                                    </button>
                                    
                                    <button 
                                      className="control-btn"
                                      onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                                      title="Playback Speed"
                                    >
                                      <Settings size={18} />
                                      <span>{playbackSpeed}x</span>
                                    </button>
                                    
                                    {showSpeedMenu && (
                                      <div className="speed-menu">
                                        {[0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map(speed => (
                                          <button
                                            key={speed}
                                            onClick={() => changePlaybackSpeed(speed)}
                                            className={`speed-option ${playbackSpeed === speed ? 'active' : ''}`}
                                          >
                                            {speed}x {speed === 1 && '(Normal)'}
                                          </button>
                                        ))}
                                      </div>
                                    )}

                                    <button 
                                      className="control-btn"
                                      onClick={() => toggleFullscreen(section.id)}
                                      title="Fullscreen"
                                    >
                                      <Maximize size={18} />
                                    </button>
                                  </div>
                                </div>
                              )}
                          
                          {/* Video Progress Indicator */}
                          {videoDuration[section.id] > 0 && (
                            <div className="video-progress-container">
                              <div className="video-progress-bar">
                                <div 
                                  className="video-progress-fill"
                                  style={{ width: `${(videoProgress[section.id] / videoDuration[section.id]) * 100}%` }}
                                />
                              </div>
                              <div className="video-progress-info">
                                <span className="video-time">
                                  {Math.floor(videoProgress[section.id] / 60)}:{String(Math.floor(videoProgress[section.id] % 60)).padStart(2, '0')} / 
                                  {Math.floor(videoDuration[section.id] / 60)}:{String(Math.floor(videoDuration[section.id] % 60)).padStart(2, '0')}
                                </span>
                                <span className="video-percentage">
                                  {Math.floor((videoProgress[section.id] / videoDuration[section.id]) * 100)}% watched
                                  {videoWatched[section.id] && <span className="video-completed"> ✓ Completed</span>}
                                </span>
                              </div>
                            </div>
                          )}
                            </>
                          )}
                        </>
                      )}
                      
                      {/* Quiz Section */}
                      {section.type === 'quiz' && section.quiz && (
                        <div className="quiz-section">
                          <Quiz
                            quiz={section.quiz}
                            onSubmit={async (answers) => {
                              try {
                                const { data } = await api.post(`/quizzes/${section.quiz.id}/submit`, {
                                  enrollment_id: enrollmentId,
                                  answers: answers
                                });
                                
                                if (data.passed) {
                                  await progressMutation.mutateAsync({
                                    lessonId: selectedLesson.id,
                                    sectionId: section.id,
                                    status: 'completed',
                                  });
                                }
                                
                                queryClient.invalidateQueries(['enrollment', enrollmentId]);
                                return data;
                              } catch (error) {
                                throw error;
                              }
                            }}
                            existingAttempt={existingAttempt}
                          />
                        </div>
                      )}
                      
                      {/* Show message if quiz section but no quiz data */}
                      {section.type === 'quiz' && !section.quiz && (
                        <div style={{padding: '2rem', textAlign: 'center', background: '#fff3cd', borderRadius: '8px'}}>
                          <AlertCircle size={48} color="#856404" />
                          <h3 style={{marginTop: '1rem', color: '#856404'}}>Quiz Not Yet Created</h3>
                          <p style={{color: '#856404'}}>The instructor hasn't created this quiz yet. Please check back later.</p>
                        </div>
                      )}
                      
                      {/* Text Content */}
                      {section.content && (
                        <div className="lesson-content">
                          <div dangerouslySetInnerHTML={{ __html: section.content }} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                /* Show lesson content if no sections exist */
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
                            onTimeUpdate={handleVideoTimeUpdate(selectedLesson.id)}
                            onLoadedMetadata={(e) => setVideoDuration(prev => ({ ...prev, [selectedLesson.id]: e.target.duration }))}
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
                            onTimeUpdate={handleVideoTimeUpdate(selectedLesson.id)}
                            onLoadedMetadata={(e) => setVideoDuration(prev => ({ ...prev, [selectedLesson.id]: e.target.duration }))}
                          >
                            Your browser does not support the video tag.
                          </video>
                        )}
                      </div>
                      
                      {/* Video Progress Indicator */}
                      {videoDuration[selectedLesson.id] > 0 && (
                        <div className="video-progress-container">
                          <div className="video-progress-bar">
                            <div 
                              className="video-progress-fill"
                              style={{ width: `${(videoProgress[selectedLesson.id] / videoDuration[selectedLesson.id]) * 100}%` }}
                            />
                          </div>
                          <div className="video-progress-info">
                            <span className="video-time">
                              {Math.floor(videoProgress[selectedLesson.id] / 60)}:{String(Math.floor(videoProgress[selectedLesson.id] % 60)).padStart(2, '0')} / 
                              {Math.floor(videoDuration[selectedLesson.id] / 60)}:{String(Math.floor(videoDuration[selectedLesson.id] % 60)).padStart(2, '0')}
                            </span>
                            <span className="video-percentage">
                              {Math.floor((videoProgress[selectedLesson.id] / videoDuration[selectedLesson.id]) * 100)}% watched
                              {videoWatched[selectedLesson.id] && <span className="video-completed"> ✓ Completed</span>}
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
              {selectedLesson?.sections?.[currentSectionIndex] ? (
                !isSectionCompleted(selectedLesson.sections[currentSectionIndex].id, selectedLesson.id) && (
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
