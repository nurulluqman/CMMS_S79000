<?php

namespace Database\Seeders;

use App\Models\Asset;
use App\Models\AssetMeter;
use App\Models\InventoryItem;
use App\Models\Lookup;
use App\Models\MaintenancePlan;
use App\Models\MaintenanceRequest;
use App\Models\Setting;
use App\Models\StockMovement;
use App\Models\User;
use App\Models\Vessel;
use App\Models\WorkOrder;
use App\Models\WorkOrderLabor;
use App\Models\WorkOrderStatusHistory;
use App\Models\WorkOrderTask;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        DB::transaction(function () {
            $this->call(RolePermissionSeeder::class);

            $lookup = function (string $type, string $code, string $name, array $extra = []): Lookup {
                return Lookup::updateOrCreate(
                    ['type' => $type, 'code' => $code],
                    array_merge([
                        'name' => $name,
                        'is_active' => true,
                        'sort_order' => 0,
                    ], $extra)
                );
            };

            // Organisation (fictional MAN Shipyard teaching scenario)
            $yard = $lookup('yard', 'AAB', 'MAN Shipyard', ['description' => 'Fictional shipyard used for CMMS teaching']);
            $maint = $lookup('department', 'MAINT', 'Maintenance', ['parent_id' => $yard->id]);
            $prod = $lookup('department', 'PROD', 'Production', ['parent_id' => $yard->id]);
            $fab = $lookup('department', 'FAB', 'Fabrication', ['parent_id' => $yard->id]);
            $elec = $lookup('department', 'ELEC', 'Electrical', ['parent_id' => $yard->id]);

            $mainYard = $lookup('location', 'MAIN', 'Main Yard', ['parent_id' => $yard->id]);
            $dock1 = $lookup('location', 'DOCK1', 'Dry Dock 1', ['parent_id' => $yard->id]);
            $workshopA = $lookup('location', 'WSHA', 'Workshop A', ['parent_id' => $yard->id]);
            $warehouseLoc = $lookup('location', 'WH', 'Warehouse', ['parent_id' => $yard->id]);

            $mainStore = $lookup('warehouse', 'MAIN', 'Main Store', ['parent_id' => $yard->id]);
            $spareStore = $lookup('warehouse', 'SPARE', 'Spare Parts Store', ['parent_id' => $yard->id]);

            $lookup('supplier', 'MARINE', 'Marine Parts Sdn Bhd', [
                'meta' => [
                    'contact_person' => 'Encik Rahman',
                    'phone' => '+60 3-5555 1000',
                    'email' => 'sales@marineparts.test',
                    'address' => 'Port Klang, Selangor',
                ],
            ]);
            $lookup('supplier', 'INDUSTRIAL', 'Industrial Supplies Sdn Bhd', [
                'meta' => [
                    'contact_person' => 'Miss Lim',
                    'phone' => '+60 3-5555 2000',
                    'email' => 'sales@industrialsupplies.test',
                    'address' => 'Shah Alam, Selangor',
                ],
            ]);

            // Asset master data
            $categories = [
                'CRANE' => 'Crane', 'FORKLIFT' => 'Forklift', 'WELDER' => 'Welding Machine',
                'CNC' => 'CNC Machine', 'COMPRESSOR' => 'Air Compressor', 'PUMP' => 'Pump',
                'GENERATOR' => 'Generator', 'VEHICLE' => 'Vehicle', 'MACHINE' => 'Workshop Machine',
                'BLASTER' => 'Blasting Equipment',
            ];
            foreach ($categories as $code => $name) {
                $lookup('asset_category', $code, $name);
            }

            foreach (['OPERATIONAL' => 'Operational', 'UNDER_MAINT' => 'Under Maintenance', 'OUT_OF_SERVICE' => 'Out of Service', 'RETIRED' => 'Retired'] as $code => $name) {
                $lookup('asset_status', $code, $name);
            }

            foreach ([['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High'], ['CRITICAL', 'Critical']] as $i => [$code, $name]) {
                $lookup('criticality', $code, $name, ['sort_order' => $i]);
            }

            foreach (['HOURS' => 'Hours', 'KM' => 'Kilometres', 'CYCLES' => 'Cycles'] as $code => $name) {
                $lookup('meter_type', $code, $name);
            }

            // Maintenance master data
            foreach (['CORRECTIVE' => 'Corrective', 'PREVENTIVE' => 'Preventive', 'EMERGENCY' => 'Emergency', 'INSPECTION' => 'Inspection'] as $code => $name) {
                $lookup('work_order_type', $code, $name);
            }

            // Exact C3 lifecycle: Open -> In progress -> Submitted -> Closed.
            foreach ([
                'OPEN' => ['Open', 1],
                'IN_PROGRESS' => ['In progress', 2],
                'SUBMITTED' => ['Submitted', 3],
                'CLOSED' => ['Closed', 4],
            ] as $code => [$name, $order]) {
                $lookup('work_order_status', $code, $name, ['sort_order' => $order]);
            }

            foreach ([['LOW', 'Low'], ['MEDIUM', 'Medium'], ['HIGH', 'High'], ['URGENT', 'Urgent']] as $i => [$code, $name]) {
                $lookup('priority', $code, $name, ['sort_order' => $i]);
            }

            foreach (['MECH' => 'Mechanical', 'ELEC' => 'Electrical', 'WELD' => 'Welding', 'FITTER' => 'Fitter', 'HVAC' => 'HVAC', 'CIVIL' => 'Civil'] as $code => $name) {
                $lookup('trade', $code, $name);
            }

            foreach (['WEAR' => 'Wear', 'LEAK' => 'Leak', 'ELEC_FAULT' => 'Electrical Fault', 'OVERHEAT' => 'Overheating', 'VIBRATION' => 'Vibration', 'CORROSION' => 'Corrosion', 'OPERATOR' => 'Operator Error'] as $code => $name) {
                $lookup('failure_code', $code, $name);
            }

            foreach (['DAILY' => 'Daily', 'WEEKLY' => 'Weekly', 'MONTHLY' => 'Monthly', 'QUARTERLY' => 'Quarterly', 'YEARLY' => 'Yearly'] as $code => $name) {
                $lookup('maintenance_frequency', $code, $name);
            }

            // Inventory master data
            foreach (['SPARE' => 'Spare Parts', 'CONSUMABLE' => 'Consumables', 'TOOL' => 'Tools', 'LUBRICANT' => 'Lubricants'] as $code => $name) {
                $lookup('inventory_category', $code, $name);
            }

            foreach (['PCS' => 'Piece', 'SET' => 'Set', 'LTR' => 'Litre', 'KG' => 'Kilogram', 'MTR' => 'Metre', 'BOX' => 'Box'] as $code => $name) {
                $lookup('uom', $code, $name);
            }

            foreach (['MANUAL' => 'Manual', 'CERT' => 'Certificate', 'INSPECTION' => 'Inspection Report', 'PHOTO' => 'Photo', 'OTHER' => 'Other'] as $code => $name) {
                $lookup('document_category', $code, $name);
            }

            $id = fn (string $type, string $code) => Lookup::where('type', $type)->where('code', $code)->value('id');

            $vessel = Vessel::updateOrCreate(
                ['code' => 'AAB-TV-01'],
                [
                    'name' => 'MV MAN Cendekia',
                    'description' => 'Fictional training vessel owned by MAN Shipyard; all demonstration data is synthetic.',
                ]
            );

            // Three users and three roles only: Chief Engineer, Technician, Viewer.
            // Passwords come from untracked DEMO_*_PASSWORD environment values
            // (see config/demo.php); no demo password is stored in the repository.
            $demoPasswords = config('demo.passwords', []);
            foreach (['chief', 'technician', 'viewer'] as $roleKey) {
                if (! is_string($demoPasswords[$roleKey] ?? null) || trim($demoPasswords[$roleKey]) === '') {
                    throw new RuntimeException(
                        'Set DEMO_CHIEF_PASSWORD, DEMO_TECHNICIAN_PASSWORD and DEMO_VIEWER_PASSWORD before seeding.'
                    );
                }
            }

            $users = [
                [
                    'name' => 'MAN Chief Engineer', 'email' => 'admin@aab.test',
                    'password' => $demoPasswords['chief'], 'role' => 'Chief Engineer',
                    'employee_no' => 'AAB-0001', 'department_id' => $maint->id,
                ],
                [
                    'name' => 'MAN Technician', 'email' => 'user@aab.test',
                    'password' => $demoPasswords['technician'], 'role' => 'Technician',
                    'employee_no' => 'AAB-0002', 'department_id' => $maint->id,
                ],
                [
                    'name' => 'MAN Viewer', 'email' => 'viewer@aab.test',
                    'password' => $demoPasswords['viewer'], 'role' => 'Viewer',
                    'employee_no' => 'AAB-0003', 'department_id' => $maint->id,
                ],
            ];

            $userModels = [];
            foreach ($users as $data) {
                $user = User::updateOrCreate(
                    ['email' => $data['email']],
                    [
                        'name' => $data['name'],
                        'password' => $data['password'],
                        'employee_no' => $data['employee_no'],
                        'yard_id' => $yard->id,
                        'department_id' => $data['department_id'],
                        'is_active' => true,
                        'email_verified_at' => now(),
                    ]
                );
                $user->syncRoles([$data['role']]);
                $userModels[$data['email']] = $user;
            }

            $chief = $userModels['admin@aab.test'];
            $tech = $userModels['user@aab.test'];
            $viewer = $userModels['viewer@aab.test'];

            // Exactly 10 assets belonging to the fictional vessel.
            $assets = [
                ['AST-001', 'Main Crane 01', 'CRANE', 'OPERATIONAL', 'CRITICAL', 'MAIN', 'HOURS', 'Liebherr', 'LTM 1100', 12450, 'SN-AAB-001'],
                ['AST-002', 'Auxiliary Crane 02', 'CRANE', 'OPERATIONAL', 'HIGH', 'MAIN', 'HOURS', 'Kobelco', 'RK250', 9870, 'SN-AAB-002'],
                ['AST-003', 'Forklift 01', 'FORKLIFT', 'OPERATIONAL', 'HIGH', 'WSHA', 'HOURS', 'Toyota', '8FD30', 5420, 'SN-AAB-003'],
                ['AST-004', 'Welding Machine 01', 'WELDER', 'OPERATIONAL', 'MEDIUM', 'WSHA', 'HOURS', 'Lincoln', 'Powertec 500', 2210, 'SN-AAB-004'],
                ['AST-005', 'Air Compressor 01', 'COMPRESSOR', 'OPERATIONAL', 'HIGH', 'MAIN', 'HOURS', 'Atlas Copco', 'GA75', 18750, 'SN-AAB-005'],
                ['AST-006', 'Dock Pump 01', 'PUMP', 'OPERATIONAL', 'CRITICAL', 'DOCK1', 'HOURS', 'Grundfos', 'NK125', 8760, 'SN-AAB-006'],
                ['AST-007', 'Generator 01', 'GENERATOR', 'OPERATIONAL', 'HIGH', 'MAIN', 'HOURS', 'Caterpillar', 'C15', 11200, 'SN-AAB-007'],
                ['AST-008', 'CNC Plasma Cutter', 'CNC', 'OPERATIONAL', 'CRITICAL', 'FAB', 'HOURS', 'Hypertherm', 'XPR300', 4320, 'SN-AAB-008'],
                ['AST-009', 'Dock Pump 02', 'PUMP', 'OPERATIONAL', 'HIGH', 'DOCK1', 'HOURS', 'Grundfos', 'NK100', 7640, 'SN-AAB-009'],
                ['AST-010', 'Vehicle 01', 'VEHICLE', 'OPERATIONAL', 'MEDIUM', 'MAIN', 'KM', 'Toyota', 'Hilux', 86500, 'SN-AAB-010'],
            ];

            $assetModels = [];
            foreach ($assets as [$code, $name, $category, $status, $criticality, $location, $meterType, $manufacturer, $model, $meter, $serial]) {
                $asset = Asset::updateOrCreate(
                    ['code' => $code],
                    [
                        'yard_id' => $yard->id,
                        'vessel_id' => $vessel->id,
                        'department_id' => $maint->id,
                        'location_id' => $id('location', $location),
                        'category_id' => $id('asset_category', $category),
                        'status_id' => $id('asset_status', $status),
                        'criticality_id' => $id('criticality', $criticality),
                        'meter_type_id' => $id('meter_type', $meterType),
                        'name' => $name,
                        'manufacturer' => $manufacturer,
                        'model' => $model,
                        'serial_no' => $serial,
                        'purchase_date' => now()->subYears(4)->toDateString(),
                        'warranty_expiry' => now()->addYear()->toDateString(),
                        'current_meter' => $meter,
                        'is_active' => true,
                    ]
                );
                $assetModels[$code] = $asset;

                AssetMeter::updateOrCreate(
                    ['asset_id' => $asset->id, 'reading_date' => now()->toDateString()],
                    ['reading' => $meter, 'recorded_by' => $tech->id, 'notes' => 'Synthetic initial meter reading']
                );
            }

            // Exactly 6 spare/consumable items. SP-005 is deliberately below reorder level.
            $inventory = [
                ['SP-001', 'Welding Electrode E7018', 'CONSUMABLE', 'BOX', 120, 50, 18.50, 'A1-01'],
                ['SP-002', 'Cutting Disc 4 inch', 'CONSUMABLE', 'PCS', 30, 20, 6.00, 'A1-02'],
                ['SP-003', 'Hydraulic Oil ISO 68', 'LUBRICANT', 'LTR', 80, 40, 12.00, 'B2-01'],
                ['SP-004', 'Bearing 6205', 'SPARE', 'PCS', 12, 10, 25.00, 'C1-01'],
                ['SP-005', 'Air Filter GA75', 'SPARE', 'PCS', 2, 8, 45.00, 'C1-02'],
                ['SP-006', 'V-Belt B52', 'SPARE', 'PCS', 15, 10, 32.00, 'C2-01'],
            ];

            $inventoryModels = [];
            foreach ($inventory as [$sku, $name, $category, $uom, $stock, $reorder, $cost, $location]) {
                $item = InventoryItem::updateOrCreate(
                    ['sku' => $sku],
                    [
                        'warehouse_id' => $mainStore->id,
                        'category_id' => $id('inventory_category', $category),
                        'uom_id' => $id('uom', $uom),
                        'name' => $name,
                        'description' => $name.' — synthetic teaching spare.',
                        'min_stock' => 0,
                        'max_stock' => $stock * 3,
                        'reorder_level' => $reorder,
                        'current_stock' => $stock,
                        'unit_cost' => $cost,
                        'location_code' => $location,
                        'is_active' => true,
                    ]
                );
                $inventoryModels[$sku] = $item;

                StockMovement::firstOrCreate(
                    [
                        'inventory_item_id' => $item->id,
                        'type' => 'receipt',
                        'notes' => 'Opening stock',
                    ],
                    [
                        'warehouse_id' => $mainStore->id,
                        'quantity' => $stock,
                        'unit_cost' => $cost,
                        'moved_by' => $chief->id,
                        'moved_at' => now()->subDays(30),
                    ]
                );
            }

            // Exactly 8 plans: 3 calendar, 3 running-hour, 2 dual-trigger.
            $plans = [
                [
                    'code' => 'PM-CAL-01', 'name' => 'Main crane monthly inspection',
                    'asset' => 'AST-001', 'type' => 'calendar', 'interval' => 30, 'unit' => 'days',
                    'last_done_at' => now()->subDays(35), 'last_meter' => null, 'meter_interval' => null,
                    'priority' => 'HIGH', 'estimated_hours' => 3,
                ],
                [
                    'code' => 'PM-CAL-02', 'name' => 'Forklift 14-day inspection',
                    'asset' => 'AST-003', 'type' => 'calendar', 'interval' => 14, 'unit' => 'days',
                    'last_done_at' => now()->subDays(9), 'last_meter' => null, 'meter_interval' => null,
                    'priority' => 'MEDIUM', 'estimated_hours' => 2,
                ],
                [
                    'code' => 'PM-CAL-03', 'name' => 'Welding machine monthly check',
                    'asset' => 'AST-004', 'type' => 'calendar', 'interval' => 30, 'unit' => 'days',
                    'last_done_at' => now()->subDays(30), 'last_meter' => null, 'meter_interval' => null,
                    'priority' => 'MEDIUM', 'estimated_hours' => 2,
                ],
                [
                    'code' => 'PM-HR-01', 'name' => 'Air compressor 500-hour service',
                    'asset' => 'AST-005', 'type' => 'meter', 'interval' => 500, 'unit' => 'hours',
                    'last_done_at' => now()->subDays(20), 'last_meter' => 18250, 'meter_interval' => null,
                    'priority' => 'HIGH', 'estimated_hours' => 4,
                ],
                [
                    'code' => 'PM-HR-02', 'name' => 'Dock pump 250-hour service',
                    'asset' => 'AST-006', 'type' => 'meter', 'interval' => 250, 'unit' => 'hours',
                    'last_done_at' => now()->subDays(12), 'last_meter' => 8660, 'meter_interval' => null,
                    'priority' => 'MEDIUM', 'estimated_hours' => 3,
                ],
                [
                    'code' => 'PM-HR-03', 'name' => 'Generator 500-hour service',
                    'asset' => 'AST-007', 'type' => 'meter', 'interval' => 500, 'unit' => 'hours',
                    'last_done_at' => now()->subDays(40), 'last_meter' => 10600, 'meter_interval' => null,
                    'priority' => 'HIGH', 'estimated_hours' => 4,
                ],
                [
                    'code' => 'PM-DUAL-01', 'name' => 'Auxiliary crane dual calendar/running-hour service',
                    'asset' => 'AST-002', 'type' => 'dual', 'interval' => 60, 'unit' => 'days',
                    'last_done_at' => now()->subDays(10), 'last_meter' => 9770, 'meter_interval' => 100,
                    'priority' => 'HIGH', 'estimated_hours' => 3,
                ],
                [
                    'code' => 'PM-DUAL-02', 'name' => 'CNC plasma dual inspection',
                    'asset' => 'AST-008', 'type' => 'dual', 'interval' => 30, 'unit' => 'days',
                    'last_done_at' => now()->subDays(40), 'last_meter' => 4270, 'meter_interval' => 200,
                    'priority' => 'MEDIUM', 'estimated_hours' => 3,
                ],
            ];

            $planModels = [];
            foreach ($plans as $plan) {
                $model = MaintenancePlan::updateOrCreate(
                    ['code' => $plan['code']],
                    [
                        'asset_id' => $assetModels[$plan['asset']]->id,
                        'name' => $plan['name'],
                        'frequency_type' => $plan['type'],
                        'interval_value' => $plan['interval'],
                        'interval_unit' => $plan['unit'],
                        'last_done_at' => $plan['last_done_at'],
                        'last_meter' => $plan['last_meter'],
                        'meter_interval_hours' => $plan['meter_interval'],
                        'priority_id' => $id('priority', $plan['priority']),
                        'estimated_hours' => $plan['estimated_hours'],
                        'instructions' => 'Synthetic teaching scenario: follow the manufacturer checklist, isolate the asset and record all readings.',
                        'source_label' => 'Synthetic teaching scenario',
                        'is_active' => true,
                        'created_by' => $chief->id,
                        'updated_by' => $chief->id,
                    ]
                );
                $planModels[$plan['code']] = $model;
            }

            // Exactly 6 work orders covering every lifecycle state and a closed baseline.
            $workOrders = [
                [
                    'number' => 'WO-DEMO-001', 'title' => 'Forklift 14-day preventive inspection',
                    'asset' => 'AST-003', 'plan' => 'PM-CAL-02', 'type' => 'PREVENTIVE',
                    'status' => 'OPEN', 'priority' => 'HIGH', 'assigned' => $tech,
                    'scheduled_start' => now(), 'scheduled_end' => now()->addDay(),
                    'actual_start' => null, 'actual_end' => null, 'submitted_at' => null,
                    'actual_hours' => null, 'actual_meter' => null, 'completion_notes' => null,
                    'closed' => null, 'approved' => null,
                ],
                [
                    'number' => 'WO-DEMO-002', 'title' => 'Dock pump 250-hour preventive service',
                    'asset' => 'AST-006', 'plan' => 'PM-HR-02', 'type' => 'PREVENTIVE',
                    'status' => 'IN_PROGRESS', 'priority' => 'MEDIUM', 'assigned' => $tech,
                    'scheduled_start' => now()->subDay(), 'scheduled_end' => now()->addDay(),
                    'actual_start' => now()->subHours(3), 'actual_end' => null, 'submitted_at' => null,
                    'actual_hours' => null, 'actual_meter' => null, 'completion_notes' => null,
                    'closed' => null, 'approved' => null,
                ],
                [
                    'number' => 'WO-DEMO-003', 'title' => 'Auxiliary crane dual-trigger service',
                    'asset' => 'AST-002', 'plan' => 'PM-DUAL-01', 'type' => 'PREVENTIVE',
                    'status' => 'SUBMITTED', 'priority' => 'HIGH', 'assigned' => $tech,
                    'scheduled_start' => now()->subDay(), 'scheduled_end' => now(),
                    'actual_start' => now()->subDay(), 'actual_end' => now()->subHours(2), 'submitted_at' => now()->subHour(),
                    'actual_hours' => 3.50, 'actual_meter' => 9870,
                    'completion_notes' => 'Dual-trigger inspection completed; hydraulic filter replaced and readings recorded.',
                    'closed' => null, 'approved' => null,
                ],
                [
                    'number' => 'WO-DEMO-004', 'title' => 'Main crane monthly inspection',
                    'asset' => 'AST-001', 'plan' => 'PM-CAL-01', 'type' => 'PREVENTIVE',
                    'status' => 'CLOSED', 'priority' => 'HIGH', 'assigned' => $tech,
                    'scheduled_start' => now()->subDays(35), 'scheduled_end' => now()->subDays(35)->addHours(4),
                    'actual_start' => now()->subDays(35), 'actual_end' => now()->subDays(35)->addHours(3),
                    'submitted_at' => now()->subDays(35)->addHours(4),
                    'actual_hours' => 3.00, 'actual_meter' => null,
                    'completion_notes' => 'Monthly inspection completed; no defects found and guard rails checked.',
                    'closed' => now()->subDays(35)->addHours(5), 'approved' => now()->subDays(35)->addHours(5),
                ],
                [
                    'number' => 'WO-DEMO-005', 'title' => 'Air compressor 500-hour service',
                    'asset' => 'AST-005', 'plan' => 'PM-HR-01', 'type' => 'PREVENTIVE',
                    'status' => 'CLOSED', 'priority' => 'HIGH', 'assigned' => $chief,
                    'scheduled_start' => now()->subDays(20), 'scheduled_end' => now()->subDays(20)->addHours(5),
                    'actual_start' => now()->subDays(20), 'actual_end' => now()->subDays(20)->addHours(4),
                    'submitted_at' => now()->subDays(20)->addHours(4)->addMinutes(30),
                    'actual_hours' => 4.00, 'actual_meter' => 18250,
                    'completion_notes' => 'Oil and separator checked; running-hour meter recorded at completion.',
                    'closed' => now()->subDays(20)->addHours(5), 'approved' => now()->subDays(20)->addHours(5),
                ],
                [
                    'number' => 'WO-DEMO-006', 'title' => 'Welding machine monthly check',
                    'asset' => 'AST-004', 'plan' => 'PM-CAL-03', 'type' => 'PREVENTIVE',
                    'status' => 'CLOSED', 'priority' => 'MEDIUM', 'assigned' => $tech,
                    'scheduled_start' => now()->subDays(30), 'scheduled_end' => now()->subDays(30)->addHours(3),
                    'actual_start' => now()->subDays(30), 'actual_end' => now()->subDays(30)->addHours(2),
                    'submitted_at' => now()->subDays(30)->addHours(2)->addMinutes(15),
                    'actual_hours' => 2.00, 'actual_meter' => null,
                    'completion_notes' => 'Cable, torch and earth clamp inspected and tagged.',
                    'closed' => now()->subDays(30)->addHours(3), 'approved' => now()->subDays(30)->addHours(3),
                ],
            ];

            $statusId = fn (string $code) => $id('work_order_status', $code);

            foreach ($workOrders as $data) {
                $status = $data['status'];
                $isClosed = $status === 'CLOSED';
                $isActive = in_array($status, ['OPEN', 'IN_PROGRESS', 'SUBMITTED'], true);
                $plan = $planModels[$data['plan']];

                $wo = WorkOrder::updateOrCreate(
                    ['number' => $data['number']],
                    [
                        'type_id' => $id('work_order_type', $data['type']),
                        'status_id' => $statusId($status),
                        'priority_id' => $id('priority', $data['priority']),
                        'asset_id' => $assetModels[$data['asset']]->id,
                        'maintenance_plan_id' => $plan->id,
                        'active_plan_key' => $isActive ? $plan->id : null,
                        'title' => $data['title'],
                        'description' => $data['title'].' — synthetic work order for the MAN Shipyard CMMS teaching scenario.',
                        'requested_by' => $chief->id,
                        'assigned_to' => $data['assigned']->id,
                        'supervisor_id' => $chief->id,
                        'scheduled_start' => $data['scheduled_start'],
                        'scheduled_end' => $data['scheduled_end'],
                        'actual_start' => $data['actual_start'],
                        'actual_end' => $data['actual_end'],
                        'submitted_at' => $data['submitted_at'],
                        'actual_hours' => $data['actual_hours'],
                        'actual_meter' => $data['actual_meter'],
                        'completion_notes' => $data['completion_notes'],
                        'approval_status' => $isClosed ? 'approved' : 'pending',
                        'approved_by' => $isClosed ? $chief->id : null,
                        'approved_at' => $isClosed ? $data['approved'] : null,
                        'closed_by' => $isClosed ? $chief->id : null,
                        'closed_at' => $isClosed ? $data['closed'] : null,
                        'created_by' => $chief->id,
                        'updated_by' => $chief->id,
                    ]
                );

                if ($wo->tasks()->count() === 0) {
                    $taskCount = 4;
                    $completedCount = $isClosed || $status === 'SUBMITTED' ? $taskCount : ($status === 'IN_PROGRESS' ? 2 : 0);
                    foreach (['Inspect and isolate the asset', 'Perform the required maintenance', 'Record readings and findings', 'Clean up and return the asset to service'] as $i => $task) {
                        $done = $i < $completedCount;
                        WorkOrderTask::create([
                            'work_order_id' => $wo->id,
                            'sequence' => $i + 1,
                            'description' => $task,
                            'is_completed' => $done,
                            'completed_by' => $done ? $tech->id : null,
                            'completed_at' => $done ? ($data['actual_end'] ?? now()) : null,
                        ]);
                    }
                }

                if ($wo->labor()->count() === 0 && $data['actual_hours'] !== null) {
                    WorkOrderLabor::create([
                        'work_order_id' => $wo->id,
                        'user_id' => $data['assigned']->id,
                        'trade_id' => $id('trade', 'MECH'),
                        'hours' => $data['actual_hours'],
                        'hourly_rate' => 45,
                        'work_date' => ($data['actual_end'] ?? now())->toDateString(),
                        'notes' => 'Synthetic labour entry',
                    ]);
                    $wo->recalculateCosts();
                }

                $history = [
                    [null, 'OPEN', 'Work order created'],
                ];
                if (in_array($status, ['IN_PROGRESS', 'SUBMITTED', 'CLOSED'], true)) {
                    $history[] = ['OPEN', 'IN_PROGRESS', 'Work started'];
                }
                if (in_array($status, ['SUBMITTED', 'CLOSED'], true)) {
                    $history[] = ['IN_PROGRESS', 'SUBMITTED', 'Submitted with actual completion details'];
                }
                if ($status === 'CLOSED') {
                    $history[] = ['SUBMITTED', 'CLOSED', 'Closed by Chief Engineer; plan baseline updated'];
                }

                foreach ($history as [$from, $to, $notes]) {
                    WorkOrderStatusHistory::firstOrCreate(
                        [
                            'work_order_id' => $wo->id,
                            'from_status_id' => $from ? $statusId($from) : null,
                            'to_status_id' => $statusId($to),
                            'notes' => $notes,
                        ],
                        ['changed_by' => $chief->id]
                    );
                }
            }

            // A small set of synthetic maintenance requests.
            $requests = [
                ['MR-DEMO-001', 'AST-002', 'Abnormal noise from auxiliary crane hoist gearbox', 'HIGH', 'pending'],
                ['MR-DEMO-002', 'AST-004', 'Workshop A welding return cable damaged', 'MEDIUM', 'approved'],
                ['MR-DEMO-003', 'AST-006', 'Dock pump 01 minor seal weep observed', 'HIGH', 'converted'],
            ];
            foreach ($requests as [$number, $assetCode, $description, $priority, $status]) {
                MaintenanceRequest::updateOrCreate(
                    ['number' => $number],
                    [
                        'asset_id' => $assetModels[$assetCode]->id,
                        'requested_by' => $tech->id,
                        'department_id' => $maint->id,
                        'description' => $description,
                        'priority_id' => $id('priority', $priority),
                        'status' => $status,
                        'approved_by' => $status === 'pending' ? null : $chief->id,
                        'approved_at' => $status === 'pending' ? null : now()->subDay(),
                    ]
                );
            }

            // Settings
            foreach ([
                ['general', 'app_name', 'MAN Shipyard CMMS', 'string'],
                ['general', 'currency', 'MYR', 'string'],
                ['general', 'timezone', 'Asia/Kuala_Lumpur', 'string'],
                ['maintenance', 'work_order_prefix', 'WO', 'string'],
                ['inventory', 'low_stock_threshold', '0', 'integer'],
            ] as [$group, $key, $value, $type]) {
                Setting::updateOrCreate(['group' => $group, 'key' => $key], ['value' => $value, 'type' => $type]);
            }
        });
    }
}
