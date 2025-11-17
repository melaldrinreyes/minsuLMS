<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Create Essential Users Only
        User::updateOrCreate(
            ['email' => 'admin@cisco-lms.com'],
            [
                'name' => 'Admin User',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'is_active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'instructor@cisco-lms.com'],
            [
                'name' => 'John Instructor',
                'password' => Hash::make('password123'),
                'role' => 'instructor',
                'is_active' => true,
            ]
        );

        User::updateOrCreate(
            ['email' => 'student@cisco-lms.com'],
            [
                'name' => 'Jane Student',
                'password' => Hash::make('password123'),
                'role' => 'student',
                'is_active' => true,
            ]
        );

        echo "\n=== Database Seeded ===\n";
        echo "Users: 3 (admin, instructor, student)\n";
        echo "Certifications: 0 (create via Admin Panel)\n";
        echo "Courses: 0 (use Course Creation Wizard)\n";
        echo "\n=== LOGIN CREDENTIALS ===\n";
        echo "All users password: password123\n";
        echo "- admin@cisco-lms.com\n";
        echo "- instructor@cisco-lms.com\n";
        echo "- student@cisco-lms.com\n";
    }
}
