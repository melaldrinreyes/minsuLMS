import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, BarChart } from 'lucide-react';
import api from '../lib/api';
import './Courses.css';

const API_BASE_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:8000';

// Helper to get full image URL
const getImageUrl = (url) => {
  if (!url) return '/placeholder.jpg';
  if (url.startsWith('http')) return url;
  if (url.startsWith('/storage')) return `${API_BASE_URL}${url}`;
  return url;
};

function Courses() {
  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');

  const { data: coursesData, isLoading } = useQuery({
    queryKey: ['courses', search, difficultyFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (difficultyFilter) params.append('difficulty_level', difficultyFilter);
      
      const response = await api.get(`/courses?${params}`);
      return response.data;
    },
  });

  return (
    <div className="courses-page">
      <div className="courses-header">
        <h1>Explore Cisco Courses</h1>
        <p>Master networking and security skills with our comprehensive learning paths</p>
      </div>

      <div className="courses-filters">
        <input
          type="text"
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
        />

        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className="filter-select"
        >
          <option value="">All Levels</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Advanced">Advanced</option>
        </select>
      </div>

      {isLoading ? (
        <div className="loading">Loading courses...</div>
      ) : (
        <div className="courses-grid">
          {coursesData?.data?.map((course) => {
            // Calculate total estimated time from sections
            let totalEstimatedMinutes = 0;
            course?.modules?.forEach(module => {
              module?.lessons?.forEach(lesson => {
                lesson?.sections?.forEach(section => {
                  totalEstimatedMinutes += section.estimated_minutes || 0;
                });
              });
            });
            const estimatedHours = (totalEstimatedMinutes / 60).toFixed(1);
            
            return (
              <Link key={course.id} to={`/courses/${course.slug}`} className="course-card">
                <img
                  src={getImageUrl(course.thumbnail_url)}
                  alt={course.title}
                  className="course-image"
                />
                <div className="course-content">
                  <div className="course-badge">{course.difficulty_level}</div>
                  <h3>{course.title}</h3>
                  <p className="course-description">{course.description}</p>
                  
                  <div className="course-meta">
                    <span className="meta-item">
                      <Clock size={16} />
                      {estimatedHours > 0 ? `${estimatedHours}h` : 'N/A'}
                    </span>
                    <span className="meta-item">
                      <BarChart size={16} />
                      {course.modules?.length || 0} modules
                    </span>
                  </div>

                  {course.price > 0 ? (
                    <div className="course-price">${course.price}</div>
                  ) : (
                    <div className="course-price free">Free</div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {coursesData?.data?.length === 0 && (
        <div className="empty-state">
          <p>No courses found matching your criteria.</p>
        </div>
      )}
    </div>
  );
}

export default Courses;
