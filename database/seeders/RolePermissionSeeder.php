<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $permissions = [
            'dashboard.view',

            'assets.view', 'assets.create', 'assets.update', 'assets.delete',

            'work_orders.view', 'work_orders.create', 'work_orders.update',
            'work_orders.delete', 'work_orders.approve', 'work_orders.assign',
            'work_orders.close',

            'maintenance_requests.view', 'maintenance_requests.create',
            'maintenance_requests.approve',

            'pm_plans.view', 'pm_plans.create', 'pm_plans.update',
            'pm_plans.delete', 'pm_plans.generate',

            'inventory.view', 'inventory.create', 'inventory.update',
            'inventory.delete', 'inventory.adjust',

            'reports.view', 'reports.cost.view', 'reports.export',

            'settings.users.view', 'settings.users.manage',
            'settings.roles.view', 'settings.roles.manage',
            'settings.master_data.view', 'settings.master_data.manage',
            'settings.audit.view',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        $roles = [
            'Super Admin' => $permissions,
            'Yard Manager' => [
                'dashboard.view',
                'assets.view', 'assets.update',
                'work_orders.view', 'work_orders.approve', 'work_orders.assign', 'work_orders.close',
                'maintenance_requests.view', 'maintenance_requests.approve',
                'pm_plans.view', 'pm_plans.generate',
                'inventory.view',
                'reports.view', 'reports.cost.view', 'reports.export',
                'settings.users.view', 'settings.master_data.view', 'settings.audit.view',
            ],
            'Maintenance Manager' => [
                'dashboard.view',
                'assets.view', 'assets.create', 'assets.update', 'assets.delete',
                'work_orders.view', 'work_orders.create', 'work_orders.update', 'work_orders.delete',
                'work_orders.approve', 'work_orders.assign', 'work_orders.close',
                'maintenance_requests.view', 'maintenance_requests.create', 'maintenance_requests.approve',
                'pm_plans.view', 'pm_plans.create', 'pm_plans.update', 'pm_plans.delete', 'pm_plans.generate',
                'inventory.view',
                'reports.view', 'reports.cost.view', 'reports.export',
                'settings.master_data.view',
            ],
            'Supervisor' => [
                'dashboard.view',
                'assets.view', 'assets.create', 'assets.update',
                'work_orders.view', 'work_orders.create', 'work_orders.update', 'work_orders.assign', 'work_orders.close',
                'maintenance_requests.view', 'maintenance_requests.create', 'maintenance_requests.approve',
                'pm_plans.view', 'pm_plans.create', 'pm_plans.update', 'pm_plans.generate',
                'inventory.view',
                'reports.view',
            ],
            'Technician' => [
                'dashboard.view',
                'assets.view',
                'work_orders.view', 'work_orders.update',
                'maintenance_requests.view', 'maintenance_requests.create',
                'pm_plans.view',
                'inventory.view',
            ],
            'Storekeeper' => [
                'dashboard.view',
                'assets.view',
                'work_orders.view',
                'inventory.view', 'inventory.create', 'inventory.update', 'inventory.delete', 'inventory.adjust',
                'reports.view', 'reports.export',
                'settings.master_data.view',
            ],
            'Procurement Officer' => [
                'dashboard.view',
                'assets.view',
                'work_orders.view',
                'inventory.view', 'inventory.update', 'inventory.adjust',
                'reports.view', 'reports.export',
                'settings.master_data.view',
            ],
            'Auditor' => [
                'dashboard.view',
                'assets.view',
                'work_orders.view',
                'maintenance_requests.view',
                'pm_plans.view',
                'inventory.view',
                'reports.view', 'reports.export',
                'settings.audit.view',
            ],
        ];

        foreach ($roles as $name => $rolePermissions) {
            $role = Role::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
            $role->syncPermissions($rolePermissions);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
