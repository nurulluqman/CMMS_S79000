<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;
use Spatie\Activitylog\Support\LogOptions;
use Spatie\Activitylog\Models\Concerns\LogsActivity;

class Asset extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'yard_id', 'vessel_id', 'department_id', 'location_id', 'parent_id', 'category_id',
        'status_id', 'criticality_id', 'meter_type_id', 'code', 'name', 'description',
        'manufacturer', 'model', 'serial_no', 'purchase_date', 'warranty_expiry',
        'current_meter', 'qr_token', 'is_active', 'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'purchase_date' => 'date',
            'warranty_expiry' => 'date',
            'current_meter' => 'decimal:2',
            'is_active' => 'boolean',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontLogEmptyChanges();
    }

    protected static function booted(): void
    {
        static::creating(function (Asset $asset) {
            $asset->qr_token ??= (string) Str::uuid();
        });
    }

    public function vessel(): BelongsTo
    {
        return $this->belongsTo(Vessel::class);
    }

    public function yard(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'yard_id');
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'department_id');
    }

    public function location(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'location_id');
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'category_id');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'status_id');
    }

    public function criticality(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'criticality_id');
    }

    public function meterType(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'meter_type_id');
    }

    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public function meters(): HasMany
    {
        return $this->hasMany(AssetMeter::class)->latest('reading_date');
    }

    public function maintenancePlans(): HasMany
    {
        return $this->hasMany(MaintenancePlan::class);
    }

    public function workOrders(): HasMany
    {
        return $this->hasMany(WorkOrder::class)->latest();
    }

    public function documents(): \Illuminate\Database\Eloquent\Relations\MorphMany
    {
        return $this->morphMany(Document::class, 'documentable');
    }

    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }
}
