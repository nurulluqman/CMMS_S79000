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
use App\Models\WorkOrder;
use App\Models\WorkOrderLabor;
use App\Models\WorkOrderPart;
use App\Models\WorkOrderStatusHistory;
use App\Models\WorkOrderTask;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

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

            // Organisation
            $yard = $lookup('yard', 'AAB', 'AAB Shipyard', ['description' => 'AAB Shipyard main yard']);
            $maint = $lookup('department', 'MAINT', 'Maintenance', ['parent_id' => $yard->id]);
            $prod = $lookup('department', 'PROD', 'Production', ['parent_id' => $yard->id]);
            $fab = $lookup('department', 'FAB', 'Fabrication', ['parent_id' => $yard->id]);
            $elec = $lookup('department', 'ELEC', 'Electrical', ['parent_id' => $yard->id]);
            $storeDept = $lookup('department', 'STORE', 'Store', ['parent_id' => $yard->id]);

            $mainYard = $lookup('location', 'MAIN', 'Main Yard', ['parent_id' => $yard->id]);
            $dock1 = $lookup('location', 'DOCK1', 'Dry Dock 1', ['parent_id' => $yard->id]);
            $workshopA = $lookup('location', 'WSHA', 'Workshop A', ['parent_id' => $yard->id]);
            $warehouseLoc = $lookup('location', 'WH', 'Warehouse', ['parent_id' => $yard->id]);
            $berth = $lookup('location', 'BERTH', 'Berth Area', ['parent_id' => $yard->id]);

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

            $statuses = [
                'DRAFT' => ['Draft', 1],
                'PENDING_APPROVAL' => ['Pending Approval', 2],
                'APPROVED' => ['Approved', 3],
                'IN_PROGRESS' => ['In Progress', 4],
                'ON_HOLD' => ['On Hold', 5],
                'COMPLETED' => ['Completed', 6],
                'CLOSED' => ['Closed', 7],
                'CANCELLED' => ['Cancelled', 8],
            ];
            foreach ($statuses as $code => [$name, $order]) {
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

            // Users
            $users = [
                ['name' => 'AAB Administrator', 'email' => 'admin@aab.test', 'password' => 'Admin@12345', 'role' => 'Super Admin', 'employee_no' => 'AAB-0001', 'department_id' => $maint->id],
                ['name' => 'AAB User', 'email' => 'user@aab.test', 'password' => 'User@12345', 'role' => 'Technician', 'employee_no' => 'AAB-0002', 'department_id' => $maint->id],
                ['name' => 'Yard Manager', 'email' => 'manager@aab.test', 'password' => 'Password@123', 'role' => 'Yard Manager', 'employee_no' => 'AAB-0003', 'department_id' => $prod->id],
                ['name' => 'Maintenance Planner', 'email' => 'planner@aab.test', 'password' => 'Password@123', 'role' => 'Maintenance Manager', 'employee_no' => 'AAB-0004', 'department_id' => $maint->id],
                ['name' => 'Maintenance Supervisor', 'email' => 'supervisor@aab.test', 'password' => 'Password@123', 'role' => 'Supervisor', 'employee_no' => 'AAB-0005', 'department_id' => $maint->id],
                ['name' => 'Storekeeper', 'email' => 'storekeeper@aab.test', 'password' => 'Password@123', 'role' => 'Storekeeper', 'employee_no' => 'AAB-0006', 'department_id' => $storeDept->id],
                ['name' => 'Procurement Officer', 'email' => 'procurement@aab.test', 'password' => 'Password@123', 'role' => 'Procurement Officer', 'employee_no' => 'AAB-0007', 'department_id' => $storeDept->id],
                ['name' => 'Auditor', 'email' => 'auditor@aab.test', 'password' => 'Password@123', 'role' => 'Auditor', 'employee_no' => 'AAB-0008', 'department_id' => $maint->id],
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

            $tech = $userModels['user@aab.test'];
            $supervisor = $userModels['supervisor@aab.test'];
            $planner = $userModels['planner@aab.test'];

            // Assets
            $assets = [
                ['AST-001', 'Crane 01', 'CRANE', 'OPERATIONAL', 'CRITICAL', 'MAIN', 'HOURS', 'Liebherr', 'LTM 1100', 12450],
                ['AST-002', 'Crane 02', 'CRANE', 'OPERATIONAL', 'HIGH', 'MAIN', 'HOURS', 'Kobelco', 'RK250', 9870],
                ['AST-003', 'Forklift 01', 'FORKLIFT', 'OPERATIONAL', 'HIGH', 'WSHA', 'HOURS', 'Toyota', '8FD30', 5420],
                ['AST-004', 'Forklift 02', 'FORKLIFT', 'UNDER_MAINT', 'MEDIUM', 'WSHA', 'HOURS', 'Toyota', '8FD25', 6210],
                ['AST-005', 'Welding Machine 01', 'WELDER', 'OPERATIONAL', 'MEDIUM', 'WSHA', 'HOURS', 'Lincoln', 'Powertec 500', 2210],
                ['AST-006', 'Welding Machine 02', 'WELDER', 'OPERATIONAL', 'MEDIUM', 'WSHA', 'HOURS', 'Lincoln', 'Powertec 500', 1980],
                ['AST-007', 'Welding Machine 03', 'WELDER', 'OPERATIONAL', 'MEDIUM', 'WSHA', 'HOURS', 'Miller', 'Dimension 452', 1760],
                ['AST-008', 'Welding Machine 04', 'WELDER', 'OUT_OF_SERVICE', 'LOW', 'WSHA', 'HOURS', 'Miller', 'Dimension 452', 3050],
                ['AST-009', 'CNC Plasma Cutter', 'CNC', 'OPERATIONAL', 'CRITICAL', 'FAB', 'HOURS', 'Hypertherm', 'XPR300', 4320],
                ['AST-010', 'Air Compressor 01', 'COMPRESSOR', 'OPERATIONAL', 'HIGH', 'MAIN', 'HOURS', 'Atlas Copco', 'GA75', 18750],
                ['AST-011', 'Air Compressor 02', 'COMPRESSOR', 'OPERATIONAL', 'MEDIUM', 'MAIN', 'HOURS', 'Atlas Copco', 'GA55', 15420],
                ['AST-012', 'Dock Pump 01', 'PUMP', 'OPERATIONAL', 'CRITICAL', 'DOCK1', 'HOURS', 'Grundfos', 'NK125', 8760],
                ['AST-013', 'Dock Pump 02', 'PUMP', 'OPERATIONAL', 'HIGH', 'DOCK1', 'HOURS', 'Grundfos', 'NK100', 7640],
                ['AST-014', 'Generator 01', 'GENERATOR', 'OPERATIONAL', 'HIGH', 'MAIN', 'HOURS', 'Caterpillar', 'C15', 11200],
                ['AST-015', 'Lathe Machine 01', 'MACHINE', 'OPERATIONAL', 'MEDIUM', 'WSHA', 'HOURS', 'Colchester', 'Triumph 2000', 9800],
                ['AST-016', 'Drill Press 01', 'MACHINE', 'OPERATIONAL', 'LOW', 'WSHA', 'HOURS', 'Bosch', 'GBM 50', 3400],
                ['AST-017', 'Vehicle 01', 'VEHICLE', 'OPERATIONAL', 'MEDIUM', 'MAIN', 'KM', 'Toyota', 'Hilux', 86500],
                ['AST-018', 'Vehicle 02', 'VEHICLE', 'OPERATIONAL', 'MEDIUM', 'MAIN', 'KM', 'Isuzu', 'D-Max', 74200],
                ['AST-019', 'Blasting Machine 01', 'BLASTER', 'OPERATIONAL', 'HIGH', 'DOCK1', 'HOURS', 'Clemco', '2452', 4120],
                ['AST-020', 'Berth Crane 01', 'CRANE', 'OPERATIONAL', 'HIGH', 'BERTH', 'HOURS', 'Sumitomo', 'SC500', 6320],
            ];

            $assetModels = [];
            foreach ($assets as [$code, $name, $category, $status, $criticality, $location, $meterType, $manufacturer, $model, $meter]) {
                $asset = Asset::updateOrCreate(
                    ['code' => $code],
                    [
                        'yard_id' => $yard->id,
                        'department_id' => $maint->id,
                        'location_id' => $id('location', $location),
                        'category_id' => $id('asset_category', $category),
                        'status_id' => $id('asset_status', $status),
                        'criticality_id' => $id('criticality', $criticality),
                        'meter_type_id' => $id('meter_type', $meterType),
                        'name' => $name,
                        'manufacturer' => $manufacturer,
                        'model' => $model,
                        'serial_no' => 'SN-'.strtoupper(Str::random(8)),
                        'purchase_date' => now()->subYears(rand(2, 8))->toDateString(),
                        'warranty_expiry' => now()->addMonths(rand(1, 24))->toDateString(),
                        'current_meter' => $meter,
                        'is_active' => true,
                    ]
                );
                $assetModels[$code] = $asset;

                AssetMeter::firstOrCreate(
                    ['asset_id' => $asset->id, 'reading_date' => now()->toDateString()],
                    ['reading' => $meter, 'recorded_by' => $tech->id, 'notes' => 'Initial meter reading']
                );
            }

            // Inventory
            $inventory = [
                ['SP-001', 'Welding Electrode E7018', 'CONSUMABLE', 'BOX', 120, 50, 18.50, 'A1-01'],
                ['SP-002', 'Cutting Disc 4 inch', 'CONSUMABLE', 'PCS', 30, 20, 6.00, 'A1-02'],
                ['SP-003', 'Hydraulic Oil ISO 68', 'LUBRICANT', 'LTR', 80, 40, 12.00, 'B2-01'],
                ['SP-004', 'Bearing 6205', 'SPARE', 'PCS', 12, 10, 25.00, 'C1-01'],
                ['SP-005', 'Air Filter GA75', 'SPARE', 'PCS', 5, 8, 45.00, 'C1-02'],
                ['SP-006', 'V-Belt B52', 'SPARE', 'PCS', 15, 10, 32.00, 'C2-01'],
                ['SP-007', 'Safety Gloves', 'CONSUMABLE', 'SET', 60, 30, 8.50, 'D1-01'],
                ['SP-008', 'Marine Paint Grey', 'CONSUMABLE', 'LTR', 20, 15, 95.00, 'D2-01'],
                ['SP-009', 'Steel Plate 10mm', 'SPARE', 'PCS', 8, 5, 420.00, 'E1-01'],
                ['SP-010', 'Fuse 32A', 'SPARE', 'PCS', 40, 20, 4.50, 'E2-01'],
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
                        'description' => $name.' stock item',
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
                        'moved_by' => $userModels['storekeeper@aab.test']->id,
                        'moved_at' => now()->subDays(30),
                    ]
                );
            }

            // Maintenance plans
            $plans = [
                ['PM-CRANE-01', 'Crane 01 monthly inspection', 'AST-001', 'calendar', 1, 'months', now()->subDays(2), 'HIGH'],
                ['PM-COMP-01', 'Air Compressor 01 quarterly service', 'AST-010', 'calendar', 3, 'months', now()->addDays(10), 'MEDIUM'],
                ['PM-FORK-01', 'Forklift 01 monthly inspection', 'AST-003', 'calendar', 1, 'months', now()->addDays(5), 'HIGH'],
                ['PM-WELD-01', 'Welding Machine 01 monthly check', 'AST-005', 'calendar', 1, 'months', now()->subDays(5), 'MEDIUM'],
                ['PM-DOCK-01', 'Dock Pump 01 quarterly service', 'AST-012', 'calendar', 3, 'months', now()->addDays(20), 'CRITICAL'],
            ];

            $planModels = [];
            foreach ($plans as [$code, $name, $assetCode, $type, $interval, $unit, $due, $priority]) {
                $plan = MaintenancePlan::updateOrCreate(
                    ['code' => $code],
                    [
                        'asset_id' => $assetModels[$assetCode]->id,
                        'name' => $name,
                        'frequency_type' => $type,
                        'interval_value' => $interval,
                        'interval_unit' => $unit,
                        'last_done_at' => now()->subMonths(1),
                        'next_due_at' => $due,
                        'priority_id' => $id('priority', $priority),
                        'estimated_hours' => 2,
                        'instructions' => 'Follow the manufacturer checklist and record all readings.',
                        'is_active' => true,
                        'created_by' => $planner->id,
                    ]
                );
                $planModels[$code] = $plan;
            }

            // Work orders
            $workOrders = [
                ['WO-DEMO-001', 'Crane 01 hydraulic leak', 'AST-001', 'CORRECTIVE', 'IN_PROGRESS', 'HIGH', $tech->id, now()->subDay(), now()->addDay(), now()->subHours(4), null],
                ['WO-DEMO-002', 'Crane 02 monthly inspection', 'AST-002', 'PREVENTIVE', 'COMPLETED', 'MEDIUM', $tech->id, now()->subDays(10), now()->subDays(8), now()->subDays(10), now()->subDays(8)],
                ['WO-DEMO-003', 'Forklift 01 brake replacement', 'AST-003', 'CORRECTIVE', 'PENDING_APPROVAL', 'HIGH', $tech->id, now()->addDays(1), now()->addDays(3), null, null],
                ['WO-DEMO-004', 'Welding Machine 01 overheating', 'AST-005', 'CORRECTIVE', 'APPROVED', 'MEDIUM', $supervisor->id, now()->addDays(2), now()->addDays(4), null, null],
                ['WO-DEMO-005', 'CNC Plasma calibration', 'AST-009', 'PREVENTIVE', 'DRAFT', 'MEDIUM', $tech->id, now()->addDays(7), now()->addDays(8), null, null],
                ['WO-DEMO-006', 'Air Compressor 01 filter change', 'AST-010', 'PREVENTIVE', 'CLOSED', 'LOW', $planner->id, now()->subDays(30), now()->subDays(29), now()->subDays(30), now()->subDays(29)],
                ['WO-DEMO-007', 'Dock Pump 01 seal replacement', 'AST-012', 'EMERGENCY', 'IN_PROGRESS', 'URGENT', $tech->id, now()->subHours(8), now()->addHours(16), now()->subHours(6), null],
                ['WO-DEMO-008', 'Generator 01 annual service', 'AST-014', 'PREVENTIVE', 'APPROVED', 'MEDIUM', $supervisor->id, now()->addDays(5), now()->addDays(7), null, null],
                ['WO-DEMO-009', 'Vehicle 01 tyre replacement', 'AST-017', 'CORRECTIVE', 'COMPLETED', 'LOW', $tech->id, now()->subDays(20), now()->subDays(20), now()->subDays(20), now()->subDays(20)],
                ['WO-DEMO-010', 'Blasting Machine nozzle replacement', 'AST-019', 'CORRECTIVE', 'ON_HOLD', 'HIGH', $planner->id, now()->addDays(3), now()->addDays(6), null, null],
            ];

            foreach ($workOrders as [$number, $title, $assetCode, $type, $status, $priority, $assignedTo, $scheduledStart, $scheduledEnd, $actualStart, $actualEnd]) {
                $wo = WorkOrder::updateOrCreate(
                    ['number' => $number],
                    [
                        'type_id' => $id('work_order_type', $type),
                        'status_id' => $id('work_order_status', $status),
                        'priority_id' => $id('priority', $priority),
                        'asset_id' => $assetModels[$assetCode]->id,
                        'title' => $title,
                        'description' => $title.' — execute according to the maintenance procedure and record findings.',
                        'requested_by' => $supervisor->id,
                        'assigned_to' => $assignedTo,
                        'supervisor_id' => $supervisor->id,
                        'scheduled_start' => $scheduledStart,
                        'scheduled_end' => $scheduledEnd,
                        'actual_start' => $actualStart,
                        'actual_end' => $actualEnd,
                        'approval_status' => in_array($status, ['DRAFT', 'PENDING_APPROVAL']) ? 'pending' : 'approved',
                        'approved_by' => in_array($status, ['DRAFT', 'PENDING_APPROVAL']) ? null : $planner->id,
                        'approved_at' => in_array($status, ['DRAFT', 'PENDING_APPROVAL']) ? null : now()->subDays(2),
                        'closed_by' => in_array($status, ['CLOSED', 'COMPLETED']) ? $supervisor->id : null,
                        'closed_at' => in_array($status, ['CLOSED', 'COMPLETED']) ? $actualEnd : null,
                        'created_by' => $planner->id,
                    ]
                );

                if ($wo->tasks()->count() === 0) {
                    foreach (['Inspect and isolate the asset', 'Perform the required maintenance', 'Record readings and findings', 'Clean up and return the asset to service'] as $i => $task) {
                        WorkOrderTask::create([
                            'work_order_id' => $wo->id,
                            'sequence' => $i + 1,
                            'description' => $task,
                            'is_completed' => in_array($status, ['COMPLETED', 'CLOSED']) || ($status === 'IN_PROGRESS' && $i < 2),
                            'completed_by' => in_array($status, ['COMPLETED', 'CLOSED']) || ($status === 'IN_PROGRESS' && $i < 2) ? $tech->id : null,
                            'completed_at' => in_array($status, ['COMPLETED', 'CLOSED']) || ($status === 'IN_PROGRESS' && $i < 2) ? now() : null,
                        ]);
                    }
                }

                if ($wo->labor()->count() === 0) {
                    WorkOrderLabor::create([
                        'work_order_id' => $wo->id,
                        'user_id' => $tech->id,
                        'trade_id' => $id('trade', 'MECH'),
                        'hours' => 4,
                        'hourly_rate' => 45,
                        'work_date' => now()->toDateString(),
                        'notes' => 'Demo labour entry',
                    ]);
                }

                if (in_array($number, ['WO-DEMO-001', 'WO-DEMO-006', 'WO-DEMO-009']) && $wo->parts()->count() === 0) {
                    $item = $inventoryModels[$number === 'WO-DEMO-001' ? 'SP-003' : ($number === 'WO-DEMO-006' ? 'SP-005' : 'SP-006')];
                    $qty = $number === 'WO-DEMO-001' ? 2 : 1;
                    WorkOrderPart::create([
                        'work_order_id' => $wo->id,
                        'inventory_item_id' => $item->id,
                        'quantity' => $qty,
                        'unit_cost' => $item->unit_cost,
                        'total_cost' => $qty * (float) $item->unit_cost,
                        'warehouse_id' => $mainStore->id,
                        'issued_by' => $userModels['storekeeper@aab.test']->id,
                        'issued_at' => now(),
                    ]);
                }

                $wo->recalculateCosts();

                WorkOrderStatusHistory::firstOrCreate(
                    ['work_order_id' => $wo->id, 'to_status_id' => $wo->status_id],
                    [
                        'from_status_id' => null,
                        'changed_by' => $planner->id,
                        'notes' => 'Initial demo status',
                    ]
                );
            }

            // Maintenance requests
            $requests = [
                ['MR-DEMO-001', 'AST-002', 'Abnormal noise from crane 02 hoist gearbox', 'HIGH', 'pending'],
                ['MR-DEMO-002', 'AST-006', 'Workshop A lighting circuit tripping', 'MEDIUM', 'approved'],
                ['MR-DEMO-003', 'AST-004', 'Forklift 02 hydraulic oil leak', 'HIGH', 'converted'],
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
                        'approved_by' => $status === 'pending' ? null : $planner->id,
                        'approved_at' => $status === 'pending' ? null : now()->subDay(),
                    ]
                );
            }

            // Settings
            foreach ([
                ['general', 'app_name', 'AAB Shipyard CMMS', 'string'],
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
