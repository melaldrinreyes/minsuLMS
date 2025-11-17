<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Courses table indexes
        Schema::table('courses', function (Blueprint $table) {
            $table->index('instructor_id');
            $table->index('certification_id');
            $table->index('is_published');
            $table->index(['is_published', 'order']); // For fetching published courses in order
            $table->index('difficulty_level');
        });

        // Modules table indexes
        Schema::table('modules', function (Blueprint $table) {
            $table->index(['course_id', 'order']); // For fetching modules in order for a course
            $table->index('is_published');
        });

        // Lessons table indexes
        Schema::table('lessons', function (Blueprint $table) {
            $table->index(['module_id', 'order']); // For fetching lessons in order for a module
            $table->index('type');
            $table->index('is_published');
            $table->index('is_free_preview');
        });

        // Lesson sections table indexes
        Schema::table('lesson_sections', function (Blueprint $table) {
            $table->index(['lesson_id', 'order']); // For fetching sections in order for a lesson
            $table->index('type');
            $table->index('is_published');
        });

        // Enrollments table indexes
        Schema::table('enrollments', function (Blueprint $table) {
            $table->index('user_id');
            $table->index('course_id');
            $table->index('status');
            $table->index('enrolled_at');
            $table->index('completed_at');
            $table->index(['user_id', 'status']); // For fetching user's enrollments by status
            $table->index(['course_id', 'status']); // For fetching course enrollments by status
        });

        // Progress table indexes
        Schema::table('progress', function (Blueprint $table) {
            $table->index('enrollment_id');
            $table->index('lesson_id');
            $table->index('status');
            $table->index(['user_id', 'status']); // For fetching user progress by status
            $table->index(['enrollment_id', 'status']); // For enrollment progress tracking
            $table->index('started_at');
            $table->index('completed_at');
        });

        // Quizzes table indexes
        Schema::table('quizzes', function (Blueprint $table) {
            $table->index('lesson_id');
            $table->index('module_id');
            $table->index('type');
            $table->index('is_published');
        });

        // Questions table indexes
        Schema::table('questions', function (Blueprint $table) {
            $table->index(['quiz_id', 'order']); // For fetching questions in order for a quiz
            $table->index('type');
        });

        // Answers table indexes
        Schema::table('answers', function (Blueprint $table) {
            $table->index(['question_id', 'order']); // For fetching answers in order
            $table->index('is_correct');
        });

        // Users table indexes (if not already present)
        Schema::table('users', function (Blueprint $table) {
            $table->index('email');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Courses table
        Schema::table('courses', function (Blueprint $table) {
            $table->dropIndex(['instructor_id']);
            $table->dropIndex(['certification_id']);
            $table->dropIndex(['is_published']);
            $table->dropIndex(['is_published', 'order']);
            $table->dropIndex(['difficulty_level']);
        });

        // Modules table
        Schema::table('modules', function (Blueprint $table) {
            $table->dropIndex(['course_id', 'order']);
            $table->dropIndex(['is_published']);
        });

        // Lessons table
        Schema::table('lessons', function (Blueprint $table) {
            $table->dropIndex(['module_id', 'order']);
            $table->dropIndex(['type']);
            $table->dropIndex(['is_published']);
            $table->dropIndex(['is_free_preview']);
        });

        // Lesson sections table
        Schema::table('lesson_sections', function (Blueprint $table) {
            $table->dropIndex(['lesson_id', 'order']);
            $table->dropIndex(['type']);
            $table->dropIndex(['is_published']);
        });

        // Enrollments table
        Schema::table('enrollments', function (Blueprint $table) {
            $table->dropIndex(['user_id']);
            $table->dropIndex(['course_id']);
            $table->dropIndex(['status']);
            $table->dropIndex(['enrolled_at']);
            $table->dropIndex(['completed_at']);
            $table->dropIndex(['user_id', 'status']);
            $table->dropIndex(['course_id', 'status']);
        });

        // Progress table
        Schema::table('progress', function (Blueprint $table) {
            $table->dropIndex(['enrollment_id']);
            $table->dropIndex(['lesson_id']);
            $table->dropIndex(['status']);
            $table->dropIndex(['user_id', 'status']);
            $table->dropIndex(['enrollment_id', 'status']);
            $table->dropIndex(['started_at']);
            $table->dropIndex(['completed_at']);
        });

        // Quizzes table
        Schema::table('quizzes', function (Blueprint $table) {
            $table->dropIndex(['lesson_id']);
            $table->dropIndex(['module_id']);
            $table->dropIndex(['type']);
            $table->dropIndex(['is_published']);
        });

        // Questions table
        Schema::table('questions', function (Blueprint $table) {
            $table->dropIndex(['quiz_id', 'order']);
            $table->dropIndex(['type']);
        });

        // Answers table
        Schema::table('answers', function (Blueprint $table) {
            $table->dropIndex(['question_id', 'order']);
            $table->dropIndex(['is_correct']);
        });

        // Users table
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['email']);
            $table->dropIndex(['created_at']);
        });
    }
};
