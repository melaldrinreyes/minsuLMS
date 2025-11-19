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
        Schema::table('progress', function (Blueprint $table) {
            $table->integer('video_position')->default(0)->after('status'); // in seconds
            $table->integer('video_duration')->default(0)->after('video_position'); // in seconds
            $table->boolean('video_completed')->default(false)->after('video_duration');
        });
        
        Schema::table('enrollments', function (Blueprint $table) {
            $table->unsignedBigInteger('last_lesson_id')->nullable()->after('is_active');
            $table->unsignedBigInteger('last_section_id')->nullable()->after('last_lesson_id');
            
            $table->foreign('last_lesson_id')->references('id')->on('lessons')->onDelete('set null');
            $table->foreign('last_section_id')->references('id')->on('lesson_sections')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('progress', function (Blueprint $table) {
            $table->dropColumn(['video_position', 'video_duration', 'video_completed']);
        });
        
        Schema::table('enrollments', function (Blueprint $table) {
            $table->dropForeign(['last_lesson_id']);
            $table->dropForeign(['last_section_id']);
            $table->dropColumn(['last_lesson_id', 'last_section_id']);
        });
    }
};
