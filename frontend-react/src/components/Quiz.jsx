import { useState, useEffect } from 'react';
import { CheckCircle, XCircle, Clock, AlertCircle } from 'lucide-react';
import './Quiz.css';

function Quiz({ quiz, onSubmit, existingAttempt }) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (existingAttempt) {
      setSubmitted(true);
      setResult(existingAttempt);
    }
  }, [existingAttempt]);

  useEffect(() => {
    if (quiz.time_limit && !submitted) {
      setTimeLeft(quiz.time_limit * 60); // Convert minutes to seconds
      
      const timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timer);
            handleSubmit(); // Auto-submit when time runs out
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [quiz.time_limit, submitted]);

  const handleAnswerChange = (questionId, answerId) => {
    const question = quiz.questions.find(q => q.id === questionId);
    
    if (question.type === 'multi_select') {
      // For multi-select, toggle the answer in an array
      const currentAnswers = answers[questionId] || [];
      const newAnswers = currentAnswers.includes(answerId)
        ? currentAnswers.filter(id => id !== answerId)
        : [...currentAnswers, answerId];
      setAnswers({ ...answers, [questionId]: newAnswers });
    } else {
      // For single answer questions
      setAnswers({ ...answers, [questionId]: answerId });
    }
  };

  const handleMatchingChange = (questionId, termIndex, definitionIndex) => {
    const currentMatches = answers[questionId] || {};
    setAnswers({
      ...answers,
      [questionId]: {
        ...currentMatches,
        [termIndex]: definitionIndex
      }
    });
  };

  const handleSubmit = async () => {
    if (loading) return;
    
    const unanswered = quiz.questions.filter(q => !answers[q.id]);
    if (unanswered.length > 0 && !submitted) {
      if (!confirm(`You have ${unanswered.length} unanswered question(s). Submit anyway?`)) {
        return;
      }
    }

    setLoading(true);
    try {
      const response = await onSubmit(answers);
      setResult(response);
      setSubmitted(true);
    } catch (error) {
      console.error('Error submitting quiz:', error);
      alert('Error submitting quiz: ' + (error.response?.data?.message || error.message));
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (submitted && result) {
    return (
      <div className="quiz-results">
        <div className={`results-header ${result.passed ? 'passed' : 'failed'}`}>
          {result.passed ? (
            <CheckCircle size={48} />
          ) : (
            <XCircle size={48} />
          )}
          <h2>{result.passed ? 'Congratulations!' : 'Keep Trying!'}</h2>
          <p className="score">
            Score: {result.score}% ({result.earned_points}/{result.total_points} points)
          </p>
          <p>
            {result.passed 
              ? `You passed with a score of ${result.score}%!`
              : `You need ${quiz.passing_score}% to pass. You scored ${result.score}%.`
            }
          </p>
          {quiz.max_attempts && (
            <p className="attempts">
              Attempt {result.attempt_number} of {quiz.max_attempts}
            </p>
          )}
        </div>

        {result.results && quiz.show_correct_answers && (
          <div className="question-results">
            <h3>Question Breakdown</h3>
            {quiz.questions.map((question, index) => {
              const questionResult = result.results[question.id];
              const isCorrect = questionResult?.is_correct;

              return (
                <div key={question.id} className={`question-result ${isCorrect ? 'correct' : 'incorrect'}`}>
                  <div className="question-header">
                    <span className="question-number">Question {index + 1}</span>
                    {isCorrect ? (
                      <CheckCircle size={20} className="icon-correct" />
                    ) : (
                      <XCircle size={20} className="icon-incorrect" />
                    )}
                  </div>
                  <p className="question-text">{question.question_text}</p>
                  
                  {question.type !== 'matching' && (
                    <div className="answers-review">
                      {question.answers.map(answer => {
                        const isUserAnswer = questionResult?.user_answer == answer.id;
                        const isCorrectAnswer = answer.is_correct;

                        return (
                          <div
                            key={answer.id}
                            className={`answer-review ${
                              isCorrectAnswer ? 'correct-answer' : ''
                            } ${isUserAnswer ? 'user-answer' : ''}`}
                          >
                            {isUserAnswer && '👉 '}
                            {answer.answer_text}
                            {isCorrectAnswer && ' ✓'}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <div className="points-earned">
                    Points: {questionResult?.points_earned || 0} / {question.points}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <div>
          <h2>{quiz.title}</h2>
          {quiz.description && <p className="quiz-description">{quiz.description}</p>}
        </div>
        {timeLeft !== null && (
          <div className={`time-remaining ${timeLeft < 60 ? 'warning' : ''}`}>
            <Clock size={20} />
            <span>{formatTime(timeLeft)}</span>
          </div>
        )}
      </div>

      <div className="quiz-info">
        <div className="info-item">
          <strong>Questions:</strong> {quiz.questions?.length || 0}
        </div>
        <div className="info-item">
          <strong>Passing Score:</strong> {quiz.passing_score}%
        </div>
        {quiz.max_attempts && (
          <div className="info-item">
            <strong>Max Attempts:</strong> {quiz.max_attempts}
          </div>
        )}
      </div>

      <div className="quiz-questions">
        {quiz.questions?.map((question, index) => (
          <div key={question.id} className="question-card">
            <div className="question-header">
              <h3>Question {index + 1}</h3>
              <span className="question-points">{question.points} point(s)</span>
            </div>
            
            <p className="question-text">{question.question_text}</p>

            {/* Multiple Choice / True False */}
            {(question.type === 'multiple_choice' || question.type === 'true_false') && (
              <div className="answers">
                {question.answers?.map(answer => (
                  <label key={answer.id} className="answer-option">
                    <input
                      type="radio"
                      name={`question-${question.id}`}
                      value={answer.id}
                      checked={answers[question.id] === answer.id}
                      onChange={() => handleAnswerChange(question.id, answer.id)}
                      disabled={submitted}
                    />
                    <span>{answer.answer_text}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Multiple Selection */}
            {question.type === 'multi_select' && (
              <div className="answers">
                <p className="answer-hint">Select all that apply:</p>
                {question.answers?.map(answer => (
                  <label key={answer.id} className="answer-option">
                    <input
                      type="checkbox"
                      checked={(answers[question.id] || []).includes(answer.id)}
                      onChange={() => handleAnswerChange(question.id, answer.id)}
                      disabled={submitted}
                    />
                    <span>{answer.answer_text}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Matching Type */}
            {question.type === 'matching' && question.matching_pairs && (
              <div className="matching-question">
                <p className="answer-hint">Match each term with its correct definition:</p>
                <div className="matching-grid">
                  {question.matching_pairs.map((pair, pairIndex) => (
                    <div key={pairIndex} className="matching-row">
                      <div className="matching-term">
                        <strong>{pairIndex + 1}.</strong> {pair.term}
                      </div>
                      <select
                        className="matching-select"
                        value={answers[question.id]?.[pairIndex] ?? ''}
                        onChange={(e) => handleMatchingChange(question.id, pairIndex, parseInt(e.target.value))}
                        disabled={submitted}
                      >
                        <option value="">Select definition...</option>
                        {question.matching_pairs.map((defPair, defIndex) => (
                          <option key={defIndex} value={defIndex}>
                            {defPair.definition}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="quiz-actions">
        <button
          onClick={handleSubmit}
          disabled={loading || submitted}
          className="btn-primary btn-submit-quiz"
        >
          {loading ? 'Submitting...' : 'Submit Quiz'}
        </button>
      </div>
    </div>
  );
}

export default Quiz;
