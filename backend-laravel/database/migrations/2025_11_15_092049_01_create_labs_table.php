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
        Schema::create('labs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lesson_id')->constrained()->onDelete('cascade');
            $table->string('title');
            $table->text('description');
            $table->text('objectives'); // Learning objectives
            $table->text('instructions'); // Step-by-step instructions
            $table->string('type'); // packet_tracer, sandbox, virtual_lab, simulation
            $table->string('lab_file_url')->nullable(); // For Packet Tracer files
            $table->integer('estimated_time')->nullable(); // in minutes
            $table->json('topology')->nullable(); // Network topology data
            $table->text('grading_criteria')->nullable();
            $table->boolean('auto_grade')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('labs');
    }
};
