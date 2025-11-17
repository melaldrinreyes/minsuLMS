import { useAuth } from '../contexts/AuthContext';
import StudentDashboard from './StudentDashboard';
import InstructorDashboard from './InstructorDashboard';
import AdminDashboard from './AdminDashboard';

function Dashboard() {
  const { user } = useAuth();

  if (!user) {
    return <div className="loading">Loading...</div>;
  }

  // Route to appropriate dashboard based on user role
  if (user.role === 'admin') {
    return <AdminDashboard />;
  }

  if (user.role === 'instructor') {
    return <InstructorDashboard />;
  }

  // Default to student dashboard
  return <StudentDashboard />;
}

export default Dashboard;
