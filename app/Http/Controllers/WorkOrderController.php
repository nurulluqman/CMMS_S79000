<?php

namespace App\Http\Controllers;

use App\Models\Asset;
use App\Models\InventoryItem;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\StockMovement;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderAttachment;
use App\Models\WorkOrderLabor;
use App\Models\WorkOrderPart;
use App\Models\WorkOrderStatusHistory;
use App\Models\WorkOrderTask;
use Illuminate\Database\QueryException;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class WorkOrderController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = WorkOrder::query()
            ->with(['asset:id,code,name', 'status:id,name,code', 'priority:id,name,code', 'type:id,name,code', 'assignee:id,name', 'supervisor:id,name'])
            ->when(! $this->canSeeAllWorkOrders($user), function ($q) use ($user) {
                $q->where(function ($inner) use ($user) {
                    $inner->where('assigned_to', $user->id)->orWhere('supervisor_id', $user->id);
                });
            })
            ->when($request->search, function ($q, $search) {
                $q->where(function ($inner) use ($search) {
                    $inner->where('number', 'like', "%{$search}%")
                        ->orWhere('title', 'like', "%{$search}%")
                        ->orWhereHas('asset', fn ($asset) => $asset->where('name', 'like', "%{$search}%"));
                });
            })
            ->when($request->status_id, fn ($q, $id) => $q->where('status_id', $id))
            ->when($request->priority_id, fn ($q, $id) => $q->where('priority_id', $id))
            ->when($request->type_id, fn ($q, $id) => $q->where('type_id', $id))
            ->when($request->asset_id, fn ($q, $id) => $q->where('asset_id', $id))
            ->when($request->assigned_to, fn ($q, $id) => $q->where('assigned_to', $id))
            ->when($request->overdue, fn ($q) => $q->overdue())
            ->when($request->from, fn ($q, $from) => $q->whereDate('created_at', '>=', $from))
            ->when($request->to, fn ($q, $to) => $q->whereDate('created_at', '<=', $to))
            ->latest();

        return Inertia::render('WorkOrders/Index', [
            'workOrders' => $query->paginate(15)->withQueryString()->through(fn (WorkOrder $wo) => [
                'id' => $wo->id,
                'number' => $wo->number,
                'title' => $wo->title,
                'asset' => $wo->asset?->name,
                'type' => $wo->type?->name,
                'status' => $wo->status?->name,
                'status_code' => $wo->status?->code,
                'priority' => $wo->priority?->name,
                'priority_code' => $wo->priority?->code,
                'assignee' => $wo->assignee?->name,
                'supervisor' => $wo->supervisor?->name,
                'scheduled_end' => $wo->scheduled_end?->toDateString(),
                'is_overdue' => $wo->isOverdue(),
                'total_cost' => (float) $wo->total_cost,
            ]),
            'filters' => $request->only(['search', 'status_id', 'priority_id', 'type_id', 'asset_id', 'assigned_to', 'overdue', 'from', 'to']),
            'options' => $this->options(),
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
            'users' => $this->userOptions(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('WorkOrders/Create', [
            'options' => $this->options(),
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
            'users' => $this->userOptions(),
            'plans' => MaintenancePlan::active()->with('asset:id,name')->get(['id', 'code', 'name', 'asset_id']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        abort_unless($request->user()->can('work_orders.create'), 403);

        $validated = $this->validated($request);
        $validated['created_by'] = $request->user()->id;
        $validated['updated_by'] = $request->user()->id;
        $validated['requested_by'] = $validated['requested_by'] ?? $request->user()->id;

        $openStatus = Lookup::where('type', 'work_order_status')->where('code', 'OPEN')->firstOrFail();
        $validated['status_id'] = $openStatus->id;
        $planId = $validated['maintenance_plan_id'] ?? null;
        $validated['maintenance_plan_id'] = $planId;
        $validated['active_plan_key'] = $planId;
        $tasks = $validated['tasks'] ?? [];
        unset($validated['tasks']);

        if ($planId !== null) {
            if (WorkOrder::where('active_plan_key', $planId)->exists()) {
                throw ValidationException::withMessages([
                    'maintenance_plan_id' => 'An active work order already exists for this maintenance plan.',
                ]);
            }

            $planIsActive = MaintenancePlan::whereKey($planId)->where('is_active', true)->exists();
            if (! $planIsActive) {
                throw ValidationException::withMessages([
                    'maintenance_plan_id' => 'The selected maintenance plan is inactive.',
                ]);
            }
        }

        try {
            $workOrder = DB::transaction(function () use ($validated, $tasks, $request) {
                $workOrder = WorkOrder::create($validated);

                foreach (array_values($tasks) as $index => $task) {
                    if (! empty($task['description'])) {
                        $workOrder->tasks()->create([
                            'sequence' => $index + 1,
                            'description' => $task['description'],
                        ]);
                    }
                }

                $workOrder->statusHistory()->create([
                    'to_status_id' => $workOrder->status_id,
                    'changed_by' => $request->user()->id,
                    'notes' => 'Work order created',
                ]);

                return $workOrder;
            });
        } catch (QueryException $exception) {
            report($exception);

            throw ValidationException::withMessages([
                'maintenance_plan_id' => 'An active work order already exists for this maintenance plan.',
            ]);
        }

        return redirect()->route('work-orders.show', $workOrder)->with('success', 'Work order created successfully.');
    }

    public function show(Request $request, WorkOrder $workOrder): Response
    {
        $this->ensureCanView($request, $workOrder);

        $workOrder->load([
            'asset.category', 'asset.location', 'status', 'priority', 'type',
            'assignee', 'supervisor', 'requester', 'approver', 'maintenancePlan',
            'tasks.completedBy', 'labor.user', 'labor.trade', 'parts.item', 'parts.warehouse',
            'attachments.uploader', 'statusHistory.fromStatus', 'statusHistory.toStatus', 'statusHistory.user',
        ]);

        return Inertia::render('WorkOrders/Show', [
            'workOrder' => $workOrder,
            'options' => $this->options(),
            'users' => $this->userOptions(),
            'inventory' => InventoryItem::active()->with('uom:id,name')->orderBy('name')->get(['id', 'sku', 'name', 'uom_id', 'current_stock', 'unit_cost', 'warehouse_id']),
        ]);
    }

    public function edit(Request $request, WorkOrder $workOrder): Response
    {
        $this->ensureCanView($request, $workOrder);

        return Inertia::render('WorkOrders/Edit', [
            'workOrder' => $workOrder->load('tasks'),
            'options' => $this->options(),
            'assets' => Asset::active()->orderBy('name')->get(['id', 'code', 'name']),
            'users' => $this->userOptions(),
            'plans' => MaintenancePlan::active()->with('asset:id,name')->get(['id', 'code', 'name', 'asset_id']),
        ]);
    }

    public function update(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        $validated = $this->validated($request);
        $validated['updated_by'] = $request->user()->id;
        unset($validated['tasks']);

        if ($workOrder->isOpen()) {
            $newPlanId = array_key_exists('maintenance_plan_id', $validated)
                ? $validated['maintenance_plan_id']
                : $workOrder->maintenance_plan_id;

            if ($newPlanId !== $workOrder->maintenance_plan_id) {
                if ($newPlanId !== null && WorkOrder::where('active_plan_key', $newPlanId)->whereKeyNot($workOrder->id)->exists()) {
                    throw ValidationException::withMessages([
                        'maintenance_plan_id' => 'An active work order already exists for this maintenance plan.',
                    ]);
                }
                $validated['active_plan_key'] = $newPlanId;
            }

            if (array_key_exists('maintenance_plan_id', $validated)) {
                $validated['active_plan_key'] = $newPlanId;
            }
        }

        // Status is never changed through the edit form. Only lifecycle
        // transitions through updateStatus can move the work order.
        unset($validated['status_id']);

        $workOrder->update($validated);

        return redirect()->route('work-orders.show', $workOrder)->with('success', 'Work order updated successfully.');
    }

    public function updateStatus(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);

        $validated = $request->validate([
            'status_id' => ['required', 'exists:lookups,id'],
            'notes' => ['nullable', 'string', 'max:1000'],
            'return_reason' => ['nullable', 'string', 'max:2000'],
            'actual_end' => ['nullable', 'date'],
            'actual_hours' => ['nullable', 'numeric', 'gt:0', 'max:1000'],
            'actual_meter' => ['nullable', 'numeric', 'min:0'],
            'completion_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $newStatus = Lookup::where('type', 'work_order_status')->whereKey($validated['status_id'])->first();
        if (! $newStatus) {
            throw ValidationException::withMessages(['status_id' => 'The selected status is not a work-order status.']);
        }

        $targetCode = $newStatus->code;
        $currentCode = $workOrder->statusCode();

        if (! in_array($targetCode, ['OPEN', 'IN_PROGRESS', 'SUBMITTED', 'CLOSED'], true)) {
            throw ValidationException::withMessages([
                'status_id' => 'Unsupported lifecycle status. Allowed path: Open -> In progress -> Submitted -> Closed.',
            ]);
        }

        // Check close permission before the idempotent already-closed return,
        // so a Technician cannot probe a closed record through this endpoint.
        if ($targetCode === 'CLOSED') {
            abort_unless($request->user()->can('work_orders.close'), 403);
        }

        if ($currentCode === $targetCode) {
            if ($targetCode === 'CLOSED') {
                return back()->with('success', 'Work order is already closed; the plan baseline was not changed again.');
            }

            throw ValidationException::withMessages(['status_id' => 'The work order is already in this status.']);
        }

        if ($targetCode === 'OPEN') {
            throw ValidationException::withMessages(['status_id' => 'A work order cannot be moved back to Open.']);
        }

        if ($targetCode === 'IN_PROGRESS' && $currentCode === 'OPEN') {
            return $this->startWorkOrder($request, $workOrder, $newStatus, $validated['notes'] ?? null);
        }

        if ($targetCode === 'IN_PROGRESS' && $currentCode === 'SUBMITTED') {
            abort_unless($request->user()->can('work_orders.close'), 403);

            $returnReason = trim((string) ($validated['return_reason'] ?? ''));
            if ($returnReason === '') {
                throw ValidationException::withMessages(['return_reason' => 'A return reason is required when returning a submitted work order to In progress.']);
            }

            DB::transaction(function () use ($request, $workOrder, $newStatus, $validated, $returnReason) {
                $locked = WorkOrder::whereKey($workOrder->id)->lockForUpdate()->firstOrFail();
                if ($locked->statusCode() !== 'SUBMITTED') {
                    throw ValidationException::withMessages(['status_id' => 'Only a Submitted work order can be returned to In progress.']);
                }

                $oldStatus = $locked->status_id;
                $locked->update([
                    'status_id' => $newStatus->id,
                    'return_reason' => $returnReason,
                    'updated_by' => $request->user()->id,
                ]);

                $noteSuffix = ! empty($validated['notes']) ? ' | '.$validated['notes'] : '';
                $locked->statusHistory()->create([
                    'from_status_id' => $oldStatus,
                    'to_status_id' => $newStatus->id,
                    'changed_by' => $request->user()->id,
                    'notes' => 'Returned to In progress: '.$returnReason.$noteSuffix,
                ]);
            });

            return back()->with('success', 'Work order returned to In progress.');
        }

        if ($targetCode === 'SUBMITTED') {
            if ($currentCode !== 'IN_PROGRESS') {
                throw ValidationException::withMessages(['status_id' => 'Only an In progress work order can be submitted for closure.']);
            }

            $plan = $workOrder->maintenancePlan;
            $requiresMeter = $plan !== null && $plan->usesMeter();
            $submit = $request->validate([
                'actual_end' => ['required', 'date'],
                'actual_hours' => ['required', 'numeric', 'gt:0', 'max:1000'],
                'actual_meter' => [$requiresMeter ? 'required' : 'nullable', 'numeric', 'min:0'],
                'completion_notes' => ['required', 'string', 'min:5', 'max:5000'],
                'notes' => ['nullable', 'string', 'max:1000'],
            ]);

            $actualEnd = Carbon::parse($submit['actual_end']);
            if ($workOrder->actual_start !== null && $actualEnd->lt($workOrder->actual_start)) {
                throw ValidationException::withMessages(['actual_end' => 'Actual completion must not be earlier than actual start.']);
            }

            if ($requiresMeter && $plan->last_meter !== null && (float) $submit['actual_meter'] < (float) $plan->last_meter) {
                throw ValidationException::withMessages(['actual_meter' => 'Actual completion meter cannot be lower than the plan baseline.']);
            }

            DB::transaction(function () use ($request, $workOrder, $newStatus, $submit) {
                $locked = WorkOrder::whereKey($workOrder->id)->lockForUpdate()->firstOrFail();
                if ($locked->statusCode() !== 'IN_PROGRESS') {
                    throw ValidationException::withMessages(['status_id' => 'Only an In progress work order can be submitted for closure.']);
                }

                $oldStatus = $locked->status_id;
                $locked->update([
                    'status_id' => $newStatus->id,
                    'actual_end' => $submit['actual_end'],
                    'actual_hours' => $submit['actual_hours'],
                    'actual_meter' => $submit['actual_meter'] ?? null,
                    'completion_notes' => $submit['completion_notes'],
                    'submitted_at' => now(),
                    'updated_by' => $request->user()->id,
                ]);

                $noteSuffix = ! empty($submit['notes']) ? ': '.$submit['notes'] : '';
                $locked->statusHistory()->create([
                    'from_status_id' => $oldStatus,
                    'to_status_id' => $newStatus->id,
                    'changed_by' => $request->user()->id,
                    'notes' => 'Submitted for closure'.$noteSuffix,
                ]);
            });

            return back()->with('success', 'Work order submitted for Chief Engineer closure.');
        }

        if ($targetCode === 'CLOSED') {
            abort_unless($request->user()->can('work_orders.close'), 403);

            if ($currentCode !== 'SUBMITTED') {
                throw ValidationException::withMessages(['status_id' => 'Only a Submitted work order can be closed. Open -> Closed is not allowed.']);
            }

            return $this->closeWorkOrder($request, $workOrder, $newStatus, $validated['notes'] ?? null);
        }

        throw ValidationException::withMessages(['status_id' => 'Invalid lifecycle transition.']);
    }

    public function addTask(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        $validated = $request->validate([
            'description' => ['required', 'string', 'max:500'],
        ]);

        $workOrder->tasks()->create([
            'sequence' => $workOrder->tasks()->max('sequence') + 1,
            'description' => $validated['description'],
        ]);

        return back()->with('success', 'Task added.');
    }

    public function toggleTask(Request $request, WorkOrder $workOrder, WorkOrderTask $task): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($task->work_order_id === $workOrder->id, 404);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        $task->update([
            'is_completed' => ! $task->is_completed,
            'completed_by' => $task->is_completed ? null : $request->user()->id,
            'completed_at' => $task->is_completed ? null : now(),
        ]);

        return back()->with('success', 'Task updated.');
    }

    public function addLabor(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        $validated = $request->validate([
            'user_id' => ['required', 'exists:users,id'],
            'trade_id' => ['nullable', 'exists:lookups,id'],
            'hours' => ['required', 'numeric', 'min:0.25', 'max:24'],
            'hourly_rate' => ['required', 'numeric', 'min:0'],
            'work_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $workOrder->labor()->create($validated);
        $workOrder->recalculateCosts();

        return back()->with('success', 'Labour recorded.');
    }

    public function addPart(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        $validated = $request->validate([
            'inventory_item_id' => ['required', 'exists:inventory_items,id'],
            'quantity' => ['required', 'numeric', 'gt:0'],
        ]);

        $quantity = (float) $validated['quantity'];
        $issued = DB::transaction(function () use ($request, $workOrder, $validated, $quantity) {
            $item = InventoryItem::whereKey($validated['inventory_item_id'])->lockForUpdate()->firstOrFail();

            if ((float) $item->current_stock < $quantity) {
                return false;
            }

            $unitCost = (float) $item->unit_cost;

            $workOrder->parts()->create([
                'inventory_item_id' => $item->id,
                'quantity' => $quantity,
                'unit_cost' => $unitCost,
                'total_cost' => $quantity * $unitCost,
                'warehouse_id' => $item->warehouse_id,
                'issued_by' => $request->user()->id,
                'issued_at' => now(),
            ]);

            $item->decrement('current_stock', $quantity);

            StockMovement::create([
                'inventory_item_id' => $item->id,
                'warehouse_id' => $item->warehouse_id,
                'type' => 'issue',
                'quantity' => -$quantity,
                'unit_cost' => $unitCost,
                'reference_type' => WorkOrder::class,
                'reference_id' => $workOrder->id,
                'notes' => 'Issued to '.$workOrder->number,
                'moved_by' => $request->user()->id,
                'moved_at' => now(),
            ]);

            $workOrder->recalculateCosts();

            return true;
        });

        if (! $issued) {
            return back()->with('error', 'Insufficient stock for the requested part quantity.');
        }

        return back()->with('success', 'Part issued to work order.');
    }

    public function uploadAttachment(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        $request->validate([
            'file' => ['required', 'file', 'max:10240'],
        ]);

        $file = $request->file('file');
        $path = $file->store('work-orders/'.$workOrder->id, 'public');

        $workOrder->attachments()->create([
            'file_path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'mime_type' => $file->getClientMimeType(),
            'uploaded_by' => $request->user()->id,
        ]);

        return back()->with('success', 'Attachment uploaded.');
    }

    public function deleteAttachment(Request $request, WorkOrder $workOrder, WorkOrderAttachment $attachment): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($attachment->work_order_id === $workOrder->id, 404);
        abort_unless($request->user()->can('work_orders.update'), 403);
        $this->ensureMutable($workOrder);

        Storage::disk('public')->delete($attachment->file_path);
        $attachment->delete();

        return back()->with('success', 'Attachment removed.');
    }

    public function destroy(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        abort_unless($request->user()->can('work_orders.delete'), 403);
        $this->ensureMutable($workOrder);

        $workOrder->delete();

        return redirect()->route('work-orders.index')->with('success', 'Work order deleted.');
    }

    private function startWorkOrder(Request $request, WorkOrder $workOrder, Lookup $newStatus, ?string $notes): RedirectResponse
    {
        DB::transaction(function () use ($request, $workOrder, $newStatus, $notes) {
            $locked = WorkOrder::whereKey($workOrder->id)->lockForUpdate()->firstOrFail();
            if ($locked->statusCode() !== 'OPEN') {
                throw ValidationException::withMessages(['status_id' => 'Only an Open work order can be started.']);
            }

            $oldStatus = $locked->status_id;
            $locked->update([
                'status_id' => $newStatus->id,
                'actual_start' => $locked->actual_start ?? now(),
                'updated_by' => $request->user()->id,
            ]);

            $locked->statusHistory()->create([
                'from_status_id' => $oldStatus,
                'to_status_id' => $newStatus->id,
                'changed_by' => $request->user()->id,
                'notes' => $notes ?: 'Work started',
            ]);
        });

        return back()->with('success', 'Work order moved to In progress.');
    }

    private function closeWorkOrder(Request $request, WorkOrder $workOrder, Lookup $closedStatus, ?string $notes): RedirectResponse
    {
        DB::transaction(function () use ($request, $workOrder, $closedStatus, $notes) {
            $locked = WorkOrder::whereKey($workOrder->id)->lockForUpdate()->firstOrFail();
            $currentCode = $locked->statusCode();

            if ($currentCode === 'CLOSED') {
                return;
            }

            if ($currentCode !== 'SUBMITTED') {
                throw ValidationException::withMessages(['status_id' => 'Only a Submitted work order can be closed.']);
            }

            $plan = $locked->maintenance_plan_id
                ? MaintenancePlan::whereKey($locked->maintenance_plan_id)->lockForUpdate()->first()
                : null;

            if ($locked->actual_end === null || $locked->actual_hours === null || blank($locked->completion_notes)) {
                throw ValidationException::withMessages([
                    'actual_end' => 'Closure requires actual completion date, actual hours and completion notes from the submitted work order.',
                ]);
            }

            if ($plan !== null && $plan->usesMeter() && $locked->actual_meter === null) {
                throw ValidationException::withMessages([
                    'actual_meter' => 'Closure of a running-hour or dual plan requires the actual completion meter reading.',
                ]);
            }

            $oldStatus = $locked->status_id;
            $now = now();
            $locked->update([
                'status_id' => $closedStatus->id,
                'approval_status' => 'approved',
                'approved_by' => $request->user()->id,
                'approved_at' => $now,
                'closed_by' => $request->user()->id,
                'closed_at' => $now,
                'active_plan_key' => null,
                'updated_by' => $request->user()->id,
            ]);

            if ($plan !== null) {
                $updates = [
                    'last_done_at' => $locked->actual_end,
                    'updated_by' => $request->user()->id,
                ];

                if ($plan->usesMeter()) {
                    $updates['last_meter'] = $locked->actual_meter;
                }

                $plan->update($updates);
            }

            $locked->statusHistory()->create([
                'from_status_id' => $oldStatus,
                'to_status_id' => $closedStatus->id,
                'changed_by' => $request->user()->id,
                'notes' => 'Closed using actual completion details'.($plan ? '; baseline updated for '.$plan->code : '').($notes ? ' | '.$notes : ''),
            ]);
        });

        return back()->with('success', 'Work order closed. Maintenance plan baseline updated from actual completion details.');
    }

    private function ensureMutable(WorkOrder $workOrder): void
    {
        if ($workOrder->statusCode() === 'CLOSED') {
            abort(409, 'Closed work orders are retained as immutable history and cannot be modified.');
        }
    }

    private function ensureCanView(Request $request, WorkOrder $workOrder): void
    {
        $user = $request->user();
        if ($this->canSeeAllWorkOrders($user)) {
            return;
        }

        abort_unless(
            $workOrder->assigned_to === $user->id || $workOrder->supervisor_id === $user->id,
            403
        );
    }

    private function canSeeAllWorkOrders(User $user): bool
    {
        return $user->can('work_orders.assign') || $user->hasRole('Viewer');
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'asset_id' => ['nullable', 'exists:assets,id'],
            'maintenance_plan_id' => ['nullable', 'exists:maintenance_plans,id'],
            'type_id' => ['nullable', 'exists:lookups,id'],
            'priority_id' => ['nullable', 'exists:lookups,id'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'supervisor_id' => ['nullable', 'exists:users,id'],
            'requested_by' => ['nullable', 'exists:users,id'],
            'scheduled_start' => ['nullable', 'date'],
            'scheduled_end' => ['nullable', 'date', 'after_or_equal:scheduled_start'],
            'downtime_minutes' => ['nullable', 'integer', 'min:0'],
            'tasks' => ['nullable', 'array'],
            'tasks.*.description' => ['nullable', 'string', 'max:500'],
        ]);
    }

    private function options(): array
    {
        return [
            'statuses' => Lookup::options('work_order_status'),
            'priorities' => Lookup::options('priority'),
            'types' => Lookup::options('work_order_type'),
            'trades' => Lookup::options('trade'),
        ];
    }

    private function userOptions(): array
    {
        return User::active()->with('roles:id,name')->orderBy('name')
            ->get(['id', 'name', 'email'])
            ->map(fn (User $user) => [
                'value' => $user->id,
                'label' => $user->name,
                'roles' => $user->roles->pluck('name'),
            ])
            ->all();
    }
}
