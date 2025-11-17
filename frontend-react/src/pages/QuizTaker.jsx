import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Clock, AlertCircle, CheckCircle, XCircle } from 'lucide-react';
import api from '../lib/api';
import './QuizTaker.css';

function QuizTaker() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  
  const [answers, setAnswers] = useState({});
  const [timeRemaining, setTimeRemaining] = useState(null);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [results, setResults] = useState(null);

  // Load quiz
  const { data: quiz, isLoading } = useQuery({
    queryKey: ['quiz', quizId],
    queryFn: async () => {
      const { data } = await api.get(`/quizzes/${quizId}`);
      
      // Initialize time if there's a limit
      if (data.time_limit) {
        setTimeRemaining(data.time_limit * 60); // Convert to seconds
      }
      
      return data;
    }
  });

  // Timer countdown
  useEffect(() => {
    if (timeRemaining === null || timeRemaining <= 0 || isSubmitted) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleSubmit(); // Auto-submit when time runs out
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, isSubmitted]);

  const submitMutation = useMutation({
    mutationFn: async (submissionData) => {
      const { data } = await api.post(`/quizzes/${quizId}/submit`, submissionData);
      return data;
    },
    onSuccess: (data) => {
      setResults(data);
      setIsSubmitted(true);
    },
    onError: (error) => {
      alert('Failed to submit quiz: ' + (error.response?.data?.message || error.message));
    }
  });

  const handleAnswerChange = (questionId, answerId, isMultiSelect = false) => {
    setAnswers(prev => {
      if (isMultiSelect) {
        const current = prev[questionId] || [];
        const updated = current.includes(answerId)
          ? current.filter(id => id !== answerId)
          : [...current, answerId];
        return { ...prev, [questionId]: updated };
      }
      return { ...prev, [questionId]: [answerId] };
    });
  };

  const handleTextAnswer = (questionId, text) => {
    setAnswers(prev => ({ ...prev, [questionId]: text }));
  };

  const handleSubmit = () => {
    if (!quiz) return;

    // Confirm submission
    if (!isSubmitted && !window.confirm('Are you sure you want to submit your quiz?')) {
      return;
    }

    // Format answers for API
    const formattedAnswers = quiz.questions.map(q => ({
      question_id: q.id,
      answer_ids: Array.isArray(answers[q.id]) ? answers[q.id] : []
    }));

    submitMutation.mutate({ answers: formattedAnswers });
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getQuestionResult = (questionId) => {
    return results?.results?.find(r => r.question_id === questionId);
  };

  if (isLoading) {
    return (
      <div className="quiz-taker loading">
        <div className="loading-spinner">Loading quiz...</div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="quiz-taker error">
        <AlertCircle size={48} />
        <h2>Quiz not found</h2>
      </div>
    );
  }

  if (isSubmitted && results) {
    return (
      <div className="quiz-taker">
        <div className="quiz-results">
          <div className="results-header">
            {results.passed ? (
              <CheckCircle size={64} className="success-icon" />
            ) : (
              <XCircle size={64} className="error-icon" />
            )}
            <h1>{results.passed ? 'Quiz Passed!' : 'Quiz Not Passed'}</h1>
            <div className="score-display">
              <div className="score-large">{results.score}%</div>
              <div className="score-details">
                {results.earned_points} / {results.total_points} points
              </div>
            </div>
            {!results.passed && (
              <p className="passing-info">
                Passing score: {results.passing_score}%
              </p>
            )}
          </div>

          {quiz.show_correct_answers && (
            <div className="results-details">
              <h2>Review Your Answers</h2>
              {quiz.questions.map((question, index) => {
                const result = getQuestionResult(question.id);
                return (
                  <div key={question.id} className={`result-question ${result?.is_correct ? 'correct' : 'incorrect'}`}>
                    <div className="result-question-header">
                      <span className="question-number">Question {index + 1}</span>
                      <span className="points-badge">
                        {result?.points_earned} / {result?.points_possible} points
                      </span>
                    </div>
                    
                    <p className="question-text">{question.question_text}</p>
                    
                    {question.image_url && (
                      <img src={question.image_url} alt="Question" className="question-image" />
                    )}

                    <div className="answers-review">
                      {question.answers.map(answer => {
                        const isCorrect = result?.correct_answer_ids?.includes(answer.id);
                        const wasSelected = result?.submitted_answer_ids?.includes(answer.id);
                        
                        return (
                          <div 
                            key={answer.id} 
                            className={`answer-review ${isCorrect ? 'correct-answer' : ''} ${wasSelected ? 'selected' : ''}`}
                          >
                            {question.type === 'multiple_choice' || question.type === 'true_false' ? (
                              <span className="answer-marker">⬤</span>
                            ) : (
                              <span className="answer-marker">☐</span>
                            )}
                            <span>{answer.answer_text}</span>
                            {isCorrect && <CheckCircle size={16} className="correct-icon" />}
                          </div>
                        );
                      })}
                    </div>

                    {result?.explanation && (
                      <div className="explanation-box">
                        <strong>Explanation:</strong> {result.explanation}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          <div className="results-actions">
            <button className="btn-primary" onClick={() => navigate(-1)}>
              Back to Course
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="quiz-taker">
      {/* Quiz Header */}
      <div className="quiz-header">
        <div className="quiz-header-content">
          <h1 className="quiz-title">{quiz.title}</h1>
          {quiz.description && (
            <p className="quiz-description">{quiz.description}</p>
          )}
          <div className="quiz-meta">
            <span>{quiz.questions.length} questions</span>
            <span>•</span>
            <span>{quiz.questions.reduce((sum, q) => sum + q.points, 0)} points total</span>
            {quiz.time_limit && (
              <>
                <span>•</span>
                <span>{quiz.time_limit} minutes</span>
              </>
            )}
          </div>
        </div>

        {timeRemaining !== null && (
          <div className={`timer ${timeRemaining < 300 ? 'warning' : ''}`}>
            <Clock size={20} />
            <span>{formatTime(timeRemaining)}</span>
          </div>
        )}
      </div>

      {/* Questions */}
      <div className="quiz-questions">
        {quiz.questions.map((question, index) => (
          <div key={question.id} className="question-container">
            <div className="question-header-row">
              <h3 className="question-title">
                {index + 1}. {question.question_text}
              </h3>
              <span className="question-points">{question.points} {question.points === 1 ? 'point' : 'points'}</span>
            </div>

            {question.image_url && (
              <img src={question.image_url} alt="Question" className="question-image" />
            )}

            <div className="answers-list">
              {question.type === 'fill_in_blank' ? (
                <input
                  type="text"
                  className="text-answer-input"
                  placeholder="Your answer"
                  value={answers[question.id] || ''}
                  onChange={(e) => handleTextAnswer(question.id, e.target.value)}
                />
              ) : (
                question.answers.map(answer => (
                  <label key={answer.id} className="answer-option">
                    {question.type === 'multi_select' ? (
                      <input
                        type="checkbox"
                        checked={(answers[question.id] || []).includes(answer.id)}
                        onChange={() => handleAnswerChange(question.id, answer.id, true)}
                      />
                    ) : (
                      <input
                        type="radio"
                        name={`question-${question.id}`}
                        checked={(answers[question.id] || []).includes(answer.id)}
                        onChange={() => handleAnswerChange(question.id, answer.id, false)}
                      />
                    )}
                    <span className="answer-text">{answer.answer_text}</span>
                  </label>
                ))
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Submit Button */}
      <div className="quiz-footer">
        <button 
          className="btn-submit"
          onClick={handleSubmit}
          disabled={submitMutation.isPending}
        >
          {submitMutation.isPending ? 'Submitting...' : 'Submit Quiz'}
        </button>
      </div>
    </div>
  );
}

export default QuizTaker;
