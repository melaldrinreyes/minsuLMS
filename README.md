# Cisco-Style Learning Management System (LMS)

A comprehensive Learning Management System inspired by Cisco's training platform, built with Laravel (Backend) and React (Frontend).

## Features

### Core Functionality
- **User Authentication & Authorization** - Sanctum-based JWT authentication with role-based access (Student, Instructor, Admin)
- **Certifications Management** - Track CCNA, CCNP, DevNet and other certification paths
- **Course Management** - Comprehensive course structure with modules and lessons
- **Progress Tracking** - Real-time tracking of student progress through courses
- **Assessments** - Quizzes with multiple question types and automatic grading
- **Labs & Simulations** - Virtual lab submissions with instructor grading
- **Student Dashboard** - Overview of enrolled courses, progress, and certifications earned

### Technical Features
- RESTful API architecture
- Database-driven content management
- Responsive design
- Video lesson support
- Resource attachments (PDFs, files)
- Search and filtering
- Real-time progress updates

## Technology Stack

### Backend (Laravel 11)
- PHP 8.2+
- Laravel Framework
- MySQL Database
- Laravel Sanctum (API Authentication)
- Eloquent ORM

### Frontend (React)
- React 19
- React Router for navigation
- TanStack Query (React Query) for state management
- Axios for API calls
- Lucide React icons

## Database Structure

### Main Tables
- **users** - Student, instructor, and admin accounts
- **certifications** - Cisco certification programs (CCNA, CCNP, etc.)
- **courses** - Training courses linked to certifications
- **modules** - Course sections
- **lessons** - Individual learning units (video, text, lab, quiz)
- **enrollments** - Student course registrations
- **progress** - Lesson completion tracking
- **quizzes** - Assessments with questions and answers
- **student_answers** - Quiz submission tracking
- **labs** - Hands-on practice exercises
- **lab_submissions** - Student lab work submissions

## Setup Instructions

### Backend Setup

1. **Navigate to backend directory**
   ```bash
   cd backend-laravel
   ```

2. **Install dependencies**
   ```bash
   composer install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   ```
   
   Update `.env` with your database credentials:
   ```
   DB_CONNECTION=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_DATABASE=lms
   DB_USERNAME=root
   DB_PASSWORD=your_password
   ```

4. **Generate application key**
   ```bash
   php artisan key:generate
   ```

5. **Run migrations**
   ```bash
   php artisan migrate
   ```

6. **Start the development server**
   ```bash
   php artisan serve
   ```
   Backend will run on `http://localhost:8000`

### Frontend Setup

1. **Navigate to frontend directory**
   ```bash
   cd frontend-react
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   Create `.env` file:
   ```
   VITE_API_URL=http://localhost:8000/api
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```
   Frontend will run on `http://localhost:5173`

## API Endpoints

### Authentication
- `POST /api/register` - Register new user
- `POST /api/login` - User login
- `POST /api/logout` - User logout
- `GET /api/me` - Get authenticated user
- `PUT /api/profile` - Update user profile

### Courses
- `GET /api/courses` - List all courses
- `GET /api/courses/{slug}` - Get course details
- `POST /api/courses` - Create course (Admin/Instructor)
- `PUT /api/courses/{id}` - Update course (Admin/Instructor)
- `DELETE /api/courses/{id}` - Delete course (Admin/Instructor)

### Enrollments
- `GET /api/enrollments` - Get user's enrollments
- `POST /api/enrollments` - Enroll in a course
- `GET /api/enrollments/{id}` - Get enrollment details
- `DELETE /api/enrollments/{id}` - Unenroll from course

### Progress
- `POST /api/progress/lesson` - Update lesson progress
- `GET /api/progress/enrollment/{id}` - Get enrollment progress

### Dashboard
- `GET /api/dashboard` - Get student dashboard data
- `GET /api/dashboard/course-stats/{courseId}` - Get course statistics (Instructor)

### Certifications
- `GET /api/certifications` - List all certifications
- `GET /api/certifications/{id}` - Get certification details

### Quizzes & Labs
- `GET /api/quizzes` - List quizzes
- `POST /api/quizzes/{id}/submit` - Submit quiz answers
- `GET /api/quizzes/{id}/results` - Get quiz results
- `POST /api/labs/{id}/submit` - Submit lab work
- `GET /api/labs/{id}/submissions` - Get lab submissions

## User Roles

### Student
- Browse and enroll in courses
- Watch video lessons
- Complete quizzes and labs
- Track progress
- View dashboard

### Instructor
- Create and manage courses
- Grade lab submissions
- View course statistics
- Monitor student progress

### Admin
- Full system access
- Manage certifications
- Manage courses and content
- User management

## Default User Accounts

After seeding (optional), you can create users via registration or manually:

**Admin:**
- Email: admin@cisco-lms.com
- Password: password

**Instructor:**
- Email: instructor@cisco-lms.com
- Password: password

**Student:**
- Email: student@cisco-lms.com
- Password: password

## Features Roadmap

### Completed ✅
- User authentication and authorization
- Course browsing and enrollment
- Progress tracking
- Student dashboard
- Course player with video support
- Certifications catalog

### In Development 🚧
- Quiz functionality (backend ready, frontend implementation)
- Lab submissions and grading
- Instructor dashboard
- Admin panel for content management

### Planned 📋
- Live coding environments
- Packet Tracer integration
- Discussion forums
- Certificate generation
- Email notifications
- Advanced analytics
- Mobile app

## Development Notes

### Backend
- All models use Eloquent relationships for efficient data retrieval
- API uses Laravel Sanctum for stateless authentication
- Progress calculation is automatic when lessons are marked complete
- Role-based middleware protects admin/instructor routes

### Frontend
- Uses React Query for efficient data fetching and caching
- Protected routes require authentication
- Responsive design works on desktop and mobile
- State management via Context API and React Query

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

This project is open-source and available under the MIT License.

## Support

For issues, questions, or contributions, please open an issue on the project repository.

---

Built with ❤️ for network engineers and IT professionals pursuing Cisco certifications.
