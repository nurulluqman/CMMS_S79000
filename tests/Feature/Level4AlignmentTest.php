<?php

namespace Tests\Feature;

use App\Models\Asset;
use App\Models\InventoryItem;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\Setting;
use App\Models\User;
use App\Models\Vessel;
use App\Models\WorkOrder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class Level4AlignmentTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_seed_contains_exact_level4_domain_counts_and_synthetic_labels(): void
    {
        $this->assertSame(['Chief Engineer', 'Technician', 'Viewer'], Role::orderBy('name')->pluck('name')->all());
        $this->assertSame(3, User::count());
        $this->assertSame(1, Vessel::count());
        $this->assertSame('MV MAN Cendekia', Vessel::firstOrFail()->name);
        $this->assertSame('MAN Shipyard CMMS', Setting::get('app_name'));
        $this->assertSame('MAN Shipyard', Lookup::where('type', 'yard')->where('code', 'AAB')->value('name'));
        $this->assertSame(10, Asset::count());
        $this->assertSame(10, Asset::where('vessel_id', Vessel::firstOrFail()->id)->count());

        $this->assertSame(8, MaintenancePlan::count());
        $this->assertSame(3, MaintenancePlan::where('frequency_type', 'calendar')->count());
        $this->assertSame(3, MaintenancePlan::where('frequency_type', 'meter')->count());
        $this->assertSame(2, MaintenancePlan::where('frequency_type', 'dual')->count());
        $this->assertSame(8, MaintenancePlan::where('source_label', 'Synthetic teaching scenario')->count());

        $this->assertSame(6, WorkOrder::count());
        $this->assertSame(6, InventoryItem::count());
        $this->assertSame(1, InventoryItem::active()->lowStock()->count());

        $this->assertSame(
            ['CLOSED', 'IN_PROGRESS', 'OPEN', 'SUBMITTED'],
            Lookup::where('type', 'work_order_status')->orderBy('code')->pluck('code')->all()
        );
    }

    public function test_seeded_work_orders_cover_all_four_lifecycle_states_and_respect_active_uniqueness(): void
    {
        $this->assertSame(6, WorkOrder::count());
        $this->assertSame(1, WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'OPEN'))->count());
        $this->assertSame(1, WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'IN_PROGRESS'))->count());
        $this->assertSame(1, WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'SUBMITTED'))->count());
        $this->assertSame(3, WorkOrder::whereHas('status', fn ($q) => $q->where('code', 'CLOSED'))->count());

        $this->assertSame(3, WorkOrder::open()->count());
        $this->assertSame(3, WorkOrder::whereNotNull('active_plan_key')->count());
        $this->assertSame(3, WorkOrder::whereNull('active_plan_key')->count());
        $this->assertSame(
            WorkOrder::whereNotNull('active_plan_key')->count(),
            WorkOrder::whereNotNull('active_plan_key')->distinct()->count('active_plan_key')
        );

        foreach (WorkOrder::with('status')->get() as $workOrder) {
            if ($workOrder->status->code === 'CLOSED') {
                $this->assertNull($workOrder->active_plan_key);
                $this->assertNotNull($workOrder->actual_end);
                $this->assertNotNull($workOrder->actual_hours);
                $this->assertNotNull($workOrder->closed_at);
                $this->assertSame('approved', $workOrder->approval_status);
            } else {
                $this->assertNotNull($workOrder->active_plan_key);
                $this->assertSame($workOrder->maintenance_plan_id, $workOrder->active_plan_key);
            }
        }
    }

    public function test_rebrand_migration_updates_only_display_names_and_preserves_legacy_identifiers(): void
    {
        $setting = Setting::where('group', 'general')->where('key', 'app_name')->firstOrFail();
        $setting->update(['value' => 'AAB Shipyard CMMS']);
        $yard = Lookup::where('type', 'yard')->where('code', 'AAB')->firstOrFail();
        $yard->update(['name' => 'AAB Shipyard']);
        $vessel = Vessel::where('code', 'AAB-TV-01')->firstOrFail();
        $vessel->update([
            'name' => 'MV AAB Cendekia',
            'description' => 'Fictional training vessel owned by AAB Shipyard; all demonstration data is synthetic.',
        ]);
        $userNames = [
            'admin@aab.test' => 'AAB Chief Engineer',
            'user@aab.test' => 'AAB Technician',
            'viewer@aab.test' => 'AAB Viewer',
        ];
        foreach ($userNames as $email => $name) {
            User::where('email', $email)->firstOrFail()->update(['name' => $name]);
        }
        $workOrder = WorkOrder::firstOrFail();
        $workOrder->update(['description' => 'Legacy synthetic work order for the AAB Shipyard CMMS teaching scenario.']);

        $migration = require database_path('migrations/2026_12_23_000001_rebrand_man_shipyard_display_names.php');
        $migration->up();
        $migration->up(); // Idempotent if a previously run migration is rechecked.

        $this->assertSame('MAN Shipyard CMMS', Setting::get('app_name'));
        $this->assertSame('AAB', $yard->fresh()->code);
        $this->assertSame('MAN Shipyard', $yard->fresh()->name);
        $this->assertSame('AAB-TV-01', $vessel->fresh()->code);
        $this->assertSame('MV MAN Cendekia', $vessel->fresh()->name);
        $this->assertSame('SN-AAB-001', Asset::where('code', 'AST-001')->value('serial_no'));
        $this->assertSame(3, User::whereIn('email', array_keys($userNames))->count());
        foreach ($userNames as $email => $name) {
            $user = User::where('email', $email)->firstOrFail();
            $expected = str_replace('AAB', 'MAN', $name);
            $this->assertSame($expected, $user->name);
            $this->assertStringStartsWith('AAB-', $user->employee_no);
        }
        $this->assertSame(
            'Legacy synthetic work order for the MAN Shipyard CMMS teaching scenario.',
            $workOrder->fresh()->description
        );
    }

    public function test_seeded_due_states_demonstrate_due_overdue_not_due_and_incomplete_triggers(): void
    {
        $states = MaintenancePlan::with('asset')->get()
            ->mapWithKeys(fn (MaintenancePlan $plan) => [$plan->code => $plan->dueState()['status']])
            ->all();

        $this->assertSame('overdue', $states['PM-CAL-01']);
        $this->assertSame('not_due', $states['PM-CAL-02']);
        $this->assertSame('due', $states['PM-CAL-03']);
        $this->assertSame('due', $states['PM-HR-01']);
        $this->assertSame('not_due', $states['PM-HR-02']);
        $this->assertSame('overdue', $states['PM-HR-03']);
        $this->assertSame('due', $states['PM-DUAL-01']);
        $this->assertSame('overdue', $states['PM-DUAL-02']);

        $this->assertTrue(MaintenancePlan::due()->where('code', 'PM-DUAL-01')->exists());
        $this->assertFalse(MaintenancePlan::due()->where('code', 'PM-HR-02')->exists());
    }

    public function test_only_chief_engineer_holds_close_permission(): void
    {
        $chief = Role::where('name', 'Chief Engineer')->firstOrFail();
        $technician = Role::where('name', 'Technician')->firstOrFail();
        $viewer = Role::where('name', 'Viewer')->firstOrFail();

        $this->assertTrue($chief->hasPermissionTo('work_orders.close'));
        $this->assertFalse($technician->hasPermissionTo('work_orders.close'));
        $this->assertFalse($viewer->hasPermissionTo('work_orders.close'));
        $this->assertTrue($technician->hasPermissionTo('work_orders.update'));
        $this->assertFalse($technician->hasPermissionTo('work_orders.create'));
        $this->assertFalse($viewer->hasPermissionTo('work_orders.update'));
        $this->assertTrue($viewer->hasPermissionTo('reports.view'));
    }
}
