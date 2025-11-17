<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Lesson extends Model
{
    protected $fillable = [
        'module_id',
        'quiz_id',
        'title',
        'content',
        'type',
        'video_url',
        'video_file',
        'video_duration',
        'resources',
        'materials',
        'order',
        'is_free_preview',
        'is_published'
    ];

    protected $casts = [
        'resources' => 'array',
        'materials' => 'array',
        'is_free_preview' => 'boolean',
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

    public function module(): BelongsTo
    {
        return $this->belongsTo(Module::class);
    }

    public function quiz(): BelongsTo
    {
        return $this->belongsTo(Quiz::class);
    }

    public function lab(): HasOne
    {
        return $this->hasOne(Lab::class);
    }

    public function progress(): HasMany
    {
        return $this->hasMany(Progress::class);
    }

    public function sections(): HasMany
    {
        return $this->hasMany(LessonSection::class)->orderBy('order');
    }
}
