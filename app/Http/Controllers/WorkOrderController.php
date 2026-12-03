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
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WorkOrderController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();

        $query = WorkOrder::query()
            ->with(['asset:id,code,name', 'status:id,name,code', 'priority:id,name,code', 'type:id,name,code', 'assignee:id,name', 'supervisor:id,name'])
            ->when(! $user->can('work_orders.assign'), function ($q) use ($user) {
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

        $tasks = $validated['tasks'] ?? [];
        unset($validated['tasks']);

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

        $validated = $this->validated($request);
        $validated['updated_by'] = $request->user()->id;
        unset($validated['tasks']);

        $oldStatus = $workOrder->status_id;
        $workOrder->update($validated);

        if ($oldStatus !== $workOrder->status_id) {
            $workOrder->statusHistory()->create([
                'from_status_id' => $oldStatus,
                'to_status_id' => $workOrder->status_id,
                'changed_by' => $request->user()->id,
                'notes' => 'Status changed from edit form',
            ]);
        }

        return redirect()->route('work-orders.show', $workOrder)->with('success', 'Work order updated successfully.');
    }

    public function updateStatus(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);

        $validated = $request->validate([
            'status_id' => ['required', 'exists:lookups,id'],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $newStatus = Lookup::findOrFail($validated['status_id']);
        $oldStatus = $workOrder->status_id;

        $updates = [
            'status_id' => $newStatus->id,
            'updated_by' => $request->user()->id,
        ];

        if ($newStatus->code === 'IN_PROGRESS' && ! $workOrder->actual_start) {
            $updates['actual_start'] = now();
        }

        if (in_array($newStatus->code, ['COMPLETED', 'CLOSED'], true)) {
            $updates['actual_end'] = $workOrder->actual_end ?? now();
            $updates['closed_at'] = $workOrder->closed_at ?? now();
            $updates['closed_by'] = $workOrder->closed_by ?? $request->user()->id;
        }

        if (in_array($newStatus->code, ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'IN_PROGRESS', 'ON_HOLD'], true)) {
            $updates['actual_end'] = null;
            $updates['closed_at'] = null;
            $updates['closed_by'] = null;
        }

        $workOrder->update($updates);

        $workOrder->statusHistory()->create([
            'from_status_id' => $oldStatus,
            'to_status_id' => $newStatus->id,
            'changed_by' => $request->user()->id,
            'notes' => $validated['notes'] ?? null,
        ]);

        return back()->with('success', 'Work order status updated.');
    }

    public function approve(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        abort_unless($request->user()->can('work_orders.approve'), 403);

        $approvedStatus = Lookup::where('type', 'work_order_status')->where('code', 'APPROVED')->first();
        $oldStatus = $workOrder->status_id;

        $workOrder->update([
            'approval_status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'status_id' => $approvedStatus?->id ?? $workOrder->status_id,
            'updated_by' => $request->user()->id,
        ]);

        $workOrder->statusHistory()->create([
            'from_status_id' => $oldStatus,
            'to_status_id' => $workOrder->status_id,
            'changed_by' => $request->user()->id,
            'notes' => 'Work order approved',
        ]);

        return back()->with('success', 'Work order approved.');
    }

    public function addTask(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);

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

        $validated = $request->validate([
            'inventory_item_id' => ['required', 'exists:inventory_items,id'],
            'quantity' => ['required', 'numeric', 'min:0.01'],
        ]);

        $item = InventoryItem::findOrFail($validated['inventory_item_id']);

        if ((float) $item->current_stock < (float) $validated['quantity']) {
            return back()->with('error', 'Insufficient stock for '.$item->name.'.');
        }

        DB::transaction(function () use ($request, $workOrder, $item, $validated) {
            $quantity = (float) $validated['quantity'];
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
                'quantity' => $quantity,
                'unit_cost' => $unitCost,
                'reference_type' => WorkOrder::class,
                'reference_id' => $workOrder->id,
                'notes' => 'Issued to '.$workOrder->number,
                'moved_by' => $request->user()->id,
                'moved_at' => now(),
            ]);

            $workOrder->recalculateCosts();
        });

        return back()->with('success', 'Part issued to work order.');
    }

    public function uploadAttachment(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        $this->ensureCanView($request, $workOrder);
        abort_unless($request->user()->can('work_orders.update'), 403);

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

        Storage::disk('public')->delete($attachment->file_path);
        $attachment->delete();

        return back()->with('success', 'Attachment removed.');
    }

    public function destroy(Request $request, WorkOrder $workOrder): RedirectResponse
    {
        abort_unless($request->user()->can('work_orders.delete'), 403);

        $workOrder->delete();

        return redirect()->route('work-orders.index')->with('success', 'Work order deleted.');
    }

    private function ensureCanView(Request $request, WorkOrder $workOrder): void
    {
        $user = $request->user();
        if ($user->can('work_orders.assign')) {
            return;
        }

        abort_unless(
            $workOrder->assigned_to === $user->id || $workOrder->supervisor_id === $user->id,
            403
        );
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'asset_id' => ['nullable', 'exists:assets,id'],
            'maintenance_plan_id' => ['nullable', 'exists:maintenance_plans,id'],
            'type_id' => ['nullable', 'exists:lookups,id'],
            'status_id' => ['nullable', 'exists:lookups,id'],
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
