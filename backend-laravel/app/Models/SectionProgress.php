<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class SectionProgress extends Model
{
    protected $table = 'section_progress';
    
    protected $fillable = [
        'user_id',
        'enrollment_id',
        'lesson_id',
        'section_id',
        'time_spent',
        'video_position',
        'video_duration',
        'is_completed',
        'is_active',
        'started_at',
        'completed_at',
        'last_accessed_at'
    ];

    protected $casts = [
        'is_completed' => 'boolean',
        'is_active' => 'boolean',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'last_accessed_at' => 'datetime'
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function enrollment(): BelongsTo
    {
        return $this->belongsTo(Enrollment::class);
    }

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    public function section(): BelongsTo
    {
        return $this->belongsTo(LessonSection::class, 'section_id');
    }
}
