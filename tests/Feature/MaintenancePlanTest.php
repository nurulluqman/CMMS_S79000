<?php

namespace Tests\Feature;

use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\User;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MaintenancePlanTest extends TestCase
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

    public function test_plan_can_be_created_and_generates_a_work_order(): void
    {
        $admin = $this->admin();

        $this->actingAs($admin)->post('/pm-plans', [
            'asset_id' => 1,
            'code' => 'PM-TEST-01',
            'name' => 'Test monthly crane inspection',
            'frequency_type' => 'calendar',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'next_due_at' => now()->subDay()->toDateTimeString(),
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id'),
            'estimated_hours' => 2,
            'instructions' => 'Test instructions',
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $plan = MaintenancePlan::where('code', 'PM-TEST-01')->firstOrFail();
        $this->assertTrue($plan->isDue());

        $this->actingAs($admin)->post("/pm-plans/{$plan->id}/generate")
            ->assertSessionHasNoErrors();

        $workOrder = WorkOrder::where('maintenance_plan_id', $plan->id)->firstOrFail();
        $this->assertSame('PREVENTIVE', $workOrder->type->code);
        $this->assertSame('APPROVED', $workOrder->status->code);
        $this->assertNotNull($plan->fresh()->last_done_at);
        $this->assertTrue($plan->fresh()->next_due_at->isFuture());

        $this->actingAs($admin)->post("/pm-plans/{$plan->id}/generate")
            ->assertSessionHas('error');
    }

    public function test_plan_can_be_updated_and_deleted(): void
    {
        $admin = $this->admin();
        $plan = MaintenancePlan::firstOrFail();

        $this->actingAs($admin)->put("/pm-plans/{$plan->id}", [
            'asset_id' => $plan->asset_id,
            'code' => $plan->code,
            'name' => 'Updated plan name',
            'frequency_type' => 'calendar',
            'interval_value' => 60,
            'interval_unit' => 'days',
            'priority_id' => $plan->priority_id,
            'estimated_hours' => 3,
            'is_active' => true,
        ])->assertSessionHasNoErrors();

        $this->assertSame('Updated plan name', $plan->fresh()->name);

        $this->actingAs($admin)->delete("/pm-plans/{$plan->id}")
            ->assertSessionHasNoErrors();

        $this->assertSoftDeleted($plan);
    }
}
