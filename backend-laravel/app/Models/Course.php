<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    protected $fillable = [
        'certification_id',
        'instructor_id',
        'title',
        'slug',
        'description',
        'learning_objectives',
        'difficulty_level',
        'estimated_hours',
        'estimated_duration_hours',
        'thumbnail_url',
        'video_intro_url',
        'materials',
        'order',
        'is_published'
    ];

    protected $casts = [
        'materials' => 'array',
        'is_published' => 'boolean'
    ];

    public function certification(): BelongsTo
    {
        return $this->belongsTo(Certification::class);
    }

    public function modules(): HasMany
    {
        return $this->hasMany(Module::class)->orderBy('order');
    }

    public function enrollments(): HasMany
    {
        return $this->hasMany(Enrollment::class);
    }

    public function instructor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'instructor_id');
    }

    /**
     * Calculate total estimated duration from all sections
     */
    public function calculateTotalDuration()
    {
        $totalMinutes = 0;
        
        foreach ($this->modules as $module) {
            foreach ($module->lessons as $lesson) {
                foreach ($lesson->sections as $section) {
                    $totalMinutes += $section->estimated_minutes ?? 0;
                }
            }
        }
        
        // Convert to hours (decimal)
        $totalHours = round($totalMinutes / 60, 2);
        
        // Update course estimated_duration_hours
        $this->update(['estimated_duration_hours' => $totalHours]);
        
        return $totalHours;
    }

    /**
     * Get total duration attribute (accessor)
     */
    public function getTotalDurationAttribute()
    {
        if (!$this->relationLoaded('modules')) {
            return $this->estimated_duration_hours;
        }
        
        $totalMinutes = 0;
        foreach ($this->modules as $module) {
            foreach ($module->lessons as $lesson) {
                foreach ($lesson->sections as $section) {
                    $totalMinutes += $section->estimated_minutes ?? 0;
                }
            }
        }
        
        return round($totalMinutes / 60, 2);
    }
}
