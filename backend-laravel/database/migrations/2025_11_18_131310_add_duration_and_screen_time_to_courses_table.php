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
        Schema::table('courses', function (Blueprint $table) {
            $table->decimal('estimated_duration_hours', 8, 2)->nullable()->after('description');
        });
        
        Schema::table('enrollments', function (Blueprint $table) {
            $table->integer('total_screen_time')->default(0)->after('status'); // in seconds
            $table->timestamp('last_activity_at')->nullable()->after('total_screen_time');
            $table->boolean('is_active')->default(false)->after('last_activity_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->dropColumn('estimated_duration_hours');
        });
        
        Schema::table('enrollments', function (Blueprint $table) {
            $table->dropColumn(['total_screen_time', 'last_activity_at', 'is_active']);
        });
    }
};
