<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vessels', function (Blueprint $table) {
            $table->id();
            $table->string('code', 50)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        Schema::table('assets', function (Blueprint $table) {
            $table->foreignId('vessel_id')->nullable()->after('yard_id')->constrained('vessels')->nullOnDelete();
        });

        Schema::table('maintenance_plans', function (Blueprint $table) {
            $table->decimal('meter_interval_hours', 14, 2)->nullable()->after('last_meter');
            $table->string('source_label')->nullable()->after('instructions');
        });

        Schema::table('work_orders', function (Blueprint $table) {
            $table->unsignedBigInteger('active_plan_key')->nullable()->after('maintenance_plan_id');
            $table->timestamp('submitted_at')->nullable()->after('actual_end');
            $table->text('return_reason')->nullable()->after('submitted_at');
            $table->decimal('actual_hours', 8, 2)->nullable()->after('return_reason');
            $table->decimal('actual_meter', 14, 2)->nullable()->after('actual_hours');
            $table->text('completion_notes')->nullable()->after('actual_meter');
            $table->unique('active_plan_key', 'work_orders_active_plan_key_unique');
            $table->index('maintenance_plan_id', 'work_orders_maintenance_plan_id_index');
        });

        // Existing production (MySQL) and review (PostgreSQL) databases must
        // allow a genuinely missing meter reading instead of silently using 0.
        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE assets MODIFY current_meter DECIMAL(14,2) NULL DEFAULT NULL');
        } elseif (DB::getDriverName() === 'pgsql') {
            DB::statement('ALTER TABLE assets ALTER COLUMN current_meter DROP NOT NULL');
            DB::statement('ALTER TABLE assets ALTER COLUMN current_meter DROP DEFAULT');
        }

        if (in_array(DB::getDriverName(), ['mysql', 'pgsql'], true)) {
            DB::statement('ALTER TABLE maintenance_plans ADD CONSTRAINT maintenance_plans_interval_positive CHECK (interval_value > 0)');
            DB::statement('ALTER TABLE maintenance_plans ADD CONSTRAINT maintenance_plans_meter_interval_positive CHECK (meter_interval_hours IS NULL OR meter_interval_hours > 0)');
            DB::statement('ALTER TABLE inventory_items ADD CONSTRAINT inventory_items_stock_nonnegative CHECK (current_stock >= 0)');
            DB::statement('ALTER TABLE work_order_parts ADD CONSTRAINT work_order_parts_quantity_positive CHECK (quantity > 0)');
            DB::statement('ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_quantity_nonzero CHECK (quantity <> 0)');
        }
    }

    public function down(): void
    {
        if (in_array(DB::getDriverName(), ['mysql', 'pgsql'], true)) {
            DB::statement('ALTER TABLE stock_movements DROP CONSTRAINT stock_movements_quantity_nonzero');
            DB::statement('ALTER TABLE work_order_parts DROP CONSTRAINT work_order_parts_quantity_positive');
            DB::statement('ALTER TABLE inventory_items DROP CONSTRAINT inventory_items_stock_nonnegative');
            DB::statement('ALTER TABLE maintenance_plans DROP CONSTRAINT maintenance_plans_meter_interval_positive');
            DB::statement('ALTER TABLE maintenance_plans DROP CONSTRAINT maintenance_plans_interval_positive');
        }

        Schema::table('work_orders', function (Blueprint $table) {
            $table->dropUnique('work_orders_active_plan_key_unique');
            $table->dropIndex('work_orders_maintenance_plan_id_index');
            $table->dropColumn([
                'active_plan_key', 'submitted_at', 'return_reason',
                'actual_hours', 'actual_meter', 'completion_notes',
            ]);
        });

        Schema::table('maintenance_plans', function (Blueprint $table) {
            $table->dropColumn(['meter_interval_hours', 'source_label']);
        });

        Schema::table('assets', function (Blueprint $table) {
            $table->dropConstrainedForeignId('vessel_id');
        });

        Schema::dropIfExists('vessels');
    }
};
