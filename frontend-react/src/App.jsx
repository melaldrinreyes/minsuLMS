import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';

// Pages
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Courses from './pages/Courses';
import CourseDetail from './pages/CourseDetail';
import CourseEdit from './pages/CourseEdit';
import CourseCreate from './pages/CourseCreate';
import CourseCreateWizard from './pages/CourseCreateWizard';
import CourseModules from './pages/CourseModules';
import CoursePlayer from './pages/CoursePlayer';
import Certifications from './pages/Certifications';
import QuizAttempts from './pages/QuizAttempts';
import AdminCourses from './pages/AdminCourses';
import AdminCertifications from './pages/AdminCertifications';
import AdminUsers from './pages/AdminUsers';
import AdminSettings from './pages/AdminSettings';
import InstructorStudents from './pages/InstructorStudents';
import Certificates from './pages/Certificates';
import Transcript from './pages/Transcript';
import CertificationManagement from './pages/CertificationManagement';
import CertificationSettings from './pages/CertificationSettings';

// Layouts
import MainLayout from './layouts/MainLayout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Protected Route Component
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return children;
}

// Admin Route Component
function AdminRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Instructor Route Component
function InstructorRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  if (user.role !== 'instructor' && user.role !== 'admin') {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/courses" element={<Courses />} />
                <Route path="/certifications" element={<Certifications />} />
              
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <Dashboard />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/learn/:enrollmentId"
                element={
                  <ProtectedRoute>
                    <CoursePlayer />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/certificates"
                element={
                  <ProtectedRoute>
                    <Certificates />
                  </ProtectedRoute>
                }
              />
              
              <Route
                path="/transcript"
                element={
                  <ProtectedRoute>
                    <Transcript />
                  </ProtectedRoute>
                }
              />
              
              {/* Admin Routes - Monitoring Only */}
              <Route
                path="/admin/courses"
                element={
                  <AdminRoute>
                    <Courses />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/certifications"
                element={
                  <AdminRoute>
                    <CertificationManagement />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/certification-settings"
                element={
                  <AdminRoute>
                    <CertificationSettings />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <AdminRoute>
                    <AdminUsers />
                  </AdminRoute>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <AdminRoute>
                    <AdminSettings />
                  </AdminRoute>
                }
              />
              
              {/* Instructor Routes - Course Management */}
              <Route
                path="/instructor/courses/create"
                element={
                  <InstructorRoute>
                    <CourseCreateWizard />
                  </InstructorRoute>
                }
              />
              <Route
                path="/courses/:slug/edit"
                element={
                  <InstructorRoute>
                    <CourseEdit />
                  </InstructorRoute>
                }
              />
              <Route
                path="/courses/:slug/modules"
                element={
                  <InstructorRoute>
                    <CourseModules />
                  </InstructorRoute>
                }
              />
              <Route
                path="/instructor/students"
                element={
                  <InstructorRoute>
                    <InstructorStudents />
                  </InstructorRoute>
                }
              />
              <Route
                path="/quiz/:quizId/attempts"
                element={
                  <InstructorRoute>
                    <QuizAttempts />
                  </InstructorRoute>
                }
              />
              <Route
                path="/courses/:slug/edit"
                element={
                  <InstructorRoute>
                    <CourseEdit />
                  </InstructorRoute>
                }
              />
              <Route
                path="/courses/:slug/modules"
                element={
                  <InstructorRoute>
                    <CourseModules />
                  </InstructorRoute>
                }
              />
              
              {/* Course detail must come after admin routes */}
              <Route path="/courses/:slug" element={<CourseDetail />} />
            </Route>
          </Routes>
        </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
