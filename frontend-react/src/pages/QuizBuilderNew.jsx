import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, Trash2, Copy, MoreVertical, Image as ImageIcon, Check, X
} from 'lucide-react';
import api from '../lib/api';
import './QuizBuilderNew.css';

function QuizBuilderNew() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditMode = !!quizId;

  const [quiz, setQuiz] = useState({
    course_id: '',
    title: 'Untitled Quiz',
    description: '',
    type: 'practice',
    time_limit: null,
    passing_score: 70,
    max_attempts: 3,
    show_correct_answers: true,
    randomize_questions: false,
    is_published: false,
    questions: []
  });

  const [focusedQuestion, setFocusedQuestion] = useState(null);

  // Load courses
  const { data: courses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const { data } = await api.get('/courses');
      return data.data || data;
    }
  });

  // Load quiz if editing
  useQuery({
    queryKey: ['quiz', quizId],
    queryFn: async () => {
      const { data } = await api.get(`/quizzes/${quizId}`);
      setQuiz(data);
      return data;
    },
    enabled: isEditMode
  });

  const saveMutation = useMutation({
    mutationFn: async (quizData) => {
      if (isEditMode) {
        return api.put(`/quizzes/${quizId}`, quizData);
      }
      return api.post('/quizzes', quizData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['quizzes']);
      alert('Quiz saved successfully!');
      navigate('/instructor/quizzes');
    },
    onError: (error) => {
      alert(error.response?.data?.message || 'Failed to save quiz');
    }
  });

  const addQuestion = (type = 'multiple_choice') => {
    const newQuestion = {
      id: `temp-${Date.now()}`,
      question_text: '',
      type: type,
      explanation: '',
      points: 1,
      order: quiz.questions.length,
      answers: type === 'true_false' 
        ? [
            { id: `temp-ans-1`, answer_text: 'True', is_correct: false, order: 0 },
            { id: `temp-ans-2`, answer_text: 'False', is_correct: false, order: 1 }
          ]
        : type === 'fill_in_blank'
        ? [{ id: `temp-ans-1`, answer_text: '', is_correct: true, order: 0 }]
        : [
            { id: `temp-ans-1`, answer_text: '', is_correct: false, order: 0 },
            { id: `temp-ans-2`, answer_text: '', is_correct: false, order: 1 }
          ]
    };
    
    setQuiz({...quiz, questions: [...quiz.questions, newQuestion]});
    setFocusedQuestion(quiz.questions.length);
  };

  const deleteQuestion = (index) => {
    if (confirm('Delete this question?')) {
      const updated = quiz.questions.filter((_, i) => i !== index);
      setQuiz({...quiz, questions: updated});
    }
  };

  const duplicateQuestion = (index) => {
    const question = {...quiz.questions[index]};
    question.id = `temp-${Date.now()}`;
    question.answers = question.answers.map(ans => ({...ans, id: `temp-ans-${Date.now()}-${Math.random()}`}));
    const updated = [...quiz.questions];
    updated.splice(index + 1, 0, question);
    setQuiz({...quiz, questions: updated});
  };

  const updateQuestion = (index, field, value) => {
    const updated = [...quiz.questions];
    updated[index] = {...updated[index], [field]: value};
    
    // When changing type, reset answers
    if (field === 'type') {
      if (value === 'true_false') {
        updated[index].answers = [
          { id: `temp-ans-1-${Date.now()}`, answer_text: 'True', is_correct: false, order: 0 },
          { id: `temp-ans-2-${Date.now()}`, answer_text: 'False', is_correct: false, order: 1 }
        ];
      } else if (value === 'fill_in_blank') {
        updated[index].answers = [
          { id: `temp-ans-1-${Date.now()}`, answer_text: '', is_correct: true, order: 0 }
        ];
      } else if (updated[index].answers.length < 2) {
        updated[index].answers = [
          { id: `temp-ans-1-${Date.now()}`, answer_text: '', is_correct: false, order: 0 },
          { id: `temp-ans-2-${Date.now()}`, answer_text: '', is_correct: false, order: 1 }
        ];
      }
    }
    
    setQuiz({...quiz, questions: updated});
  };

  const addAnswer = (questionIndex) => {
    const updated = [...quiz.questions];
    const newAnswer = {
      id: `temp-ans-${Date.now()}`,
      answer_text: '',
      is_correct: false,
      order: updated[questionIndex].answers.length
    };
    updated[questionIndex].answers.push(newAnswer);
    setQuiz({...quiz, questions: updated});
  };

  const updateAnswer = (questionIndex, answerIndex, field, value) => {
    const updated = [...quiz.questions];
    updated[questionIndex].answers[answerIndex][field] = value;
    
    // For multiple choice, only one correct answer
    if (field === 'is_correct' && value && updated[questionIndex].type === 'multiple_choice') {
      updated[questionIndex].answers.forEach((ans, idx) => {
        if (idx !== answerIndex) ans.is_correct = false;
      });
    }
    
    setQuiz({...quiz, questions: updated});
  };

  const deleteAnswer = (questionIndex, answerIndex) => {
    const updated = [...quiz.questions];
    updated[questionIndex].answers = updated[questionIndex].answers.filter((_, i) => i !== answerIndex);
    setQuiz({...quiz, questions: updated});
  };

  const handleSave = () => {
    if (!quiz.course_id) {
      alert('Please select a course');
      return;
    }
    if (!quiz.title.trim()) {
      alert('Please enter a quiz title');
      return;
    }
    if (quiz.questions.length === 0) {
      alert('Please add at least one question');
      return;
    }
    
    // Validate questions
    for (let i = 0; i < quiz.questions.length; i++) {
      const q = quiz.questions[i];
      if (!q.question_text.trim()) {
        alert(`Question ${i + 1} is empty`);
        return;
      }
      if (q.type !== 'fill_in_blank' && !q.answers.some(a => a.is_correct)) {
        alert(`Question ${i + 1} has no correct answer`);
        return;
      }
    }
    
    saveMutation.mutate(quiz);
  };

  return (
    <div className="quiz-builder-new">
      {/* Header */}
      <div className="quiz-header-bar">
        <div className="quiz-header-content">
          <input
            type="text"
            value={quiz.title}
            onChange={(e) => setQuiz({...quiz, title: e.target.value})}
            className="quiz-title-input"
            placeholder="Untitled Quiz"
          />
          <div className="header-actions">
            <button onClick={() => navigate(-1)} className="btn-secondary">Cancel</button>
            <button onClick={handleSave} disabled={saveMutation.isPending} className="btn-primary">
              {saveMutation.isPending ? 'Saving...' : 'Save Quiz'}
            </button>
          </div>
        </div>
      </div>

      <div className="quiz-builder-container">
        {/* Quiz Settings Card */}
        <div className="quiz-card quiz-settings-card">
          <input
            type="text"
            value={quiz.title}
            onChange={(e) => setQuiz({...quiz, title: e.target.value})}
            className="quiz-title-large"
            placeholder="Untitled Quiz"
          />
          
          <textarea
            value={quiz.description}
            onChange={(e) => setQuiz({...quiz, description: e.target.value})}
            className="quiz-description"
            placeholder="Quiz description (optional)"
            rows={3}
          />

          <div className="quiz-settings-grid">
            <div className="setting-field">
              <label>Course *</label>
              <select 
                value={quiz.course_id} 
                onChange={(e) => setQuiz({...quiz, course_id: e.target.value})}
              >
                <option value="">Select course</option>
                {courses?.map(course => (
                  <option key={course.id} value={course.id}>{course.title}</option>
                ))}
              </select>
            </div>

            <div className="setting-field">
              <label>Quiz Type</label>
              <select value={quiz.type} onChange={(e) => setQuiz({...quiz, type: e.target.value})}>
                <option value="practice">Practice Quiz</option>
                <option value="chapter_test">Chapter Test</option>
                <option value="final_exam">Final Exam</option>
              </select>
            </div>

            <div className="setting-field">
              <label>Time Limit (minutes)</label>
              <input
                type="number"
                value={quiz.time_limit || ''}
                onChange={(e) => setQuiz({...quiz, time_limit: e.target.value ? parseInt(e.target.value) : null})}
                placeholder="No limit"
              />
            </div>

            <div className="setting-field">
              <label>Passing Score (%)</label>
              <input
                type="number"
                value={quiz.passing_score}
                onChange={(e) => setQuiz({...quiz, passing_score: parseInt(e.target.value)})}
                min="0"
                max="100"
              />
            </div>
          </div>

          <div className="quiz-options">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={quiz.show_correct_answers}
                onChange={(e) => setQuiz({...quiz, show_correct_answers: e.target.checked})}
              />
              <span>Show correct answers after submission</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={quiz.randomize_questions}
                onChange={(e) => setQuiz({...quiz, randomize_questions: e.target.checked})}
              />
              <span>Randomize question order</span>
            </label>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={quiz.is_published}
                onChange={(e) => setQuiz({...quiz, is_published: e.target.checked})}
              />
              <span>Publish quiz</span>
            </label>
          </div>
        </div>

        {/* Questions */}
        {quiz.questions.map((question, qIndex) => (
          <div 
            key={question.id} 
            className={`quiz-card question-card ${focusedQuestion === qIndex ? 'focused' : ''}`}
            onClick={() => setFocusedQuestion(qIndex)}
          >
            <div className="question-header">
              <input
                type="text"
                value={question.question_text}
                onChange={(e) => updateQuestion(qIndex, 'question_text', e.target.value)}
                className="question-input"
                placeholder={`Question ${qIndex + 1}`}
              />
              
              <div className="question-actions">
                <select
                  value={question.type}
                  onChange={(e) => updateQuestion(qIndex, 'type', e.target.value)}
                  className="question-type-select"
                >
                  <option value="multiple_choice">Multiple Choice</option>
                  <option value="multi_select">Checkboxes</option>
                  <option value="true_false">True/False</option>
                  <option value="fill_in_blank">Short Answer</option>
                </select>
              </div>
            </div>

            {/* Answers */}
            <div className="answers-list">
              {question.type === 'fill_in_blank' ? (
                <div className="answer-item">
                  <span className="answer-label">Correct Answer:</span>
                  <input
                    type="text"
                    value={question.answers[0]?.answer_text || ''}
                    onChange={(e) => updateAnswer(qIndex, 0, 'answer_text', e.target.value)}
                    className="answer-input"
                    placeholder="Enter correct answer"
                  />
                </div>
              ) : (
                question.answers.map((answer, aIndex) => (
                  <div key={answer.id} className="answer-item">
                    {question.type === 'multiple_choice' ? (
                      <input
                        type="radio"
                        checked={answer.is_correct}
                        onChange={() => updateAnswer(qIndex, aIndex, 'is_correct', true)}
                        className="answer-radio"
                      />
                    ) : question.type === 'true_false' ? (
                      <input
                        type="radio"
                        checked={answer.is_correct}
                        onChange={() => updateAnswer(qIndex, aIndex, 'is_correct', true)}
                        className="answer-radio"
                      />
                    ) : (
                      <input
                        type="checkbox"
                        checked={answer.is_correct}
                        onChange={(e) => updateAnswer(qIndex, aIndex, 'is_correct', e.target.checked)}
                        className="answer-checkbox"
                      />
                    )}
                    
                    {question.type === 'true_false' ? (
                      <span className="answer-text-fixed">{answer.answer_text}</span>
                    ) : (
                      <input
                        type="text"
                        value={answer.answer_text}
                        onChange={(e) => updateAnswer(qIndex, aIndex, 'answer_text', e.target.value)}
                        className="answer-input"
                        placeholder={`Option ${aIndex + 1}`}
                      />
                    )}
                    
                    {question.type !== 'true_false' && question.answers.length > 2 && (
                      <button
                        onClick={() => deleteAnswer(qIndex, aIndex)}
                        className="btn-delete-answer"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                ))
              )}

              {question.type !== 'true_false' && question.type !== 'fill_in_blank' && (
                <button onClick={() => addAnswer(qIndex)} className="btn-add-option">
                  <Plus size={16} />
                  Add option
                </button>
              )}
            </div>

            {/* Question Footer */}
            <div className="question-footer">
              <div className="question-footer-left">
                <input
                  type="number"
                  value={question.points}
                  onChange={(e) => updateQuestion(qIndex, 'points', parseInt(e.target.value) || 1)}
                  className="points-input"
                  min="1"
                />
                <span className="points-label">points</span>
              </div>
              
              <div className="question-footer-actions">
                <button onClick={() => duplicateQuestion(qIndex)} className="icon-btn" title="Duplicate">
                  <Copy size={18} />
                </button>
                <button onClick={() => deleteQuestion(qIndex)} className="icon-btn" title="Delete">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            {/* Explanation */}
            <div className="question-explanation">
              <input
                type="text"
                value={question.explanation || ''}
                onChange={(e) => updateQuestion(qIndex, 'explanation', e.target.value)}
                className="explanation-input"
                placeholder="Add explanation (optional)"
              />
            </div>
          </div>
        ))}

        {/* Add Question Button */}
        <div className="add-question-section">
          <button onClick={() => addQuestion('multiple_choice')} className="btn-add-question">
            <Plus size={20} />
            Add Question
          </button>
        </div>
      </div>
    </div>
  );
}

export default QuizBuilderNew;
