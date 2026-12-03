<?php

use App\Http\Controllers\AssetController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\MaintenancePlanController;
use App\Http\Controllers\MaintenanceRequestController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\Settings\AuditController;
use App\Http\Controllers\Settings\MasterDataController;
use App\Http\Controllers\Settings\RoleController;
use App\Http\Controllers\Settings\UserController;
use App\Http\Controllers\WorkOrderController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('dashboard')
        : redirect()->route('login');
});

Route::middleware(['auth', 'active'])->group(function () {
    Route::get('/dashboard', DashboardController::class)
        ->middleware('permission:dashboard.view')
        ->name('dashboard');

    // Assets
    Route::get('/assets', [AssetController::class, 'index'])
        ->middleware('permission:assets.view')->name('assets.index');
    Route::middleware('permission:assets.create')->group(function () {
        Route::get('/assets/create', [AssetController::class, 'create'])->name('assets.create');
        Route::post('/assets', [AssetController::class, 'store'])->name('assets.store');
    });
    Route::middleware('permission:assets.view')->group(function () {
        Route::get('/assets/{asset}', [AssetController::class, 'show'])->name('assets.show');
    });
    Route::middleware('permission:assets.update')->group(function () {
        Route::get('/assets/{asset}/edit', [AssetController::class, 'edit'])->name('assets.edit');
        Route::put('/assets/{asset}', [AssetController::class, 'update'])->name('assets.update');
        Route::post('/assets/{asset}/meters', [AssetController::class, 'addMeter'])->name('assets.meters.store');
    });
    Route::delete('/assets/{asset}', [AssetController::class, 'destroy'])
        ->middleware('permission:assets.delete')->name('assets.destroy');

    // Work orders
    Route::get('/work-orders', [WorkOrderController::class, 'index'])
        ->middleware('permission:work_orders.view')->name('work-orders.index');
    Route::middleware('permission:work_orders.create')->group(function () {
        Route::get('/work-orders/create', [WorkOrderController::class, 'create'])->name('work-orders.create');
        Route::post('/work-orders', [WorkOrderController::class, 'store'])->name('work-orders.store');
    });
    Route::middleware('permission:work_orders.view')->group(function () {
        Route::get('/work-orders/{workOrder}', [WorkOrderController::class, 'show'])->name('work-orders.show');
    });
    Route::middleware('permission:work_orders.update')->group(function () {
        Route::get('/work-orders/{workOrder}/edit', [WorkOrderController::class, 'edit'])->name('work-orders.edit');
        Route::put('/work-orders/{workOrder}', [WorkOrderController::class, 'update'])->name('work-orders.update');
        Route::post('/work-orders/{workOrder}/status', [WorkOrderController::class, 'updateStatus'])->name('work-orders.status');
        Route::post('/work-orders/{workOrder}/tasks', [WorkOrderController::class, 'addTask'])->name('work-orders.tasks.store');
        Route::post('/work-orders/{workOrder}/tasks/{task}/toggle', [WorkOrderController::class, 'toggleTask'])->name('work-orders.tasks.toggle');
        Route::post('/work-orders/{workOrder}/labor', [WorkOrderController::class, 'addLabor'])->name('work-orders.labor.store');
        Route::post('/work-orders/{workOrder}/parts', [WorkOrderController::class, 'addPart'])->name('work-orders.parts.store');
        Route::post('/work-orders/{workOrder}/attachments', [WorkOrderController::class, 'uploadAttachment'])->name('work-orders.attachments.store');
        Route::delete('/work-orders/{workOrder}/attachments/{attachment}', [WorkOrderController::class, 'deleteAttachment'])->name('work-orders.attachments.destroy');
    });
    Route::post('/work-orders/{workOrder}/approve', [WorkOrderController::class, 'approve'])
        ->middleware('permission:work_orders.approve')->name('work-orders.approve');
    Route::delete('/work-orders/{workOrder}', [WorkOrderController::class, 'destroy'])
        ->middleware('permission:work_orders.delete')->name('work-orders.destroy');

    // Maintenance requests
    Route::middleware('permission:maintenance_requests.view')->group(function () {
        Route::get('/maintenance-requests', [MaintenanceRequestController::class, 'index'])->name('maintenance-requests.index');
    });
    Route::middleware('permission:maintenance_requests.create')->group(function () {
        Route::get('/maintenance-requests/create', [MaintenanceRequestController::class, 'create'])->name('maintenance-requests.create');
        Route::post('/maintenance-requests', [MaintenanceRequestController::class, 'store'])->name('maintenance-requests.store');
    });
    Route::middleware('permission:maintenance_requests.approve')->group(function () {
        Route::post('/maintenance-requests/{maintenanceRequest}/approve', [MaintenanceRequestController::class, 'approve'])->name('maintenance-requests.approve');
        Route::post('/maintenance-requests/{maintenanceRequest}/reject', [MaintenanceRequestController::class, 'reject'])->name('maintenance-requests.reject');
    });

    // Preventive maintenance plans
    Route::middleware('permission:pm_plans.view')->group(function () {
        Route::get('/pm-plans', [MaintenancePlanController::class, 'index'])->name('pm-plans.index');
    });
    Route::middleware('permission:pm_plans.create')->group(function () {
        Route::get('/pm-plans/create', [MaintenancePlanController::class, 'create'])->name('pm-plans.create');
        Route::post('/pm-plans', [MaintenancePlanController::class, 'store'])->name('pm-plans.store');
    });
    Route::middleware('permission:pm_plans.update')->group(function () {
        Route::get('/pm-plans/{pmPlan}/edit', [MaintenancePlanController::class, 'edit'])->name('pm-plans.edit');
        Route::put('/pm-plans/{pmPlan}', [MaintenancePlanController::class, 'update'])->name('pm-plans.update');
    });
    Route::middleware('permission:pm_plans.generate')->group(function () {
        Route::post('/pm-plans/{pmPlan}/generate', [MaintenancePlanController::class, 'generate'])->name('pm-plans.generate');
    });
    Route::delete('/pm-plans/{pmPlan}', [MaintenancePlanController::class, 'destroy'])
        ->middleware('permission:pm_plans.delete')->name('pm-plans.destroy');

    // Inventory
    Route::get('/inventory', [InventoryController::class, 'index'])
        ->middleware('permission:inventory.view')->name('inventory.index');
    Route::middleware('permission:inventory.create')->group(function () {
        Route::get('/inventory/create', [InventoryController::class, 'create'])->name('inventory.create');
        Route::post('/inventory', [InventoryController::class, 'store'])->name('inventory.store');
    });
    Route::middleware('permission:inventory.view')->group(function () {
        Route::get('/inventory/{inventory}', [InventoryController::class, 'show'])->name('inventory.show');
    });
    Route::middleware('permission:inventory.update')->group(function () {
        Route::get('/inventory/{inventory}/edit', [InventoryController::class, 'edit'])->name('inventory.edit');
        Route::put('/inventory/{inventory}', [InventoryController::class, 'update'])->name('inventory.update');
    });
    Route::post('/inventory/{inventory}/movement', [InventoryController::class, 'movement'])
        ->middleware('permission:inventory.adjust')->name('inventory.movement');
    Route::delete('/inventory/{inventory}', [InventoryController::class, 'destroy'])
        ->middleware('permission:inventory.delete')->name('inventory.destroy');

    // Reports
    Route::get('/reports', [ReportController::class, 'index'])
        ->middleware('permission:reports.view')->name('reports.index');
    Route::get('/reports/export', [ReportController::class, 'export'])
        ->middleware('permission:reports.export')->name('reports.export');

    // Settings
    Route::redirect('/settings', '/settings/users')->name('settings.index');

    Route::middleware('permission:settings.users.view')->group(function () {
        Route::get('/settings/users', [UserController::class, 'index'])->name('settings.users.index');
    });
    Route::middleware('permission:settings.users.manage')->group(function () {
        Route::get('/settings/users/create', [UserController::class, 'create'])->name('settings.users.create');
        Route::post('/settings/users', [UserController::class, 'store'])->name('settings.users.store');
        Route::get('/settings/users/{user}/edit', [UserController::class, 'edit'])->name('settings.users.edit');
        Route::put('/settings/users/{user}', [UserController::class, 'update'])->name('settings.users.update');
        Route::delete('/settings/users/{user}', [UserController::class, 'destroy'])->name('settings.users.destroy');
        Route::post('/settings/users/{user}/reset-password', [UserController::class, 'resetPassword'])->name('settings.users.reset-password');
    });

    Route::middleware('permission:settings.roles.view')->group(function () {
        Route::get('/settings/roles', [RoleController::class, 'index'])->name('settings.roles.index');
        Route::get('/settings/roles/{role}/edit', [RoleController::class, 'edit'])->name('settings.roles.edit');
    });
    Route::middleware('permission:settings.roles.manage')->group(function () {
        Route::post('/settings/roles', [RoleController::class, 'store'])->name('settings.roles.store');
        Route::put('/settings/roles/{role}', [RoleController::class, 'update'])->name('settings.roles.update');
    });

    Route::middleware('permission:settings.master_data.view')->group(function () {
        Route::get('/settings/master-data/{type}', [MasterDataController::class, 'index'])->name('settings.master-data.index');
        Route::get('/settings/master-data/{type}/export', [MasterDataController::class, 'export'])->name('settings.master-data.export');
    });
    Route::middleware('permission:settings.master_data.manage')->group(function () {
        Route::post('/settings/master-data/{type}', [MasterDataController::class, 'store'])->name('settings.master-data.store');
        Route::put('/settings/master-data/{type}/{lookup}', [MasterDataController::class, 'update'])->name('settings.master-data.update');
        Route::delete('/settings/master-data/{type}/{lookup}', [MasterDataController::class, 'destroy'])->name('settings.master-data.destroy');
    });

    Route::get('/settings/audit', [AuditController::class, 'index'])
        ->middleware('permission:settings.audit.view')->name('settings.audit.index');

    // Profile
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');
});

require __DIR__.'/auth.php';
