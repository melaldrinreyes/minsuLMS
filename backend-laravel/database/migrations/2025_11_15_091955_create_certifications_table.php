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
        Schema::create('certifications', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // e.g., CCNA, CCNP, DevNet Associate
            $table->string('code')->unique(); // e.g., 200-301
            $table->text('description');
            $table->string('level'); // Associate, Professional, Expert
            $table->string('category'); // Routing & Switching, Security, DevNet, etc.
            $table->integer('duration_months')->nullable(); // Validity period
            $table->decimal('exam_fee', 8, 2)->nullable();
            $table->json('prerequisites')->nullable(); // Array of certification IDs
            $table->string('badge_url')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('certifications');
    }
};
