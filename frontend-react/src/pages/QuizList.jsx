import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Eye, Users } from 'lucide-react';
import api from '../lib/api';
import './QuizList.css';

function QuizList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: quizzes, isLoading } = useQuery({
    queryKey: ['quizzes'],
    queryFn: async () => {
      const { data } = await api.get('/quizzes');
      return data;
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (quizId) => {
      await api.delete(`/quizzes/${quizId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['quizzes']);
      alert('Quiz deleted successfully!');
    }
  });

  const handleDelete = (quiz) => {
    if (window.confirm(`Are you sure you want to delete "${quiz.title}"?`)) {
      deleteMutation.mutate(quiz.id);
    }
  };

  if (isLoading) {
    return <div className="loading">Loading quizzes...</div>;
  }

  return (
    <div className="quiz-list-page">
      <div className="page-header">
        <h1>Quizzes</h1>
        <button className="btn-create" onClick={() => navigate('/quiz/create')}>
          <Plus size={20} />
          Create Quiz
        </button>
      </div>

      {quizzes && quizzes.length === 0 ? (
        <div className="empty-state">
          <h3>No quizzes yet</h3>
          <p>Create your first quiz to get started</p>
          <button className="btn-create" onClick={() => navigate('/quiz/create')}>
            <Plus size={20} />
            Create Quiz
          </button>
        </div>
      ) : (
        <div className="quizzes-grid">
          {quizzes?.map(quiz => (
            <div key={quiz.id} className="quiz-card">
              <div className="quiz-card-header">
                <h3>{quiz.title}</h3>
                <span className={`status-badge ${quiz.is_published ? 'published' : 'draft'}`}>
                  {quiz.is_published ? 'Published' : 'Draft'}
                </span>
              </div>

              {quiz.description && (
                <p className="quiz-description">{quiz.description}</p>
              )}

              <div className="quiz-stats">
                <div className="stat">
                  <span className="stat-label">Questions:</span>
                  <span className="stat-value">{quiz.questions?.length || 0}</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Passing Score:</span>
                  <span className="stat-value">{quiz.passing_score}%</span>
                </div>
                <div className="stat">
                  <span className="stat-label">Time Limit:</span>
                  <span className="stat-value">
                    {quiz.time_limit ? `${quiz.time_limit} min` : 'No limit'}
                  </span>
                </div>
              </div>

              <div className="quiz-card-actions">
                <button 
                  className="btn-action"
                  onClick={() => navigate(`/quiz/${quiz.id}/attempts`)}
                  title="View Attempts"
                >
                  <Users size={18} />
                </button>
                <button 
                  className="btn-action"
                  onClick={() => navigate(`/quiz/${quiz.id}/edit`)}
                  title="Edit"
                >
                  <Edit size={18} />
                </button>
                <button 
                  className="btn-action"
                  onClick={() => navigate(`/quiz/${quiz.id}/take`)}
                  title="Preview"
                >
                  <Eye size={18} />
                </button>
                <button 
                  className="btn-action danger"
                  onClick={() => handleDelete(quiz)}
                  title="Delete"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default QuizList;
