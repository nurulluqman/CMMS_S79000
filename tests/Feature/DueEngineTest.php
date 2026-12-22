<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class DueEngineTest extends TestCase
{
    use RefreshDatabase;

    private int $sequence = 0;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
        Carbon::setTestNow(Carbon::parse('2026-06-15 12:00:00', 'Asia/Kuala_Lumpur'));
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function plan(array $attributes): MaintenancePlan
    {
        $this->sequence++;

        return MaintenancePlan::create(array_merge([
            'asset_id' => Asset::where('code', 'AST-009')->firstOrFail()->id,
            'code' => 'PM-TEST-'.$this->sequence,
            'name' => 'Due engine test plan '.$this->sequence,
            'frequency_type' => 'calendar',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-05-16 00:00:00', 'Asia/Kuala_Lumpur'),
            'priority_id' => Lookup::where('type', 'priority')->where('code', 'MEDIUM')->value('id'),
            'estimated_hours' => 2,
            'instructions' => 'Test instructions',
            'source_label' => 'Feature test fixture',
            'is_active' => true,
        ], $attributes));
    }

    public function test_tc01_tc02_tc03_calendar_boundary_before_on_and_after_due_date(): void
    {
        // Manual example: baseline 1 November 2026, interval 30 days,
        // therefore due date is 1 December 2026 in Asia/Kuala_Lumpur.
        $plan = $this->plan([
            'last_done_at' => Carbon::parse('2026-11-01 00:00:00', 'Asia/Kuala_Lumpur'),
        ]);

        $this->assertSame('2026-12-01', $plan->next_due_at?->toDateString());
        $this->assertSame('not_due', $plan->dueState(Carbon::parse('2026-11-30 12:00:00', 'Asia/Kuala_Lumpur'))['status']);
        $this->assertSame('due', $plan->dueState(Carbon::parse('2026-12-01 00:00:00', 'Asia/Kuala_Lumpur'))['status']);
        $this->assertSame('overdue', $plan->dueState(Carbon::parse('2026-12-02 12:00:00', 'Asia/Kuala_Lumpur'))['status']);

        Carbon::setTestNow(Carbon::parse('2026-11-30 12:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertFalse($plan->isDue());
        Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertTrue($plan->isDue());
        Carbon::setTestNow(Carbon::parse('2026-12-02 08:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertTrue($plan->isOverdue());
    }

    public function test_tc04_running_hour_boundary_1449_1450_and_1451(): void
    {
        // Manual example: baseline 1200 hours, interval 250 hours,
        // therefore threshold is 1450 hours.
        $asset = Asset::where('code', 'AST-009')->firstOrFail();
        $plan = $this->plan([
            'asset_id' => $asset->id,
            'frequency_type' => 'meter',
            'interval_value' => 250,
            'interval_unit' => 'hours',
            'last_done_at' => Carbon::parse('2026-03-01 00:00:00', 'Asia/Kuala_Lumpur'),
            'last_meter' => 1200,
        ]);

        $asset->update(['current_meter' => 1449]);
        $this->assertSame('not_due', $plan->fresh()->dueState()['status']);

        $asset->update(['current_meter' => 1450]);
        $dueState = $plan->fresh()->dueState();
        $this->assertSame('due', $dueState['status']);
        $this->assertSame(1450.0, $dueState['meter_threshold']);

        $asset->update(['current_meter' => 1451]);
        $this->assertSame('overdue', $plan->fresh()->dueState()['status']);
    }

    public function test_tc05_tc06_dual_plan_is_due_through_date_or_hours_but_not_double_counted(): void
    {
        $asset = Asset::where('code', 'AST-009')->firstOrFail();
        $plan = $this->plan([
            'asset_id' => $asset->id,
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-11-01 00:00:00', 'Asia/Kuala_Lumpur'),
            'last_meter' => 1200,
            'meter_interval_hours' => 250,
        ]);

        // TC05: date threshold reached on 1 December, hours still below 1450.
        $asset->update(['current_meter' => 1400]);
        $dateDue = $plan->fresh()->dueState(Carbon::parse('2026-12-01 12:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertSame('due', $dateDue['status']);
        $this->assertSame('due', $dateDue['triggers']['calendar']['state']);
        $this->assertSame('not_due', $dateDue['triggers']['meter']['state']);

        // TC06: hours threshold reached on 20 November, date before 1 December.
        $asset->update(['current_meter' => 1450]);
        $hoursDue = $plan->fresh()->dueState(Carbon::parse('2026-11-20 12:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertSame('due', $hoursDue['status']);
        $this->assertSame('not_due', $hoursDue['triggers']['calendar']['state']);
        $this->assertSame('due', $hoursDue['triggers']['meter']['state']);

        // Both triggers reached on 1 December must still return exactly one row/plan.
        $bothDue = $plan->fresh()->dueState(Carbon::parse('2026-12-01 12:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertSame('due', $bothDue['status']);
        Carbon::setTestNow(Carbon::parse('2026-12-01 12:00:00', 'Asia/Kuala_Lumpur'));
        $this->assertSame(1, MaintenancePlan::due()->where('code', $plan->code)->count());
    }

    public function test_dual_overdue_when_any_trigger_is_overdue(): void
    {
        $asset = Asset::where('code', 'AST-009')->firstOrFail();
        $asset->update(['current_meter' => 1100]);

        $calendarTriggerOverdue = $this->plan([
            'asset_id' => $asset->id,
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-05-15 00:00:00', 'Asia/Kuala_Lumpur'),
            'last_meter' => 1000,
            'meter_interval_hours' => 500,
        ]);
        $this->assertSame('overdue', $calendarTriggerOverdue->dueState()['status']);
        $this->assertSame('overdue', $calendarTriggerOverdue->dueState()['triggers']['calendar']['state']);
        $this->assertSame('not_due', $calendarTriggerOverdue->dueState()['triggers']['meter']['state']);

        $meterTriggerOverdue = $this->plan([
            'asset_id' => $asset->id,
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-05-17 00:00:00', 'Asia/Kuala_Lumpur'),
            'last_meter' => 1000,
            'meter_interval_hours' => 99,
        ]);
        $this->assertSame('overdue', $meterTriggerOverdue->dueState()['status']);
        $this->assertSame('not_due', $meterTriggerOverdue->dueState()['triggers']['calendar']['state']);
    }

    public function test_due_scope_excludes_not_due_and_incomplete_plans(): void
    {
        $asset = Asset::where('code', 'AST-009')->firstOrFail();
        $asset->update(['current_meter' => 1100]);

        $dueCalendar = $this->plan(['code' => 'SCOPE-CAL-DUE', 'last_done_at' => Carbon::parse('2026-05-16 00:00:00', 'Asia/Kuala_Lumpur')]);
        $notDueCalendar = $this->plan(['code' => 'SCOPE-CAL-NOT-DUE', 'last_done_at' => Carbon::parse('2026-05-17 00:00:00', 'Asia/Kuala_Lumpur')]);
        $dueMeter = $this->plan([
            'code' => 'SCOPE-HR-DUE',
            'frequency_type' => 'meter',
            'interval_value' => 100,
            'interval_unit' => 'hours',
            'last_meter' => 1000,
        ]);
        $notDueMeter = $this->plan([
            'code' => 'SCOPE-HR-NOT-DUE',
            'frequency_type' => 'meter',
            'interval_value' => 200,
            'interval_unit' => 'hours',
            'last_meter' => 1000,
        ]);

        $incompleteAsset = Asset::where('code', 'AST-010')->firstOrFail();
        $incompleteAsset->update(['current_meter' => null]);
        $incomplete = $this->plan([
            'code' => 'SCOPE-HR-INCOMPLETE',
            'asset_id' => $incompleteAsset->id,
            'frequency_type' => 'meter',
            'interval_value' => 100,
            'interval_unit' => 'hours',
            'last_meter' => 1000,
        ]);

        $codes = MaintenancePlan::due()->pluck('code')->all();

        $this->assertContains($dueCalendar->code, $codes);
        $this->assertContains($dueMeter->code, $codes);
        $this->assertNotContains($notDueCalendar->code, $codes);
        $this->assertNotContains($notDueMeter->code, $codes);
        $this->assertNotContains($incomplete->code, $codes);
    }

    public function test_missing_current_meter_reports_incomplete_and_preserves_calendar_due_trigger(): void
    {
        $asset = Asset::where('code', 'AST-010')->firstOrFail();
        $asset->update(['current_meter' => null]);

        $incomplete = $this->plan([
            'asset_id' => $asset->id,
            'frequency_type' => 'meter',
            'interval_value' => 250,
            'interval_unit' => 'hours',
            'last_meter' => 500,
        ]);
        $state = $incomplete->dueState();
        $this->assertSame('incomplete', $state['status']);
        $this->assertContains('Current meter reading missing', $state['warnings']);
        $this->assertFalse($state['due']);

        $dual = $this->plan([
            'asset_id' => $asset->id,
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'last_done_at' => Carbon::parse('2026-05-16 00:00:00', 'Asia/Kuala_Lumpur'),
            'last_meter' => 500,
            'meter_interval_hours' => 250,
        ]);
        $dualState = $dual->dueState();
        $this->assertSame('due', $dualState['status']);
        $this->assertSame('due', $dualState['triggers']['calendar']['state']);
        $this->assertSame('incomplete', $dualState['triggers']['meter']['state']);
        $this->assertContains('Current meter reading missing', $dualState['warnings']);
    }

    public function test_active_plan_creation_requires_applicable_baselines(): void
    {
        $chief = User::where('email', 'admin@aab.test')->firstOrFail();
        $asset = Asset::where('code', 'AST-009')->firstOrFail();
        $priority = Lookup::where('type', 'priority')->where('code', 'HIGH')->value('id');

        $base = [
            'asset_id' => $asset->id,
            'priority_id' => $priority,
            'estimated_hours' => 2,
            'is_active' => true,
        ];

        $this->actingAs($chief)->post('/pm-plans', array_merge($base, [
            'code' => 'PM-VALIDATE-CAL',
            'name' => 'Calendar without baseline',
            'frequency_type' => 'calendar',
            'interval_value' => 30,
            'interval_unit' => 'days',
        ]))->assertSessionHasErrors('last_done_at');

        $this->actingAs($chief)->post('/pm-plans', array_merge($base, [
            'code' => 'PM-VALIDATE-METER',
            'name' => 'Meter without baseline',
            'frequency_type' => 'meter',
            'interval_value' => 100,
            'interval_unit' => 'hours',
        ]))->assertSessionHasErrors('last_meter');

        $this->actingAs($chief)->post('/pm-plans', array_merge($base, [
            'code' => 'PM-VALIDATE-DUAL',
            'name' => 'Dual without baselines',
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'meter_interval_hours' => 100,
        ]))->assertSessionHasErrors(['last_done_at', 'last_meter']);

        $this->actingAs($chief)->post('/pm-plans', array_merge($base, [
            'code' => 'PM-VALIDATE-DUAL-OK',
            'name' => 'Dual with both baselines',
            'frequency_type' => 'dual',
            'interval_value' => 30,
            'interval_unit' => 'days',
            'meter_interval_hours' => 100,
            'last_done_at' => '2026-05-16 00:00:00',
            'last_meter' => 1000,
        ]))->assertSessionHasNoErrors();

        $this->assertDatabaseHas('maintenance_plans', [
            'code' => 'PM-VALIDATE-DUAL-OK',
            'frequency_type' => 'dual',
            'meter_interval_hours' => 100,
        ]);
    }

    public function test_application_timezone_is_kuala_lumpur(): void
    {
        $this->assertSame('Asia/Kuala_Lumpur', config('app.timezone'));
        $this->assertSame('2026-06-15', now()->toDateString());
        $this->assertSame('Asia/Kuala_Lumpur', now()->timezoneName);
    }
}
