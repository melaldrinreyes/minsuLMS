<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class LessonSection extends Model
{
    protected $fillable = [
        'lesson_id',
        'title',
        'content',
        'type',
        'video_url',
        'video_duration',
        'estimated_minutes',
        'resources',
        'order',
        'is_published'
    ];

    protected $casts = [
        'resources' => 'array',
        'is_published' => 'boolean'
    ];

    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    public function quiz(): HasOne
    {
        return $this->hasOne(Quiz::class, 'section_id')->latestOfMany();
    }
}
