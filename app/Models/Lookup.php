<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Support\LogOptions;
use Spatie\Activitylog\Models\Concerns\LogsActivity;

class Lookup extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'type', 'code', 'name', 'description', 'parent_id',
        'sort_order', 'is_active', 'is_system', 'meta',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'is_system' => 'boolean',
            'meta' => 'array',
            'sort_order' => 'integer',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontLogEmptyChanges();
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('sort_order')->orderBy('name');
    }

    public function scopeOfType(Builder $query, string $type): Builder
    {
        return $query->where('type', $type);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public static function options(string $type, bool $activeOnly = true): array
    {
        $query = static::query()->ofType($type);
        if ($activeOnly) {
            $query->active();
        }

        return $query->orderBy('sort_order')->orderBy('name')
            ->get(['id', 'code', 'name'])
            ->map(fn ($item) => ['value' => $item->id, 'label' => $item->name, 'code' => $item->code])
            ->all();
    }
}
