import { useState, useEffect } from 'react';
import { Clock, Flag, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import './Quiz.css';

function Quiz({ quiz, onSubmit, existingAttempt }) {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flaggedQuestions, setFlaggedQuestions] = useState(new Set());
  const [timeRemaining, setTimeRemaining] = useState(quiz.time_limit ? quiz.time_limit * 60 : null);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [results, setResults] = useState(null);

  // Load existing attempt if available
  useEffect(() => {
    if (existingAttempt) {
      console.log('Loading existing attempt:', existingAttempt);
      setSubmitted(true);
      setResults(existingAttempt);
      // Reconstruct answers from results
      const reconstructedAnswers = {};
      const results = existingAttempt.results || [];
      results.forEach(result => {
        reconstructedAnswers[result.question_id] = result.submitted_answer_ids || [];
      });
      setAnswers(reconstructedAnswers);
    }
  }, [existingAttempt]);

  // Timer countdown
  useEffect(() => {
    if (!timeRemaining || timeRemaining <= 0 || submitted) return;

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        if (prev <= 1) {
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, submitted]);

  const formatTime = (seconds) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return hrs > 0
      ? `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      : `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerChange = (questionId, answerId, isMultiSelect) => {
    setAnswers(prev => {
      if (isMultiSelect) {
        const current = prev[questionId] || [];
        const newAnswers = current.includes(answerId)
          ? current.filter(id => id !== answerId)
          : [...current, answerId];
        return { ...prev, [questionId]: newAnswers };
      } else {
        return { ...prev, [questionId]: [answerId] };
      }
    });
  };

  const handleMatchingAnswer = (questionId, termIndex, definitionId) => {
    setAnswers(prev => {
      const currentMatches = prev[questionId] || [];
      // Remove any existing match for this term
      const filtered = currentMatches.filter(match => match.termIndex !== termIndex);
      // Add new match
      return {
        ...prev,
        [questionId]: [...filtered, { termIndex, definitionId }]
      };
    });
  };

  const toggleFlag = (questionId) => {
    setFlaggedQuestions(prev => {
      const newSet = new Set(prev);
      if (newSet.has(questionId)) {
        newSet.delete(questionId);
      } else {
        newSet.add(questionId);
      }
      return newSet;
    });
  };

  const getQuestionStatus = (questionId) => {
    if (flaggedQuestions.has(questionId)) return 'flagged';
    if (answers[questionId] && answers[questionId].length > 0) return 'answered';
    return 'unanswered';
  };

  const handleSubmit = async () => {
    const formattedAnswers = Object.entries(answers).map(([questionId, answerData]) => {
      const question = quiz.questions.find(q => q.id === parseInt(questionId));
      
      // Check if this is a matching question
      if (question && question.type === 'matching') {
        // For matching, answerData is an array of {termIndex, definitionId}
        // We need to convert this to answer_ids format
        const answer_ids = Array.isArray(answerData) && answerData.length > 0
          ? answerData.map(match => match.definitionId)
          : [];
        return {
          question_id: parseInt(questionId),
          answer_ids: answer_ids
        };
      } else {
        // Normal multiple choice/multi-select
        return {
          question_id: parseInt(questionId),
          answer_ids: answerData
        };
      }
    });

    try {
      const result = await onSubmit(formattedAnswers);
      console.log('📊 Quiz submission result:', result);
      console.log('📈 Score:', result.score);
      console.log('💯 Earned points:', result.earned_points);
      console.log('🎯 Total points:', result.total_points);
      console.log('✅ Passed:', result.passed);
      
      // Check if result contains an error (already submitted)
      if (result.error) {
        alert(result.error);
        setShowSubmitConfirm(false);
        return;
      }
      
      setSubmitted(true);
      setResults(result);
      setShowSubmitConfirm(false);
    } catch (error) {
      console.error('Quiz submission error:', error);
      console.error('Error response:', error.response?.data);
      
      // Check if already submitted
      if (error.response?.status === 403 && error.response?.data?.error) {
        alert(error.response.data.error);
      } else {
        alert(error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to submit quiz');
      }
      setShowSubmitConfirm(false);
    }
  };

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const answeredCount = Object.keys(answers).length;
  const totalQuestions = quiz.questions.length;
  const isMultiSelect = currentQuestion?.type === 'multi_select';

  if (submitted && results) {
    // Results View
    console.log('🎨 Rendering results view');
    console.log('📊 Results object:', results);
    console.log('📈 Score value:', results.score);
    console.log('💯 Earned points:', results.earned_points);
    console.log('🎯 Total points:', results.total_points);
    
    return (
      <div className="quiz-results">
        <div className="results-header">
          <div className="results-score-box">
            {results.passed ? (
              <CheckCircle size={64} className="icon-success" />
            ) : (
              <XCircle size={64} className="icon-error" />
            )}
            <h1>{results.passed ? 'Congratulations!' : 'Keep Trying!'}</h1>
            <div className="score-display">
              <span className="score-value">{results.score ?? 0}%</span>
              <span className="score-label">Your Score</span>
            </div>
            <div className="score-details">
              <div className="detail-item">
                <span className="label">Points Earned:</span>
                <span className="value">{results.earned_points ?? 0} / {results.total_points ?? 0}</span>
              </div>
              <div className="detail-item">
                <span className="label">Passing Score:</span>
                <span className="value">{results.passing_score || quiz.passing_score}%</span>
              </div>
              <div className="detail-item">
                <span className="label">Result:</span>
                <span className={`value ${results.passed ? 'passed' : 'failed'}`}>
                  {results.passed ? 'PASSED' : 'FAILED'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {quiz.show_correct_answers && (
          <div className="results-review">
            <h2>Question Review</h2>
            {quiz.questions.map((question, index) => {
              const result = results.results?.find(r => r.question_id === question.id);
              const isCorrect = result?.is_correct;
              
              return (
                <div key={question.id} className={`review-question ${isCorrect ? 'correct' : 'incorrect'}`}>
                  <div className="review-header">
                    <div className="question-badge">
                      <span className="q-number">Question {index + 1}</span>
                      {isCorrect ? (
                        <CheckCircle size={20} className="icon-success" />
                      ) : (
                        <XCircle size={20} className="icon-error" />
                      )}
                    </div>
                    <div className="points-badge">
                      {result?.points_earned || 0} / {result?.points_possible || question.points} pts
                    </div>
                  </div>
                  
                  <div className="question-content">
                    <p className="question-text">{question.question_text}</p>
                    {question.image_url && (
                      <img src={question.image_url} alt="Question" className="question-image" />
                    )}
                  </div>

                  <div className="answers-review">
                    {question.answers.map(answer => {
                      const isCorrectAnswer = result?.correct_answer_ids?.includes(answer.id);
                      const wasSelected = result?.submitted_answer_ids?.includes(answer.id);
                      
                      return (
                        <div 
                          key={answer.id} 
                          className={`review-answer ${isCorrectAnswer ? 'correct' : ''} ${wasSelected ? 'selected' : ''}`}
                        >
                          <div className="answer-content">
                            <span className="answer-text">{answer.answer_text}</span>
                            {isCorrectAnswer && <CheckCircle size={16} className="icon-correct" />}
                          </div>
                          {wasSelected && !isCorrectAnswer && (
                            <XCircle size={16} className="icon-wrong" />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {result?.explanation && (
                    <div className="explanation-box">
                      <AlertCircle size={16} />
                      <div>
                        <strong>Explanation:</strong>
                        <p>{result.explanation}</p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Quiz Taking View
  return (
    <div className="quiz-container">
      {/* Top Bar */}
      <div className="quiz-topbar">
        <div className="quiz-info">
          <h2>{quiz.title}</h2>
          <span className="quiz-type">{quiz.type.replace('_', ' ').toUpperCase()}</span>
        </div>
        {timeRemaining !== null && (
          <div className={`quiz-timer ${timeRemaining < 300 ? 'warning' : ''}`}>
            <Clock size={20} />
            <span className="timer-text">{formatTime(timeRemaining)}</span>
          </div>
        )}
      </div>

      <div className="quiz-body">
        {/* Sidebar Navigation */}
        <div className="quiz-sidebar">
          <div className="progress-summary">
            <div className="progress-header">
              <span>Progress</span>
              <span className="progress-count">{answeredCount} / {totalQuestions}</span>
            </div>
            <div className="progress-bar">
              <div 
                className="progress-fill" 
                style={{ width: `${(answeredCount / totalQuestions) * 100}%` }}
              />
            </div>
          </div>

          <div className="question-nav">
            <div className="nav-header">Questions</div>
            <div className="question-grid">
              {quiz.questions.map((q, index) => {
                const status = getQuestionStatus(q.id);
                return (
                  <button
                    key={q.id}
                    className={`question-btn ${status} ${index === currentQuestionIndex ? 'active' : ''}`}
                    onClick={() => setCurrentQuestionIndex(index)}
                  >
                    {index + 1}
                    {flaggedQuestions.has(q.id) && <Flag size={12} className="flag-icon" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="legend">
            <div className="legend-item">
              <span className="legend-dot answered"></span>
              <span>Answered</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot flagged"></span>
              <span>Flagged</span>
            </div>
            <div className="legend-item">
              <span className="legend-dot unanswered"></span>
              <span>Unanswered</span>
            </div>
          </div>

          <button 
            className="btn-submit-quiz-main"
            onClick={() => setShowSubmitConfirm(true)}
            disabled={answeredCount !== totalQuestions}
          >
            Submit Quiz
          </button>
        </div>

        {/* Main Content */}
        <div className="quiz-content">
          <div className="question-header">
            <div className="question-number">
              Question {currentQuestionIndex + 1} of {totalQuestions}
            </div>
            <button 
              className={`btn-flag ${flaggedQuestions.has(currentQuestion.id) ? 'flagged' : ''}`}
              onClick={() => toggleFlag(currentQuestion.id)}
            >
              <Flag size={16} />
              {flaggedQuestions.has(currentQuestion.id) ? 'Unflag' : 'Flag for Review'}
            </button>
          </div>

          <div className="question-content">
            <div className="question-text-header">
              <p className="question-text">{currentQuestion.question_text}</p>
              <span className="question-points">{currentQuestion.points} point{currentQuestion.points > 1 ? 's' : ''}</span>
            </div>
            
            {currentQuestion.image_url && (
              <img src={currentQuestion.image_url} alt="Question" className="question-image" />
            )}

            {isMultiSelect && (
              <div className="instruction-note">
                <AlertCircle size={16} />
                <span>Select all that apply</span>
              </div>
            )}

            {currentQuestion.type === 'matching' && currentQuestion.matching_pairs ? (
              <div className="matching-container">
                <div className="matching-instructions">
                  <AlertCircle size={16} />
                  <span>Match each term with its correct definition</span>
                </div>
                <div className="matching-grid">
                  {currentQuestion.matching_pairs.map((pair, idx) => (
                    <div key={idx} className="matching-row">
                      <div className="matching-term">
                        <span className="term-number">{idx + 1}</span>
                        <span className="term-text">{pair.term}</span>
                      </div>
                      <div className="matching-arrow">→</div>
                      <select
                        className="matching-select"
                        value={
                          (answers[currentQuestion.id] || []).find(m => m.termIndex === idx)?.definitionId || ''
                        }
                        onChange={(e) => handleMatchingAnswer(currentQuestion.id, idx, parseInt(e.target.value))}
                      >
                        <option value="">Select definition...</option>
                        {currentQuestion.matching_pairs.map((defPair, defIdx) => (
                          <option key={defIdx} value={defIdx}>
                            {defPair.definition}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="answers-list">
                {currentQuestion.answers.map((answer) => (
                  <label key={answer.id} className="answer-option">
                    <input
                      type={isMultiSelect ? 'checkbox' : 'radio'}
                      name={`question-${currentQuestion.id}`}
                      checked={(answers[currentQuestion.id] || []).includes(answer.id)}
                      onChange={() => handleAnswerChange(currentQuestion.id, answer.id, isMultiSelect)}
                    />
                    <span className="answer-text">{answer.answer_text}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="question-navigation">
            <button
              className="btn-nav"
              onClick={() => setCurrentQuestionIndex(prev => Math.max(0, prev - 1))}
              disabled={currentQuestionIndex === 0}
            >
              ← Previous
            </button>
            <button
              className="btn-nav"
              onClick={() => setCurrentQuestionIndex(prev => Math.min(quiz.questions.length - 1, prev + 1))}
              disabled={currentQuestionIndex === quiz.questions.length - 1}
            >
              Next →
            </button>
          </div>
        </div>
      </div>

      {/* Submit Confirmation Modal */}
      {showSubmitConfirm && (
        <div className="modal-overlay" onClick={() => setShowSubmitConfirm(false)}>
          <div className="modal-content" onClick={e => e.stopPropagation()}>
            <h3>Submit Quiz?</h3>
            <p>Are you sure you want to submit your quiz?</p>
            <div className="modal-stats">
              <div className="stat">
                <span className="stat-value">{answeredCount}</span>
                <span className="stat-label">Answered</span>
              </div>
              <div className="stat">
                <span className="stat-value">{totalQuestions - answeredCount}</span>
                <span className="stat-label">Unanswered</span>
              </div>
              <div className="stat">
                <span className="stat-value">{flaggedQuestions.size}</span>
                <span className="stat-label">Flagged</span>
              </div>
            </div>
            <p className="warning-text">You cannot change your answers after submission.</p>
            <div className="modal-actions">
              <button className="btn-cancel" onClick={() => setShowSubmitConfirm(false)}>
                Cancel
              </button>
              <button className="btn-confirm" onClick={handleSubmit}>
                Submit Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Quiz;
