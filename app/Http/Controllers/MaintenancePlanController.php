<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\WorkOrder;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MaintenancePlanController extends Controller
{
    public function index(Request $request): Response
    {
        $query = MaintenancePlan::query()
            ->with(['asset:id,code,name,current_meter', 'priority:id,name,code'])
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('code', 'like', "%{$search}%")
                        ->orWhere('name', 'like', "%{$search}%")
                        ->orWhereHas('asset', fn ($asset) => $asset->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($request->asset_id, fn ($q, $id) => $q->where('asset_id', $id))
            ->when($request->due, fn ($q) => $q->due())
            ->when($request->has('active'), fn ($q) => $q->where('is_active', $request->boolean('active')))
            ->orderByRaw('next_due_at is null, next_due_at asc');

        return Inertia::render('MaintenancePlans/Index', [
            'plans' => $query->paginate(15)->withQueryString()->through(function (MaintenancePlan $plan) {
                $due = $plan->dueState();

                return [
                    'id' => $plan->id,
                    'code' => $plan->code,
                    'name' => $plan->name,
                    'asset' => $plan->asset?->name,
                    'asset_code' => $plan->asset?->code,
                    'frequency' => match ($plan->frequency_type) {
                        'dual' => 'Every '.$plan->interval_value.' '.$plan->interval_unit.' OR '.$plan->meter_interval_hours.' running hours',
                        'meter' => 'Every '.$plan->interval_value.' running hours',
                        default => 'Every '.$plan->interval_value.' '.$plan->interval_unit,
                    },
                    'frequency_type' => $plan->frequency_type,
                    'next_due_at' => $due['next_due_at'] ?? $plan->next_due_at?->toDateString(),
                    'priority' => $plan->priority?->name,
                    'priority_code' => $plan->priority?->code,
                    'is_due' => $due['due'],
                    'is_overdue' => $due['overdue'],
                    'due_status' => $due['status'],
                    'due_label' => $due['label'],
                    'due_reason' => $due['reason'],
                    'warnings' => $due['warnings'],
                    'is_active' => $plan->is_active,
                ];
            }),
            'filters' => $request->only(['search', 'asset_id', 'due', 'active']),
            'options' => [
                'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('MaintenancePlans/Create', [
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name', 'current_meter']),
            'options' => [
                'priorities' => Lookup::options('priority'),
                'frequencies' => Lookup::options('maintenance_frequency'),
            ],
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('pm_plans.create'), 403);

        $validated = $this->validated($request);
        $validated['created_by'] = $request->user()->id;
        $validated['updated_by'] = $request->user()->id;

        MaintenancePlan::create($validated);

        return redirect()->route('pm-plans.index')->with('success', 'Maintenance plan created.');
    }

    public function edit(MaintenancePlan $pmPlan): Response
    {
        return Inertia::render('MaintenancePlans/Edit', [
            'plan' => $pmPlan,
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name', 'current_meter']),
            'options' => [
                'priorities' => Lookup::options('priority'),
                'frequencies' => Lookup::options('maintenance_frequency'),
            ],
        ]);
    }

    public function update(Request $request, MaintenancePlan $pmPlan): RedirectResponse
    {
        abort_unless($request->user()->can('pm_plans.update'), 403);

        $validated = $this->validated($request, $pmPlan);
        $validated['updated_by'] = $request->user()->id;
        $pmPlan->update($validated);

        return redirect()->route('pm-plans.index')->with('success', 'Maintenance plan updated.');
    }

    public function destroy(Request $request, MaintenancePlan $pmPlan): RedirectResponse
    {
        abort_unless($request->user()->can('pm_plans.delete'), 403);

        if (WorkOrder::where('maintenance_plan_id', $pmPlan->id)->open()->exists()) {
            return back()->with('error', 'Maintenance plans with an active work order cannot be deleted.');
        }

        $pmPlan->delete();

        return redirect()->route('pm-plans.index')->with('success', 'Maintenance plan deleted.');
    }

    public function generate(Request $request, MaintenancePlan $pmPlan): RedirectResponse
    {
        abort_unless($request->user()->can('pm_plans.generate'), 403);

        if (! $pmPlan->is_active) {
            return back()->with('error', 'Inactive maintenance plans cannot generate work orders.');
        }

        $openStatus = Lookup::where('type', 'work_order_status')->where('code', 'OPEN')->first();
        if (! $openStatus) {
            return back()->with('error', 'The Open work-order status is not configured.');
        }

        $preventiveType = Lookup::where('type', 'work_order_type')->where('code', 'PREVENTIVE')->first();

        try {
            $workOrder = DB::transaction(function () use ($request, $pmPlan, $openStatus, $preventiveType) {
                $lockedPlan = MaintenancePlan::whereKey($pmPlan->id)->lockForUpdate()->firstOrFail();

                // The nullable unique active_plan_key column is the database
                // guard against two active work orders for one plan.
                if (WorkOrder::where('active_plan_key', $lockedPlan->id)->exists()) {
                    return null;
                }

                $workOrder = WorkOrder::create([
                    'title' => 'Preventive maintenance: '.$lockedPlan->name,
                    'description' => $lockedPlan->instructions,
                    'asset_id' => $lockedPlan->asset_id,
                    'maintenance_plan_id' => $lockedPlan->id,
                    'active_plan_key' => $lockedPlan->id,
                    'type_id' => $preventiveType?->id,
                    'status_id' => $openStatus->id,
                    'priority_id' => $lockedPlan->priority_id,
                    'requested_by' => $request->user()->id,
                    'scheduled_start' => now(),
                    'scheduled_end' => now()->addHours((float) $lockedPlan->estimated_hours ?: 2),
                    'approval_status' => 'pending',
                    'created_by' => $request->user()->id,
                    'updated_by' => $request->user()->id,
                ]);

                $workOrder->statusHistory()->create([
                    'to_status_id' => $workOrder->status_id,
                    'changed_by' => $request->user()->id,
                    'notes' => 'Generated from maintenance plan '.$lockedPlan->code.'; plan baseline is unchanged until closure.',
                ]);

                return $workOrder;
            });
        } catch (QueryException $exception) {
            report($exception);

            return back()->with('error', 'An active work order already exists for this plan.');
        }

        if (! $workOrder) {
            return back()->with('error', 'An active work order already exists for this plan.');
        }

        return redirect()->route('work-orders.show', $workOrder)->with('success', 'Work order generated from plan. The plan baseline will be updated only when the work order is closed.');
    }

    private function validated(Request $request, ?MaintenancePlan $plan = null): array
    {
        $frequency = $request->input('frequency_type');
        $calendarUnit = $frequency === 'meter'
            ? Rule::in(['hours'])
            : Rule::in(['days', 'weeks', 'months', 'years']);

        $validated = $request->validate([
            'asset_id' => ['required', 'exists:assets,id'],
            'code' => ['required', 'string', 'max:50', Rule::unique('maintenance_plans', 'code')->ignore($plan?->id)],
            'name' => ['required', 'string', 'max:255'],
            'frequency_type' => ['required', Rule::in(['calendar', 'meter', 'dual'])],
            'interval_value' => ['required', 'integer', 'min:1'],
            'interval_unit' => ['required', $calendarUnit],
            'last_done_at' => ['nullable', 'date'],
            'last_meter' => ['nullable', 'numeric', 'min:0'],
            'meter_interval_hours' => ['nullable', 'required_if:frequency_type,dual', 'numeric', 'gt:0'],
            'priority_id' => ['nullable', 'exists:lookups,id'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'instructions' => ['nullable', 'string'],
            'source_label' => ['nullable', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $isActive = array_key_exists('is_active', $validated)
            ? (bool) $validated['is_active']
            : (bool) ($plan?->is_active ?? true);
        $validated['is_active'] = $isActive;

        $effectiveLastDone = array_key_exists('last_done_at', $validated)
            ? $validated['last_done_at']
            : $plan?->last_done_at;
        $effectiveLastMeter = array_key_exists('last_meter', $validated)
            ? $validated['last_meter']
            : $plan?->last_meter;

        if ($validated['frequency_type'] === 'meter') {
            $validated['interval_unit'] = 'hours';
            $validated['meter_interval_hours'] = null;
        } elseif ($validated['frequency_type'] === 'calendar') {
            $validated['meter_interval_hours'] = null;
            $validated['last_meter'] = null;
        }

        if ($isActive) {
            $baselineErrors = [];

            if (in_array($validated['frequency_type'], ['calendar', 'dual'], true) && $effectiveLastDone === null) {
                $baselineErrors['last_done_at'] = 'An active calendar or dual plan requires a last completion date baseline.';
            }

            if (in_array($validated['frequency_type'], ['meter', 'dual'], true) && $effectiveLastMeter === null) {
                $baselineErrors['last_meter'] = 'An active running-hour or dual plan requires a last meter baseline.';
            }

            if ($baselineErrors !== []) {
                throw ValidationException::withMessages($baselineErrors);
            }
        }

        return $validated;
    }
}
