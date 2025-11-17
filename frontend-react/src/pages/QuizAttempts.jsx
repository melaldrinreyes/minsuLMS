import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle, XCircle, Clock, Users, TrendingUp } from 'lucide-react';
import api from '../lib/api';
import './QuizAttempts.css';

function QuizAttempts() {
  const { quizId } = useParams();

  const { data, isLoading } = useQuery({
    queryKey: ['quiz-attempts', quizId],
    queryFn: async () => {
      const { data } = await api.get(`/quizzes/${quizId}/attempts`);
      return data;
    }
  });

  if (isLoading) return <div className="loading">Loading quiz attempts...</div>;

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="quiz-attempts-container">
      <div className="quiz-attempts-header">
        <h1>{data?.quiz?.title}</h1>
        <p className="quiz-description">{data?.quiz?.description}</p>
      </div>

      <div className="quiz-stats-grid">
        <div className="stat-card">
          <Users className="stat-icon" />
          <div className="stat-content">
            <div className="stat-value">{data?.total_attempts || 0}</div>
            <div className="stat-label">Total Submissions</div>
          </div>
        </div>

        <div className="stat-card">
          <TrendingUp className="stat-icon" />
          <div className="stat-content">
            <div className="stat-value">{data?.average_score?.toFixed(1) || 0}%</div>
            <div className="stat-label">Average Score</div>
          </div>
        </div>

        <div className="stat-card">
          <CheckCircle className="stat-icon success" />
          <div className="stat-content">
            <div className="stat-value">{data?.pass_rate?.toFixed(1) || 0}%</div>
            <div className="stat-label">Pass Rate</div>
          </div>
        </div>
      </div>

      <div className="attempts-table-container">
        <h2>Student Submissions</h2>
        {data?.attempts && data.attempts.length > 0 ? (
          <table className="attempts-table">
            <thead>
              <tr>
                <th>Student Name</th>
                <th>Email</th>
                <th>Score</th>
                <th>Points</th>
                <th>Status</th>
                <th>Submitted At</th>
              </tr>
            </thead>
            <tbody>
              {data.attempts.map((attempt) => (
                <tr key={attempt.id}>
                  <td>{attempt.student_name}</td>
                  <td>{attempt.student_email}</td>
                  <td>
                    <span className={`score-badge ${attempt.passed ? 'passed' : 'failed'}`}>
                      {attempt.score != null ? Number(attempt.score).toFixed(1) : '0.0'}%
                    </span>
                  </td>
                  <td>{attempt.earned_points} / {attempt.total_points}</td>
                  <td>
                    {attempt.passed ? (
                      <span className="status-badge passed">
                        <CheckCircle size={16} /> Passed
                      </span>
                    ) : (
                      <span className="status-badge failed">
                        <XCircle size={16} /> Failed
                      </span>
                    )}
                  </td>
                  <td>
                    <span className="date-time">
                      <Clock size={14} /> {formatDate(attempt.completed_at)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className="no-attempts">
            <p>No submissions yet</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default QuizAttempts;
