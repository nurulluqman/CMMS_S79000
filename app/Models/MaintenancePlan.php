<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class MaintenancePlan extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'asset_id', 'code', 'name', 'frequency_type', 'interval_value', 'interval_unit',
        'last_done_at', 'next_due_at', 'last_meter', 'priority_id', 'estimated_hours',
        'instructions', 'is_active', 'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'last_done_at' => 'datetime',
            'next_due_at' => 'datetime',
            'last_meter' => 'decimal:2',
            'estimated_hours' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontLogEmptyChanges();
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function priority(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'priority_id');
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class);
    }

    public function isDue(): bool
    {
        if (! $this->is_active) {
            return false;
        }

        if ($this->frequency_type === 'meter') {
            return $this->asset && $this->last_meter !== null
                && (float) $this->asset->current_meter >= (float) $this->last_meter + (float) $this->interval_value;
        }

        return $this->next_due_at !== null && $this->next_due_at->isPast();
    }

    public function scopeDue($query)
    {
        return $query->where('is_active', true)
            ->where(function ($q) {
                $q->where(function ($calendar) {
                    $calendar->where('frequency_type', 'calendar')
                        ->whereNotNull('next_due_at')
                        ->where('next_due_at', '<=', now());
                })->orWhere('frequency_type', 'meter');
            });
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
