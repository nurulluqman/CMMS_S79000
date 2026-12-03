<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\WorkOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class MaintenancePlanController extends Controller
{
    public function index(Request $request): Response
    {
        $query = MaintenancePlan::query()
            ->with(['asset:id,code,name', 'priority:id,name,code'])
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
            'plans' => $query->paginate(15)->withQueryString()->through(fn (MaintenancePlan $plan) => [
                'id' => $plan->id,
                'code' => $plan->code,
                'name' => $plan->name,
                'asset' => $plan->asset?->name,
                'asset_code' => $plan->asset?->code,
                'frequency' => $plan->frequency_type === 'meter'
                    ? 'Every '.$plan->interval_value.' '.$plan->interval_unit
                    : 'Every '.$plan->interval_value.' '.$plan->interval_unit,
                'next_due_at' => $plan->next_due_at?->toDateString(),
                'priority' => $plan->priority?->name,
                'priority_code' => $plan->priority?->code,
                'is_due' => $plan->isDue(),
                'is_active' => $plan->is_active,
            ]),
            'filters' => $request->only(['search', 'asset_id', 'due', 'active']),
            'options' => [
                'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('MaintenancePlans/Create', [
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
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
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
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

        $pmPlan->delete();

        return redirect()->route('pm-plans.index')->with('success', 'Maintenance plan deleted.');
    }

    public function generate(Request $request, MaintenancePlan $pmPlan): RedirectResponse
    {
        abort_unless($request->user()->can('pm_plans.generate'), 403);

        $existing = WorkOrder::where('maintenance_plan_id', $pmPlan->id)->open()->exists();
        if ($existing) {
            return back()->with('error', 'An open work order already exists for this plan.');
        }

        $approvedStatus = Lookup::where('type', 'work_order_status')->where('code', 'APPROVED')->first();
        $preventiveType = Lookup::where('type', 'work_order_type')->where('code', 'PREVENTIVE')->first();

        $workOrder = WorkOrder::create([
            'title' => 'Preventive maintenance: '.$pmPlan->name,
            'description' => $pmPlan->instructions,
            'asset_id' => $pmPlan->asset_id,
            'maintenance_plan_id' => $pmPlan->id,
            'type_id' => $preventiveType?->id,
            'status_id' => $approvedStatus?->id,
            'priority_id' => $pmPlan->priority_id,
            'scheduled_start' => now(),
            'scheduled_end' => now()->addHours((float) $pmPlan->estimated_hours ?: 2),
            'approval_status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'created_by' => $request->user()->id,
            'updated_by' => $request->user()->id,
        ]);

        $workOrder->statusHistory()->create([
            'to_status_id' => $workOrder->status_id,
            'changed_by' => $request->user()->id,
            'notes' => 'Generated from maintenance plan '.$pmPlan->code,
        ]);

        $pmPlan->update([
            'last_done_at' => now(),
            'last_meter' => $pmPlan->asset?->current_meter,
            'next_due_at' => $this->nextDue($pmPlan),
        ]);

        return redirect()->route('work-orders.show', $workOrder)->with('success', 'Work order generated from plan.');
    }

    private function nextDue(MaintenancePlan $plan): ?\DateTimeInterface
    {
        $value = (int) $plan->interval_value;
        $base = now();

        return match ($plan->interval_unit) {
            'days' => $base->copy()->addDays($value),
            'weeks' => $base->copy()->addWeeks($value),
            'months' => $base->copy()->addMonths($value),
            'years' => $base->copy()->addYears($value),
            default => $base->copy()->addMonths($value),
        };
    }

    private function validated(Request $request, ?MaintenancePlan $plan = null): array
    {
        return $request->validate([
            'asset_id' => ['required', 'exists:assets,id'],
            'code' => ['required', 'string', 'max:50', Rule::unique('maintenance_plans', 'code')->ignore($plan?->id)],
            'name' => ['required', 'string', 'max:255'],
            'frequency_type' => ['required', 'in:calendar,meter'],
            'interval_value' => ['required', 'integer', 'min:1'],
            'interval_unit' => ['required', 'in:days,weeks,months,years,hours'],
            'next_due_at' => ['nullable', 'date'],
            'priority_id' => ['nullable', 'exists:lookups,id'],
            'estimated_hours' => ['nullable', 'numeric', 'min:0'],
            'instructions' => ['nullable', 'string'],
            'is_active' => ['boolean'],
        ]);
    }
}
