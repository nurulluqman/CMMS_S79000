<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\InventoryItem;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\MaintenanceRequest;
use App\Models\StockMovement;
use App\Models\User;
use App\Models\WorkOrder;
use App\Models\WorkOrderPart;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class WorkOrderLifecycleTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function chief(): User
    {
        return User::where('email', 'admin@aab.test')->firstOrFail();
    }

    private function technician(): User
    {
        return User::where('email', 'user@aab.test')->firstOrFail();
    }

    private function viewer(): User
    {
        return User::where('email', 'viewer@aab.test')->firstOrFail();
    }

    private function statusId(string $code): int
    {
        return (int) Lookup::where('type', 'work_order_status')->where('code', $code)->value('id');
    }

    private function createLifecyclePlan(): MaintenancePlan
    {
        return MaintenancePlan::create([
            'asset_id' => Asset::where('code', 'AST-009')->firstOrFail()->id,
            'code' => 'PM-LIFE-01',
            'name' => 'Lifecycle test calendar plan',
            'frequency_type' => 'calendar',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-11-01 00:00:00', 'Asia/Kuala_Lumpur'),
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id'),
            'estimated_hours' => 2,
            'instructions' => 'Lifecycle test instructions',
            'source_label' => 'Feature test fixture',
            'is_active' => true,
        ]);
    }

    public function test_full_lifecycle_and_baseline_update_only_at_closure(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-20 08:00:00', 'Asia/Kuala_Lumpur'));

        $chief = $this->chief();
        $tech = $this->technician();
        $plan = $this->createLifecyclePlan();
        $originalLastDone = $plan->last_done_at?->toDateTimeString();
        $originalNextDue = $plan->next_due_at?->toDateString();

        $this->actingAs($chief)->post('/work-orders', [
            'title' => 'Lifecycle test work order',
            'asset_id' => $plan->asset_id,
            'maintenance_plan_id' => $plan->id,
            'type_id' => Lookup::where('type', 'work_order_type')->where('code', 'PREVENTIVE')->value('id'),
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id'),
            'assigned_to' => $tech->id,
            'supervisor_id' => $chief->id,
        ])->assertSessionHasNoErrors();

        $workOrder = WorkOrder::where('maintenance_plan_id', $plan->id)->firstOrFail();
        $this->assertSame('OPEN', $workOrder->status->code);
        $this->assertSame($plan->id, $workOrder->active_plan_key);

        // TC14: Open cannot jump directly to Closed.
        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('CLOSED'),
        ])->assertSessionHasErrors('status_id');
        $this->assertSame('OPEN', $workOrder->fresh()->status->code);
        $this->assertSame($originalLastDone, $plan->fresh()->last_done_at?->toDateTimeString());

        // Open -> In progress, by assigned Technician.
        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('IN_PROGRESS'),
        ])->assertSessionHasNoErrors();
        $workOrder->refresh();
        $this->assertSame('IN_PROGRESS', $workOrder->status->code);
        $this->assertNotNull($workOrder->actual_start);

        // TC15: submission without actual completion details is rejected.
        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
        ])->assertSessionHasErrors(['actual_end', 'actual_hours', 'completion_notes']);
        $this->assertSame('IN_PROGRESS', $workOrder->fresh()->status->code);

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
            'actual_end' => '2026-12-20 09:30:00',
            'actual_hours' => 2.5,
            'completion_notes' => 'Initial submission with evidence note.',
        ])->assertSessionHasNoErrors();
        $workOrder->refresh();
        $this->assertSame('SUBMITTED', $workOrder->status->code);
        $this->assertNotNull($workOrder->submitted_at);
        $this->assertSame($originalLastDone, $plan->fresh()->last_done_at?->toDateTimeString());
        $this->assertSame($originalNextDue, $plan->fresh()->next_due_at?->toDateString());

        // TC12: Technician cannot close.
        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('CLOSED'),
        ])->assertForbidden();
        $this->assertSame('SUBMITTED', $workOrder->fresh()->status->code);

        // TC13: return requires a reason and preserves the submitted evidence.
        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('IN_PROGRESS'),
        ])->assertSessionHasErrors('return_reason');

        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('IN_PROGRESS'),
            'return_reason' => 'Please attach the final pressure reading.',
        ])->assertSessionHasNoErrors();
        $workOrder->refresh();
        $this->assertSame('IN_PROGRESS', $workOrder->status->code);
        $this->assertSame('Please attach the final pressure reading.', $workOrder->return_reason);
        $this->assertNotNull($workOrder->actual_end);
        $this->assertNotNull($workOrder->actual_hours);
        $this->assertSame($originalLastDone, $plan->fresh()->last_done_at?->toDateTimeString());

        $this->assertDatabaseHas('work_order_status_history', [
            'work_order_id' => $workOrder->id,
            'notes' => 'Returned to In progress: Please attach the final pressure reading.',
        ]);

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
            'actual_end' => '2026-12-20 09:30:00',
            'actual_hours' => 2.5,
            'completion_notes' => 'Resubmitted with final pressure reading.',
        ])->assertSessionHasNoErrors();
        $this->assertSame('SUBMITTED', $workOrder->fresh()->status->code);

        // TC10: only Chief Engineer closure updates baseline, from actual_end.
        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('CLOSED'),
            'notes' => 'Verified and closed',
        ])->assertSessionHasNoErrors();
        $workOrder->refresh();
        $plan->refresh();

        $this->assertSame('CLOSED', $workOrder->status->code);
        $this->assertNull($workOrder->active_plan_key);
        $this->assertSame($chief->id, $workOrder->closed_by);
        $this->assertSame('2026-12-20', $plan->last_done_at?->toDateString());
        $this->assertSame('2027-01-19', $plan->next_due_at?->toDateString());

        $baselineAfterFirstClose = $plan->last_done_at?->toDateTimeString();

        // Repeated close is idempotent and does not move the baseline again.
        Carbon::setTestNow(Carbon::parse('2026-12-21 09:00:00', 'Asia/Kuala_Lumpur'));
        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('CLOSED'),
        ])->assertSessionHas('success');
        $this->assertSame($baselineAfterFirstClose, $plan->fresh()->last_done_at?->toDateTimeString());
        $this->assertSame('2027-01-19', $plan->fresh()->next_due_at?->toDateString());
    }

    public function test_tc10_dual_plan_closure_uses_actual_completion_date_and_meter_and_repeat_close_is_idempotent(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-11-04 08:00:00', 'Asia/Kuala_Lumpur'));

        $chief = $this->chief();
        $tech = $this->technician();
        $asset = Asset::where('code', 'AST-009')->firstOrFail();
        $asset->update(['current_meter' => 1500]);
        $plan = MaintenancePlan::create([
            'asset_id' => $asset->id,
            'code' => 'PM-TC10-01',
            'name' => 'TC10 dual-trigger closure plan',
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-10-01 00:00:00', 'Asia/Kuala_Lumpur'),
            'last_meter' => 1200,
            'meter_interval_hours' => 250,
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id'),
            'estimated_hours' => 4,
            'instructions' => 'TC10 test instructions',
            'source_label' => 'Feature test fixture',
            'is_active' => true,
        ]);

        $this->actingAs($chief)->post('/work-orders', [
            'title' => 'TC10 work order',
            'asset_id' => $plan->asset_id,
            'maintenance_plan_id' => $plan->id,
            'type_id' => Lookup::where('type', 'work_order_type')->where('code', 'PREVENTIVE')->value('id'),
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id'),
            'assigned_to' => $tech->id,
            'supervisor_id' => $chief->id,
        ])->assertSessionHasNoErrors();

        $workOrder = WorkOrder::where('maintenance_plan_id', $plan->id)->firstOrFail();

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('IN_PROGRESS'),
        ])->assertSessionHasNoErrors();

        Carbon::setTestNow(Carbon::parse('2026-11-06 09:00:00', 'Asia/Kuala_Lumpur'));
        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
            'actual_end' => '2026-11-05 15:30:00',
            'actual_hours' => 4,
            'actual_meter' => 1500,
            'completion_notes' => 'Completed on 5 November at 1500 hours; filters replaced.',
        ])->assertSessionHasNoErrors();

        // Submission must not move either baseline.
        $plan->refresh();
        $this->assertEquals('2026-10-01', $plan->last_done_at?->toDateString());
        $this->assertSame(1200.0, (float) $plan->last_meter);
        $this->assertSame('2026-10-31', $plan->next_due_at?->toDateString());

        Carbon::setTestNow(Carbon::parse('2026-11-07 10:00:00', 'Asia/Kuala_Lumpur'));
        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('CLOSED'),
        ])->assertSessionHasNoErrors();

        $plan->refresh();
        $this->assertSame('2026-11-05', $plan->last_done_at?->toDateString());
        $this->assertSame(1500.0, (float) $plan->last_meter);
        $this->assertSame('2026-12-05', $plan->next_due_at?->toDateString());
        $this->assertSame(1750.0, $plan->dueState()['meter_threshold']);

        // Repeating closure on a later date must not advance baseline again.
        Carbon::setTestNow(Carbon::parse('2026-11-10 10:00:00', 'Asia/Kuala_Lumpur'));
        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('CLOSED'),
        ])->assertSessionHas('success');

        $plan->refresh();
        $this->assertSame('2026-11-05', $plan->last_done_at?->toDateString());
        $this->assertSame(1500.0, (float) $plan->last_meter);
        $this->assertSame('2026-12-05', $plan->next_due_at?->toDateString());
        $this->assertSame('CLOSED', $workOrder->fresh()->status->code);
    }

    public function test_approved_maintenance_request_creates_open_work_order_with_history(): void
    {
        $chief = $this->chief();
        $maintenanceRequest = MaintenanceRequest::where('status', 'pending')->firstOrFail();

        $this->actingAs($chief)
            ->post("/maintenance-requests/{$maintenanceRequest->id}/approve")
            ->assertRedirect();

        $maintenanceRequest->refresh();
        $this->assertSame('converted', $maintenanceRequest->status);
        $this->assertNotNull($maintenanceRequest->work_order_id);

        $workOrder = WorkOrder::findOrFail($maintenanceRequest->work_order_id);
        $this->assertSame('OPEN', $workOrder->status->code);
        $this->assertSame('pending', $workOrder->approval_status);
        $this->assertSame($maintenanceRequest->id, $workOrder->request_id);
        $this->assertTrue($workOrder->statusHistory()->where('notes', 'like', 'Created from maintenance request%')->exists());

        $this->actingAs($chief)
            ->post("/maintenance-requests/{$maintenanceRequest->id}/approve")
            ->assertSessionHas('error');
    }

    public function test_viewer_cannot_change_work_order_through_direct_requests(): void
    {
        $viewer = $this->viewer();
        $workOrder = WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'OPEN'))->firstOrFail();
        $originalStatus = $workOrder->status_id;

        $this->actingAs($viewer)->get('/work-orders')->assertOk();

        $this->actingAs($viewer)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('IN_PROGRESS'),
        ])->assertForbidden();

        $this->actingAs($viewer)->put("/work-orders/{$workOrder->id}", [
            'title' => 'Viewer should not be able to edit',
        ])->assertForbidden();

        $this->actingAs($viewer)->get("/work-orders/{$workOrder->id}")->assertOk();
        $this->assertSame($originalStatus, $workOrder->fresh()->status_id);
        $this->assertNotSame('Viewer should not be able to edit', $workOrder->fresh()->title);
    }

    public function test_duplicate_active_work_order_for_same_plan_is_blocked(): void
    {
        $chief = $this->chief();
        $plan = MaintenancePlan::where('code', 'PM-HR-03')->firstOrFail();
        $before = WorkOrder::where('maintenance_plan_id', $plan->id)->count();

        $this->actingAs($chief)->post("/pm-plans/{$plan->id}/generate")
            ->assertSessionHasNoErrors();
        $this->assertSame($before + 1, WorkOrder::where('maintenance_plan_id', $plan->id)->count());
        $first = WorkOrder::where('maintenance_plan_id', $plan->id)->firstOrFail();
        $this->assertSame('OPEN', $first->status->code);
        $this->assertSame($plan->id, $first->active_plan_key);

        $this->actingAs($chief)->post("/pm-plans/{$plan->id}/generate")
            ->assertSessionHas('error');
        $this->assertSame($before + 1, WorkOrder::where('maintenance_plan_id', $plan->id)->count());

        $this->actingAs($chief)->post('/work-orders', [
            'title' => 'Duplicate direct work order',
            'asset_id' => $plan->asset_id,
            'maintenance_plan_id' => $plan->id,
        ])->assertSessionHasErrors('maintenance_plan_id');

        $this->assertSame($before + 1, WorkOrder::where('maintenance_plan_id', $plan->id)->count());
        $this->assertSame(1, WorkOrder::where('active_plan_key', $plan->id)->count());
    }

    public function test_submitting_meter_plan_requires_valid_meter_reading(): void
    {
        $tech = $this->technician();
        $workOrder = WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'IN_PROGRESS'))
            ->whereHas('maintenancePlan', fn ($q) => $q->where('code', 'PM-HR-02'))
            ->firstOrFail();
        $plan = $workOrder->maintenancePlan;

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
            'actual_end' => now()->toDateTimeString(),
            'actual_hours' => 3,
            'completion_notes' => 'Service completed with filter change.',
        ])->assertSessionHasErrors('actual_meter');

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
            'actual_end' => now()->toDateTimeString(),
            'actual_hours' => 3,
            'actual_meter' => (float) $plan->last_meter - 10,
            'completion_notes' => 'Service completed with filter change.',
        ])->assertSessionHasErrors('actual_meter');

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/status", [
            'status_id' => $this->statusId('SUBMITTED'),
            'actual_end' => now()->toDateTimeString(),
            'actual_hours' => 3,
            'actual_meter' => 8760,
            'completion_notes' => 'Service completed with filter change.',
        ])->assertSessionHasNoErrors();

        $this->assertSame('SUBMITTED', $workOrder->fresh()->status->code);
        $this->assertSame(8760.0, (float) $workOrder->fresh()->actual_meter);
    }

    public function test_part_issue_stock_is_atomic_and_uses_signed_movement(): void
    {
        $tech = $this->technician();
        $workOrder = WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'OPEN'))
            ->where('assigned_to', $tech->id)
            ->firstOrFail();
        $item = InventoryItem::where('sku', 'SP-005')->firstOrFail();
        $startingStock = (float) $item->current_stock;
        $startingMovements = StockMovement::count();
        $startingParts = WorkOrderPart::count();

        $this->assertSame(2.0, $startingStock);

        // TC16: request 3 when only 2 are available -> rejected, no partial write.
        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/parts", [
            'inventory_item_id' => $item->id,
            'quantity' => 3,
        ])->assertSessionHas('error');

        $this->assertSame(2.0, (float) $item->fresh()->current_stock);
        $this->assertSame($startingMovements, StockMovement::count());
        $this->assertSame($startingParts, WorkOrderPart::count());

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/parts", [
            'inventory_item_id' => $item->id,
            'quantity' => 1,
        ])->assertSessionHasNoErrors();

        $this->assertSame(1.0, (float) $item->fresh()->current_stock);
        $this->assertDatabaseHas('stock_movements', [
            'inventory_item_id' => $item->id,
            'type' => 'issue',
            'quantity' => -1,
            'reference_type' => WorkOrder::class,
            'reference_id' => $workOrder->id,
        ]);
    }

    public function test_closed_work_order_is_immutable_through_direct_mutation_requests(): void
    {
        Storage::fake('public');

        $chief = $this->chief();
        $workOrder = WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'CLOSED'))
            ->orderBy('id')
            ->firstOrFail();
        $originalTitle = $workOrder->title;
        $task = $workOrder->tasks()->create([
            'sequence' => (int) $workOrder->tasks()->max('sequence') + 1,
            'description' => 'Original closed task',
        ]);
        $attachment = $workOrder->attachments()->create([
            'file_path' => 'work-orders/'.$workOrder->id.'/original.pdf',
            'file_name' => 'original.pdf',
            'mime_type' => 'application/pdf',
            'uploaded_by' => $chief->id,
        ]);
        $item = InventoryItem::where('sku', 'SP-001')->firstOrFail();
        $startingStock = (float) $item->current_stock;
        $startingMovements = StockMovement::count();
        $startingParts = WorkOrderPart::count();
        $startingLabor = $workOrder->labor()->count();
        $startingTasks = $workOrder->tasks()->count();
        $startingAttachments = $workOrder->attachments()->count();

        $this->actingAs($chief)->put("/work-orders/{$workOrder->id}", [
            'title' => 'Tampered closed work order',
        ])->assertStatus(409);

        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/tasks", [
            'description' => 'Injected task',
        ])->assertStatus(409);

        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/tasks/{$task->id}/toggle")
            ->assertStatus(409);

        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/labor", [
            'user_id' => $chief->id,
            'hours' => 1,
            'hourly_rate' => 100,
            'work_date' => now()->toDateString(),
            'notes' => 'Injected labour',
        ])->assertStatus(409);

        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/parts", [
            'inventory_item_id' => $item->id,
            'quantity' => 1,
        ])->assertStatus(409);

        $this->actingAs($chief)->post("/work-orders/{$workOrder->id}/attachments", [
            'file' => UploadedFile::fake()->create('tamper.pdf', 10, 'application/pdf'),
        ])->assertStatus(409);

        $this->actingAs($chief)->delete("/work-orders/{$workOrder->id}/attachments/{$attachment->id}")
            ->assertStatus(409);

        $this->actingAs($chief)->delete("/work-orders/{$workOrder->id}")->assertStatus(409);

        $fresh = $workOrder->fresh();
        $this->assertNotNull($fresh);
        $this->assertSame('CLOSED', $fresh->statusCode());
        $this->assertSame($originalTitle, $fresh->title);
        $this->assertSame($startingTasks, $fresh->tasks()->count());
        $this->assertFalse($task->fresh()->is_completed);
        $this->assertSame($startingLabor, $fresh->labor()->count());
        $this->assertSame($startingParts, WorkOrderPart::count());
        $this->assertSame($startingAttachments, $fresh->attachments()->count());
        $this->assertSame($startingStock, (float) $item->fresh()->current_stock);
        $this->assertSame($startingMovements, StockMovement::count());
        $this->assertDatabaseHas('work_orders', ['id' => $fresh->id, 'deleted_at' => null]);
    }

    public function test_assigned_technician_cannot_mutate_closed_work_order(): void
    {
        $tech = $this->technician();
        $workOrder = WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'CLOSED'))
            ->where('assigned_to', $tech->id)
            ->firstOrFail();
        $originalTitle = $workOrder->title;
        $task = $workOrder->tasks()->create([
            'sequence' => (int) $workOrder->tasks()->max('sequence') + 1,
            'description' => 'Original closed technician task',
        ]);

        $this->actingAs($tech)->put("/work-orders/{$workOrder->id}", [
            'title' => 'Technician tampered closed work order',
        ])->assertStatus(409);

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/tasks", [
            'description' => 'Technician injected task',
        ])->assertStatus(409);

        $this->actingAs($tech)->post("/work-orders/{$workOrder->id}/tasks/{$task->id}/toggle")
            ->assertStatus(409);

        $this->assertSame($originalTitle, $workOrder->fresh()->title);
        $this->assertFalse($task->fresh()->is_completed);
        $this->assertDatabaseMissing('work_order_tasks', [
            'work_order_id' => $workOrder->id,
            'description' => 'Technician injected task',
        ]);
    }

    public function test_viewer_is_forbidden_from_mutating_closed_work_order(): void
    {
        $viewer = $this->viewer();
        $workOrder = WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'CLOSED'))
            ->firstOrFail();

        $this->actingAs($viewer)->put("/work-orders/{$workOrder->id}", [
            'title' => 'Viewer tampered closed work order',
        ])->assertForbidden();

        $this->actingAs($viewer)->delete("/work-orders/{$workOrder->id}")->assertForbidden();

        $this->assertDatabaseHas('work_orders', ['id' => $workOrder->id, 'deleted_at' => null]);
    }

    public function test_meter_reading_decrease_is_rejected_without_explicit_correction(): void
    {
        $chief = $this->chief();
        $asset = Asset::where('code', 'AST-005')->firstOrFail();
        $startingMeter = (float) $asset->current_meter;

        $this->actingAs($chief)->post("/assets/{$asset->id}/meters", [
            'reading' => $startingMeter - 100,
            'reading_date' => now()->toDateString(),
            'notes' => 'Unexplained decrease',
        ])->assertSessionHasErrors('reading');

        $this->assertSame($startingMeter, (float) $asset->fresh()->current_meter);
        $this->assertDatabaseMissing('asset_meters', [
            'asset_id' => $asset->id,
            'reading' => $startingMeter - 100,
        ]);
    }
}
