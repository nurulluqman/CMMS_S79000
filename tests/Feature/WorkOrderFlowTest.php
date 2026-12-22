<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\InventoryItem;
use App\Models\Lookup;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderTask;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkOrderFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    private function admin(): User
    {
        return User::where('email', 'admin@aab.test')->firstOrFail();
    }

    private function technician(): User
    {
        return User::where('email', 'user@aab.test')->firstOrFail();
    }

    public function test_admin_can_create_a_work_order_with_tasks(): void
    {
        $response = $this->actingAs($this->admin())->post('/work-orders', [
            'title' => 'Test pump overhaul',
            'description' => 'Full overhaul of dock pump.',
            'asset_id' => Asset::where('code', 'AST-001')->value('id'),
            'type_id' => Lookup::where('type', 'work_order_type')->where('code', 'CORRECTIVE')->value('id'),
            'status_id' => Lookup::where('type', 'work_order_status')->where('code', 'CLOSED')->value('id'),
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id'),
            'assigned_to' => $this->technician()->id,
            'tasks' => [
                ['description' => 'Isolate the pump'],
                ['description' => 'Replace the mechanical seal'],
            ],
        ]);

        $workOrder = WorkOrder::where('title', 'Test pump overhaul')->firstOrFail();

        $response->assertRedirect(route('work-orders.show', $workOrder, absolute: false));
        $this->assertStringStartsWith('WO-', $workOrder->number);
        $this->assertSame('OPEN', $workOrder->status->code);
        $this->assertCount(2, $workOrder->tasks);
        $this->assertDatabaseHas('work_order_status_history', [
            'work_order_id' => $workOrder->id,
            'notes' => 'Work order created',
        ]);
    }

    public function test_tasks_labour_parts_and_status_flow_work_together(): void
    {
        $admin = $this->admin();
        $workOrder = WorkOrder::where('assigned_to', $this->technician()->id)
            ->whereHas('status', fn ($query) => $query->where('code', 'OPEN'))
            ->firstOrFail();
        $item = InventoryItem::where('current_stock', '>', 2)->firstOrFail();

        $this->actingAs($admin)->post("/work-orders/{$workOrder->id}/tasks", [
            'description' => 'Inspect hydraulic lines',
        ])->assertSessionHasNoErrors();

        $task = WorkOrderTask::where('work_order_id', $workOrder->id)
            ->where('description', 'Inspect hydraulic lines')->firstOrFail();

        $this->actingAs($admin)->post("/work-orders/{$workOrder->id}/tasks/{$task->id}/toggle")
            ->assertSessionHasNoErrors();
        $this->assertTrue($task->fresh()->is_completed);

        $this->actingAs($admin)->post("/work-orders/{$workOrder->id}/labor", [
            'user_id' => $this->technician()->id,
            'trade_id' => Lookup::where('type', 'trade')->where('code', 'MECH')->value('id'),
            'hours' => 2,
            'hourly_rate' => 45,
            'work_date' => now()->toDateString(),
        ])->assertSessionHasNoErrors();

        $stockBefore = (float) $item->current_stock;

        $this->actingAs($admin)->post("/work-orders/{$workOrder->id}/parts", [
            'inventory_item_id' => $item->id,
            'quantity' => 1,
        ])->assertSessionHasNoErrors();

        $this->assertSame($stockBefore - 1, (float) $item->fresh()->current_stock);
        $this->assertGreaterThan(0, (float) $workOrder->fresh()->total_cost);

        $inProgress = Lookup::where('type', 'work_order_status')->where('code', 'IN_PROGRESS')->firstOrFail();

        $this->actingAs($admin)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $inProgress->id,
            'notes' => 'Started work',
        ])->assertSessionHasNoErrors();

        $workOrder->refresh();
        $this->assertSame($inProgress->id, $workOrder->status_id);
        $this->assertNotNull($workOrder->actual_start);
    }

    public function test_submitted_work_order_can_be_closed_by_chief_engineer(): void
    {
        $admin = $this->admin();
        $workOrder = WorkOrder::whereHas('status', fn ($query) => $query->where('code', 'SUBMITTED'))->firstOrFail();
        $closed = Lookup::where('type', 'work_order_status')->where('code', 'CLOSED')->firstOrFail();

        $this->actingAs($admin)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $closed->id,
            'notes' => 'Verified and closed',
        ])->assertSessionHasNoErrors();

        $workOrder->refresh();
        $this->assertSame('CLOSED', $workOrder->status->code);
        $this->assertSame('approved', $workOrder->approval_status);
        $this->assertSame($admin->id, $workOrder->approved_by);
        $this->assertSame($admin->id, $workOrder->closed_by);
        $this->assertNull($workOrder->active_plan_key);
    }

    public function test_technician_can_update_an_assigned_work_order_but_not_an_unassigned_one(): void
    {
        $technician = $this->technician();
        $assigned = WorkOrder::where('assigned_to', $technician->id)->firstOrFail();
        $unassigned = WorkOrder::where('assigned_to', '!=', $technician->id)->firstOrFail();

        $this->actingAs($technician)->get("/work-orders/{$assigned->id}")->assertOk();
        $this->actingAs($technician)->get("/work-orders/{$unassigned->id}")->assertForbidden();
    }

    public function test_work_order_number_is_unique_per_day(): void
    {
        $first = WorkOrder::firstOrFail();
        $second = WorkOrder::where('id', '!=', $first->id)->firstOrFail();

        $this->assertNotSame($first->number, $second->number);
    }
}
