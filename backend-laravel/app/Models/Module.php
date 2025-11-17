<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Module extends Model
{
    protected $fillable = [
        'course_id',
        'title',
        'description',
        'video_url',
        'video_file',
        'video_duration',
        'order',
        'estimated_hours',
        'is_published'
    ];

    protected $casts = [
        'is_published' => 'boolean'
    ];

    protected $appends = ['video_file_url'];

    public function getVideoFileUrlAttribute()
    {
        if ($this->video_file) {
            return url('storage/' . $this->video_file);
        }
        return null;
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class);
    }

    public function lessons(): HasMany
    {
        return $this->hasMany(Lesson::class)->orderBy('order');
    }

    public function quizzes(): HasMany
    {
        return $this->hasMany(Quiz::class);
    }
}
