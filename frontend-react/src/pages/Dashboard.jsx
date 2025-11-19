import { useAuth } from '../contexts/AuthContext';
import StudentDashboard from './StudentDashboard';
import InstructorDashboard from './InstructorDashboard';
import AdminDashboard from './AdminDashboard';

function Dashboard() {
  const { user } = useAuth();

  console.log('Dashboard - User:', user);

  if (!user) {
    return <div className="loading">Loading...</div>;
  }

  console.log('Dashboard - User Role:', user.role);

  // Route to appropriate dashboard based on user role
  if (user.role === 'admin') {
    console.log('Routing to AdminDashboard');
    return <AdminDashboard />;
  }

  if (user.role === 'instructor') {
    console.log('Routing to InstructorDashboard');
    return <InstructorDashboard />;
  }

  console.log('Routing to StudentDashboard (default)');
  // Default to student dashboard
  return <StudentDashboard />;
}

export default Dashboard;
