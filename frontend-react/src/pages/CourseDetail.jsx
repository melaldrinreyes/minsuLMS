import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { Clock, BarChart, Award, BookOpen } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../lib/api';
import './CourseDetail.css';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

const getImageUrl = (url) => {
  if (!url) return '/placeholder.jpg';
  if (url.startsWith('http')) return url;
  if (url.startsWith('/storage')) return `${API_BASE_URL}${url}`;
  return url;
};

function CourseDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: course, isLoading } = useQuery({
    queryKey: ['course', slug],
    queryFn: async () => {
      const response = await api.get(`/courses/${slug}`);
      return response.data;
    },
  });

  // Check if user is already enrolled
  const { data: enrollments } = useQuery({
    queryKey: ['user-enrollments'],
    queryFn: async () => {
      const response = await api.get('/enrollments');
      return response.data;
    },
    enabled: !!user,
  });

  const enrollMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post('/enrollments', { course_id: course.id });
      return response.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries(['enrollments']);
      queryClient.invalidateQueries(['user-enrollments']);
      navigate(`/learn/${data.enrollment.id}`);
    },
    onError: (error) => {
      if (error.response?.status === 409) {
        // Already enrolled, find the enrollment and navigate to it
        const existingEnrollment = enrollments?.find(e => e.course_id === course.id);
        if (existingEnrollment) {
          navigate(`/learn/${existingEnrollment.id}`);
        }
      }
    },
  });

  if (isLoading) {
    return <div className="loading">Loading course...</div>;
  }

  if (!course) {
    return <div className="loading">Course not found.</div>;
  }

  // Check if already enrolled
  const existingEnrollment = enrollments?.find(e => e.course_id === course.id);

  return (
    <div className="course-detail">
      <div 
        className="course-hero"
        style={{
          backgroundImage: `linear-gradient(135deg, rgba(33, 150, 243, 0.3) 0%, rgba(25, 118, 210, 0.4) 100%), url('${getImageUrl(course.thumbnail_url)}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      >
        <div className="hero-container">
          <div className="hero-content">
            <div className="course-badge">{course.difficulty_level}</div>
          <h1>{course.title}</h1>
          <p className="course-intro">{course.description}</p>
          
          {course.instructor && (
            <div className="course-instructor-info">
              <span>Taught by {course.instructor.name}</span>
            </div>
          )}

          <div className="course-stats">
            <div className="stat">
              <Clock size={20} />
              <span>{course.estimated_hours} hours</span>
            </div>
            <div className="stat">
              <BookOpen size={20} />
              <span>{course.modules?.length || 0} modules</span>
            </div>
            {course.certification && (
              <div className="stat">
                <Award size={20} />
                <span>{course.certification.name}</span>
              </div>
            )}
            <div className="stat">
              <BarChart size={20} />
              <span>{course.difficulty_level}</span>
            </div>
          </div>

          {user ? (
            user.role === 'student' ? (
              existingEnrollment ? (
                <button
                  onClick={() => navigate(`/learn/${existingEnrollment.id}`)}
                  className="btn-enroll btn-continue"
                >
                  Continue Learning
                </button>
              ) : (
                <button
                  onClick={() => enrollMutation.mutate()}
                  disabled={enrollMutation.isPending}
                  className="btn-enroll"
                >
                  {enrollMutation.isPending ? 'Enrolling...' : 'Enroll Now'}
                </button>
              )
            ) : (
              <div className="role-message">
                {user.role === 'instructor' && (
                  <p>As an instructor, you have management access to courses you teach.</p>
                )}
                {user.role === 'admin' && (
                  <p>As an admin, you have full access to manage all courses and users.</p>
                )}
              </div>
            )
          ) : (
            <button onClick={() => navigate('/login')} className="btn-enroll">
              Login to Enroll
            </button>
          )}
        </div>
        </div>
      </div>

      <div className="course-content">
        <div className="course-highlights">
          <div className="highlight-card">
            <BookOpen size={32} />
            <h3>Expert-Led Content</h3>
            <p>Learn from industry professionals with real-world experience</p>
          </div>
          <div className="highlight-card">
            <Award size={32} />
            <h3>Get Certified</h3>
            <p>Earn a certificate upon completion to showcase your skills</p>
          </div>
          <div className="highlight-card">
            <Clock size={32} />
            <h3>Learn at Your Pace</h3>
            <p>Access course materials anytime, anywhere on any device</p>
          </div>
        </div>

        <section className="learning-objectives">
          <h2>What You'll Learn</h2>
          <p>{course.learning_objectives || 'Comprehensive training in this course topic.'}</p>
        </section>

        <section className="course-curriculum">
          <h2>Course Curriculum</h2>
          <div className="modules-list">
            {course.modules?.map((module, index) => (
              <div key={module.id} className="module-card">
                <div className="module-header">
                  <h3>
                    Module {index + 1}: {module.title}
                  </h3>
                  <span className="lesson-count">
                    {module.lessons?.length || 0} lessons
                  </span>
                </div>
                <p className="module-description">{module.description}</p>
                
                <div className="lessons-list">
                  {module.lessons && module.lessons.length > 0 ? (
                    module.lessons.map((lesson) => (
                      <div key={lesson.id} className="lesson-item">
                        <BookOpen size={16} />
                        <span>{lesson.title}</span>
                        {lesson.type === 'video' && lesson.video_duration && (
                          <span className="lesson-duration">
                            {Math.floor(lesson.video_duration / 60)} min
                          </span>
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="empty-lessons">
                      <p>No lessons available yet</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default CourseDetail;
