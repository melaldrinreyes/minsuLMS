import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { 
  Plus, Trash2, GripVertical, Check, X, Copy, Image as ImageIcon,
  ChevronDown, ChevronUp, Save, Eye
} from 'lucide-react';
import api from '../lib/api';
import './QuizBuilder.css';

const QUESTION_TYPES = [
  { value: 'multiple_choice', label: 'Multiple Choice' },
  { value: 'multi_select', label: 'Checkboxes' },
  { value: 'true_false', label: 'True/False' },
  { value: 'fill_in_blank', label: 'Short Answer' }
];

function QuizBuilder() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isEditMode = !!quizId;

  const [quiz, setQuiz] = useState({
    course_id: '',
    title: '',
    description: '',
    type: 'practice',
    time_limit: null,
    passing_score: 70,
    max_attempts: 3,
    show_correct_answers: true,
    randomize_questions: false,
    is_published: false,
    lesson_id: null,
    module_id: null,
    questions: []
  });

  const [expandedQuestion, setExpandedQuestion] = useState(null);

  // Load courses for course selector
  const { data: courses } = useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const { data } = await api.get('/courses');
      return data;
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
      console.error('Quiz save error:', error.response?.data);
      const errorMessage = error.response?.data?.message || 'Failed to save quiz';
      const errors = error.response?.data?.errors;
      if (errors) {
        const errorList = Object.entries(errors)
          .map(([field, messages]) => `${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`)
          .join('\n');
        alert(`${errorMessage}\n\n${errorList}`);
      } else {
        alert(errorMessage);
      }
    }
  });

  const addQuestion = () => {
    const newQuestion = {
      id: `temp-${Date.now()}`,
      question_text: '',
      type: 'multiple_choice',
      image_url: '',
      explanation: '',
      points: 1,
      order: quiz.questions.length,
      answers: [
        { id: `temp-ans-1`, answer_text: '', is_correct: false, order: 0 },
        { id: `temp-ans-2`, answer_text: '', is_correct: false, order: 1 }
      ]
    };
    setQuiz({ ...quiz, questions: [...quiz.questions, newQuestion] });
    setExpandedQuestion(newQuestion.id);
  };

  const duplicateQuestion = (index) => {
    const original = quiz.questions[index];
    const duplicate = {
      ...original,
      id: `temp-${Date.now()}`,
      order: quiz.questions.length,
      answers: original.answers.map((ans, i) => ({
        ...ans,
        id: `temp-ans-${Date.now()}-${i}`,
        order: i
      }))
    };
    setQuiz({ ...quiz, questions: [...quiz.questions, duplicate] });
  };

  const deleteQuestion = (index) => {
    const updated = quiz.questions.filter((_, i) => i !== index);
    setQuiz({ ...quiz, questions: updated.map((q, i) => ({ ...q, order: i })) });
  };

  const updateQuestion = (index, field, value) => {
    const updated = [...quiz.questions];
    updated[index] = { ...updated[index], [field]: value };
    
    // Auto-update answers for true/false
    if (field === 'type' && value === 'true_false') {
      updated[index].answers = [
        { id: `temp-ans-true`, answer_text: 'True', is_correct: false, order: 0 },
        { id: `temp-ans-false`, answer_text: 'False', is_correct: false, order: 1 }
      ];
    }
    
    setQuiz({ ...quiz, questions: updated });
  };

  const addAnswer = (questionIndex) => {
    const updated = [...quiz.questions];
    const answers = updated[questionIndex].answers || [];
    answers.push({
      id: `temp-ans-${Date.now()}`,
      answer_text: '',
      is_correct: false,
      order: answers.length
    });
    updated[questionIndex].answers = answers;
    setQuiz({ ...quiz, questions: updated });
  };

  const updateAnswer = (questionIndex, answerIndex, field, value) => {
    const updated = [...quiz.questions];
    updated[questionIndex].answers[answerIndex][field] = value;
    
    // For multiple choice, only one answer can be correct
    if (field === 'is_correct' && value && updated[questionIndex].type === 'multiple_choice') {
      updated[questionIndex].answers.forEach((ans, i) => {
        if (i !== answerIndex) ans.is_correct = false;
      });
    }
    
    setQuiz({ ...quiz, questions: updated });
  };

  const deleteAnswer = (questionIndex, answerIndex) => {
    const updated = [...quiz.questions];
    updated[questionIndex].answers = updated[questionIndex].answers.filter((_, i) => i !== answerIndex);
    setQuiz({ ...quiz, questions: updated });
  };

  const handleSave = () => {
    if (!quiz.title) {
      alert('Please enter a quiz title');
      return;
    }
    if (!quiz.course_id) {
      alert('Please select a course for this quiz');
      return;
    }
    if (quiz.questions.length === 0) {
      alert('Please add at least one question');
      return;
    }

    // Validate questions
    for (let i = 0; i < quiz.questions.length; i++) {
      const q = quiz.questions[i];
      if (!q.question_text || q.question_text.trim() === '') {
        alert(`Question ${i + 1}: Please enter question text`);
        return;
      }
      if (!q.answers || q.answers.length === 0) {
        alert(`Question ${i + 1}: Please add at least one answer`);
        return;
      }
      // Check if at least one answer is marked as correct
      const hasCorrectAnswer = q.answers.some(a => a.is_correct);
      if (!hasCorrectAnswer) {
        alert(`Question ${i + 1}: Please mark at least one answer as correct`);
        return;
      }
      // Validate answer text
      for (let j = 0; j < q.answers.length; j++) {
        if (!q.answers[j].answer_text || q.answers[j].answer_text.trim() === '') {
          alert(`Question ${i + 1}, Answer ${j + 1}: Please enter answer text`);
          return;
        }
      }
    }

    // Remove temporary IDs and ensure proper structure
    const cleanedQuiz = {
      ...quiz,
      lesson_id: quiz.lesson_id || null,
      module_id: quiz.module_id || null,
      questions: quiz.questions.map((q, qIndex) => {
        const question = {
          question_text: q.question_text,
          type: q.type,
          explanation: q.explanation || '',
          points: parseInt(q.points) || 1,
          order: qIndex,
          answers: q.answers.map((a, aIndex) => ({
            answer_text: a.answer_text,
            is_correct: Boolean(a.is_correct),
            order: aIndex
          }))
        };
        
        // Only include image_url if it's a valid URL
        if (q.image_url && q.image_url.trim() !== '' && q.image_url.startsWith('http')) {
          question.image_url = q.image_url;
        }
        
        // Include ID only if editing
        if (q.id && !String(q.id).startsWith('temp-')) {
          question.id = q.id;
        }
        
        return question;
      })
    };

    console.log('Sending quiz data:', cleanedQuiz);
    saveMutation.mutate(cleanedQuiz);
  };

  return (
    <div className="quiz-builder">
      <div className="quiz-builder-header">
        <h1>{isEditMode ? 'Edit Quiz' : 'Create Quiz'}</h1>
        <div className="header-actions">
          <button className="btn-secondary" onClick={() => navigate(-1)}>
            Cancel
          </button>
          <button className="btn-primary" onClick={handleSave} disabled={saveMutation.isPending}>
            <Save size={18} />
            {saveMutation.isPending ? 'Saving...' : 'Save Quiz'}
          </button>
        </div>
      </div>

      {/* Quiz Settings */}
      <div className="quiz-settings-card">
        <input
          type="text"
          className="quiz-title-input"
          placeholder="Untitled Quiz"
          value={quiz.title}
          onChange={(e) => setQuiz({ ...quiz, title: e.target.value })}
        />
        
        <textarea
          className="quiz-description-input"
          placeholder="Quiz description (optional)"
          value={quiz.description}
          onChange={(e) => setQuiz({ ...quiz, description: e.target.value })}
          rows={2}
        />

        <div className="quiz-settings-grid">
          <div className="setting-item">
            <label>Course *</label>
            <select 
              value={quiz.course_id} 
              onChange={(e) => setQuiz({ ...quiz, course_id: e.target.value })}
              required
            >
              <option value="">-- Select Course --</option>
              {courses?.map(course => (
                <option key={course.id} value={course.id}>{course.title}</option>
              ))}
            </select>
          </div>

          <div className="setting-item">
            <label>Type</label>
            <select value={quiz.type} onChange={(e) => setQuiz({ ...quiz, type: e.target.value })}>
              <option value="practice">Practice Quiz</option>
              <option value="chapter_test">Chapter Test</option>
              <option value="final_exam">Final Exam</option>
            </select>
          </div>
        </div>

        <div className="quiz-settings-grid">
          <div className="setting-item">
            <label>Time Limit (minutes)</label>
            <input
              type="number"
              value={quiz.time_limit || ''}
              onChange={(e) => setQuiz({ ...quiz, time_limit: e.target.value ? parseInt(e.target.value) : null })}
              placeholder="No limit"
              min="1"
            />
          </div>

          <div className="setting-item">
            <label>Passing Score (%)</label>
            <input
              type="number"
              value={quiz.passing_score}
              onChange={(e) => setQuiz({ ...quiz, passing_score: parseInt(e.target.value) })}
              min="0"
              max="100"
            />
          </div>

          <div className="setting-item">
            <label>Max Attempts</label>
            <input
              type="number"
              value={quiz.max_attempts}
              onChange={(e) => setQuiz({ ...quiz, max_attempts: parseInt(e.target.value) })}
              min="1"
            />
          </div>
        </div>

        <div className="quiz-options">
          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={quiz.show_correct_answers}
              onChange={(e) => setQuiz({ ...quiz, show_correct_answers: e.target.checked })}
            />
            Show correct answers after submission
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={quiz.randomize_questions}
              onChange={(e) => setQuiz({ ...quiz, randomize_questions: e.target.checked })}
            />
            Randomize question order
          </label>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={quiz.is_published}
              onChange={(e) => setQuiz({ ...quiz, is_published: e.target.checked })}
            />
            Published (visible to students)
          </label>
        </div>
      </div>

      {/* Questions */}
      <div className="questions-container">
        {quiz.questions.map((question, qIndex) => (
          <div key={question.id} className="question-card">
            <div className="question-header">
              <div className="question-number">
                <GripVertical size={20} />
                Question {qIndex + 1}
              </div>
              <div className="question-actions">
                <button 
                  className="btn-icon" 
                  onClick={() => setExpandedQuestion(expandedQuestion === question.id ? null : question.id)}
                  title={expandedQuestion === question.id ? "Collapse" : "Expand"}
                >
                  {expandedQuestion === question.id ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </button>
                <button className="btn-icon" onClick={() => duplicateQuestion(qIndex)} title="Duplicate">
                  <Copy size={18} />
                </button>
                <button className="btn-icon" onClick={() => deleteQuestion(qIndex)} title="Delete">
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            {expandedQuestion === question.id && (
              <div className="question-body">
                <textarea
                  className="question-input"
                  placeholder="Question"
                  value={question.question_text}
                  onChange={(e) => updateQuestion(qIndex, 'question_text', e.target.value)}
                  rows={2}
                />

                <div className="question-settings">
                  <select
                    value={question.type}
                    onChange={(e) => updateQuestion(qIndex, 'type', e.target.value)}
                    className="question-type-select"
                  >
                    {QUESTION_TYPES.map(type => (
                      <option key={type.value} value={type.value}>{type.label}</option>
                    ))}
                  </select>

                  <input
                    type="number"
                    value={question.points}
                    onChange={(e) => updateQuestion(qIndex, 'points', parseInt(e.target.value) || 1)}
                    className="points-input"
                    min="1"
                    placeholder="Points"
                  />
                </div>

                {/* Image URL (optional) */}
                <div className="image-url-input">
                  <ImageIcon size={18} />
                  <input
                    type="url"
                    placeholder="Image URL (optional)"
                    value={question.image_url}
                    onChange={(e) => updateQuestion(qIndex, 'image_url', e.target.value)}
                  />
                </div>

                {/* Answers */}
                {question.type !== 'fill_in_blank' && (
                  <div className="answers-container">
                    {question.answers?.map((answer, aIndex) => (
                      <div key={answer.id} className="answer-item">
                        {question.type === 'multiple_choice' && (
                          <input
                            type="radio"
                            checked={answer.is_correct}
                            onChange={(e) => updateAnswer(qIndex, aIndex, 'is_correct', e.target.checked)}
                          />
                        )}
                        {question.type === 'multi_select' && (
                          <input
                            type="checkbox"
                            checked={answer.is_correct}
                            onChange={(e) => updateAnswer(qIndex, aIndex, 'is_correct', e.target.checked)}
                          />
                        )}
                        {question.type === 'true_false' && (
                          <input
                            type="radio"
                            checked={answer.is_correct}
                            onChange={(e) => updateAnswer(qIndex, aIndex, 'is_correct', e.target.checked)}
                          />
                        )}
                        
                        <input
                          type="text"
                          className="answer-input"
                          placeholder={`Option ${aIndex + 1}`}
                          value={answer.answer_text}
                          onChange={(e) => updateAnswer(qIndex, aIndex, 'answer_text', e.target.value)}
                          disabled={question.type === 'true_false'}
                        />

                        {question.type !== 'true_false' && question.answers.length > 2 && (
                          <button
                            className="btn-icon"
                            onClick={() => deleteAnswer(qIndex, aIndex)}
                            title="Delete answer"
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    ))}

                    {question.type !== 'true_false' && (
                      <button
                        className="btn-add-answer"
                        onClick={() => addAnswer(qIndex)}
                      >
                        Add Option
                      </button>
                    )}
                  </div>
                )}

                {/* Explanation */}
                <textarea
                  className="explanation-input"
                  placeholder="Answer explanation (optional)"
                  value={question.explanation}
                  onChange={(e) => updateQuestion(qIndex, 'explanation', e.target.value)}
                  rows={2}
                />
              </div>
            )}
          </div>
        ))}

        <button className="btn-add-question" onClick={addQuestion}>
          <Plus size={20} />
          Add Question
        </button>
      </div>
    </div>
  );
}

export default QuizBuilder;
