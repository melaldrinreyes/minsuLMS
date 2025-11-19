<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::query();

        // Filter by role
        if ($request->has('role') && $request->role !== 'all') {
            $query->where('role', $request->role);
        }

        // Search by name or email
        if ($request->has('search') && $request->search) {
            $query->where(function ($q) use ($request) {
                $q->where('name', 'like', '%' . $request->search . '%')
                  ->orWhere('email', 'like', '%' . $request->search . '%');
            });
        }

        // Get users with course counts and enrollments
        $users = $query->withCount([
            'enrollments',
            'enrollments as completed_courses_count' => function ($q) {
                $q->where('status', 'completed');
            }
        ])
        ->when(true, function ($q) {
            // Add courses count for instructors
            $q->withCount(['courses' => function ($query) {
                // Count all courses for instructors
            }]);
        })
        ->latest()->paginate(20);

        return response()->json($users);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'password' => 'required|string|min:8',
            'role' => 'required|in:student,instructor,admin',
            'bio' => 'nullable|string',
            'phone' => 'nullable|string|max:20',
            'country' => 'nullable|string|max:100',
        ]);

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => $request->role,
            'bio' => $request->bio,
            'phone' => $request->phone,
            'country' => $request->country,
            'is_active' => true,
        ]);

        return response()->json([
            'message' => 'User created successfully',
            'user' => $user,
        ], 201);
    }

    public function show($id)
    {
        $user = User::withCount([
            'enrollments',
            'enrollments as completed_courses_count' => function ($q) {
                $q->where('status', 'completed');
            },
            'progress'
        ])->findOrFail($id);

        // Load recent enrollments with course details
        $user->load(['enrollments' => function ($q) {
            $q->with('course')->latest()->take(5);
        }]);

        return response()->json($user);
    }

    public function update(Request $request, $id)
    {
        $user = User::findOrFail($id);

        $request->validate([
            'name' => 'sometimes|string|max:255',
            'email' => 'sometimes|string|email|max:255|unique:users,email,' . $id,
            'role' => 'sometimes|in:student,instructor,admin',
            'bio' => 'nullable|string',
            'phone' => 'nullable|string|max:20',
            'country' => 'nullable|string|max:100',
            'is_active' => 'sometimes|boolean',
        ]);

        if ($request->has('password') && $request->password) {
            $request->validate(['password' => 'string|min:8']);
            $user->password = Hash::make($request->password);
        }

        $user->fill($request->except('password'));
        $user->save();

        return response()->json([
            'message' => 'User updated successfully',
            'user' => $user,
        ]);
    }

    public function destroy($id)
    {
        $user = User::findOrFail($id);
        
        // Prevent deleting your own account
        if ($user->id === auth()->id()) {
            return response()->json([
                'message' => 'You cannot delete your own account',
            ], 403);
        }

        // Check if instructor has courses
        if ($user->role === 'instructor') {
            $coursesCount = \App\Models\Course::where('instructor_id', $user->id)->count();
            
            if ($coursesCount > 0) {
                return response()->json([
                    'message' => 'Cannot delete instructor with existing courses',
                    'error' => 'This instructor has ' . $coursesCount . ' course(s). Please transfer or delete their courses first.',
                    'courses_count' => $coursesCount,
                ], 422);
            }
        }

        // Check if student has enrollments
        if ($user->role === 'student') {
            $enrollmentsCount = $user->enrollments()->count();
            
            if ($enrollmentsCount > 0) {
                return response()->json([
                    'message' => 'Cannot delete student with active enrollments',
                    'error' => 'This student has ' . $enrollmentsCount . ' enrollment(s). Please unenroll them first or deactivate the account instead.',
                    'enrollments_count' => $enrollmentsCount,
                ], 422);
            }
        }

        $user->delete();

        return response()->json([
            'message' => 'User deleted successfully',
        ]);
    }

    /**
     * Transfer courses from one instructor to another
     */
    public function transferCourses(Request $request, $userId)
    {
        $validated = $request->validate([
            'new_instructor_id' => 'required|exists:users,id',
        ]);

        $oldInstructor = User::findOrFail($userId);
        $newInstructor = User::findOrFail($validated['new_instructor_id']);

        // Verify new instructor has instructor role
        if ($newInstructor->role !== 'instructor' && $newInstructor->role !== 'admin') {
            return response()->json([
                'message' => 'New instructor must have instructor or admin role',
            ], 422);
        }

        // Transfer all courses
        $coursesTransferred = \App\Models\Course::where('instructor_id', $userId)
            ->update(['instructor_id' => $validated['new_instructor_id']]);

        return response()->json([
            'message' => 'Courses transferred successfully',
            'courses_transferred' => $coursesTransferred,
            'from' => $oldInstructor->name,
            'to' => $newInstructor->name,
        ]);
    }

    public function analytics()
    {
        $totalUsers = User::count();
        $totalStudents = User::where('role', 'student')->count();
        $totalInstructors = User::where('role', 'instructor')->count();
        $totalAdmins = User::where('role', 'admin')->count();
        $activeUsers = User::where('is_active', true)->count();

        // Recent registrations (last 30 days)
        $recentRegistrations = User::where('created_at', '>=', now()->subDays(30))->count();

        // Users with enrollments
        $usersWithEnrollments = User::has('enrollments')->count();

        return response()->json([
            'total_users' => $totalUsers,
            'total_students' => $totalStudents,
            'total_instructors' => $totalInstructors,
            'total_admins' => $totalAdmins,
            'active_users' => $activeUsers,
            'recent_registrations' => $recentRegistrations,
            'users_with_enrollments' => $usersWithEnrollments,
            'enrollment_rate' => $totalUsers > 0 ? round(($usersWithEnrollments / $totalUsers) * 100, 2) : 0,
        ]);
    }
}
