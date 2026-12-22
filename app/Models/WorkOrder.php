<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\DB;
use Spatie\Activitylog\Support\LogOptions;
use Spatie\Activitylog\Models\Concerns\LogsActivity;

class WorkOrder extends Model
{
    use LogsActivity, SoftDeletes;

    protected $fillable = [
        'number', 'type_id', 'status_id', 'priority_id', 'asset_id', 'maintenance_plan_id',
        'active_plan_key', 'request_id', 'title', 'description', 'requested_by', 'assigned_to', 'supervisor_id',
        'scheduled_start', 'scheduled_end', 'actual_start', 'actual_end', 'submitted_at',
        'return_reason', 'actual_hours', 'actual_meter', 'completion_notes',
        'downtime_minutes', 'labor_cost', 'parts_cost', 'total_cost', 'approval_status', 'approved_by',
        'approved_at', 'closed_by', 'closed_at', 'created_by', 'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'scheduled_start' => 'datetime',
            'scheduled_end' => 'datetime',
            'actual_start' => 'datetime',
            'actual_end' => 'datetime',
            'submitted_at' => 'datetime',
            'approved_at' => 'datetime',
            'closed_at' => 'datetime',
            'actual_hours' => 'decimal:2',
            'actual_meter' => 'decimal:2',
            'labor_cost' => 'decimal:2',
            'parts_cost' => 'decimal:2',
            'total_cost' => 'decimal:2',
            'downtime_minutes' => 'integer',
            'active_plan_key' => 'integer',
        ];
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()->logFillable()->logOnlyDirty()->dontLogEmptyChanges();
    }

    protected static function booted(): void
    {
        static::creating(function (WorkOrder $workOrder) {
            if (! $workOrder->number) {
                $sequence = static::whereDate('created_at', today())->count() + 1;
                $workOrder->number = 'WO-'.now()->format('Ymd').'-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT);
            }
        });
    }

    public function type(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'type_id');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'status_id');
    }

    public function priority(): BelongsTo
    {
        return $this->belongsTo(Lookup::class, 'priority_id');
    }

    public function asset(): BelongsTo
    {
        return $this->belongsTo(Asset::class);
    }

    public function maintenancePlan(): BelongsTo
    {
        return $this->belongsTo(MaintenancePlan::class);
    }

    public function request(): BelongsTo
    {
        return $this->belongsTo(MaintenanceRequest::class, 'request_id');
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function supervisor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'supervisor_id');
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(WorkOrderTask::class)->orderBy('sequence');
    }

    public function labor(): HasMany
    {
        return $this->hasMany(WorkOrderLabor::class);
    }

    public function parts(): HasMany
    {
        return $this->hasMany(WorkOrderPart::class);
    }

    public function attachments(): HasMany
    {
        return $this->hasMany(WorkOrderAttachment::class);
    }

    public function statusHistory(): HasMany
    {
        return $this->hasMany(WorkOrderStatusHistory::class)->latest();
    }

    public function statusCode(): string
    {
        return $this->status?->code ?? 'OPEN';
    }

    public function isOpen(): bool
    {
        return in_array($this->statusCode(), ['OPEN', 'IN_PROGRESS', 'SUBMITTED'], true);
    }

    public function isOverdue(): bool
    {
        return $this->isOpen()
            && $this->scheduled_end !== null
            && $this->scheduled_end->isPast();
    }

    public function recalculateCosts(): void
    {
        $labor = (float) $this->labor()->sum(\Illuminate\Support\Facades\DB::raw('hours * hourly_rate'));
        $parts = (float) $this->parts()->sum('total_cost');

        $this->forceFill([
            'labor_cost' => $labor,
            'parts_cost' => $parts,
            'total_cost' => $labor + $parts,
        ])->saveQuietly();
    }

    public function scopeOpen($query)
    {
        return $query->whereHas('status', fn ($q) => $q->whereIn('code', ['OPEN', 'IN_PROGRESS', 'SUBMITTED']));
    }

    public function scopeOverdue($query)
    {
        return $query->open()->whereNotNull('scheduled_end')->where('scheduled_end', '<', now());
    }
}
