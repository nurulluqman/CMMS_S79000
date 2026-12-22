<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('yard_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->foreignId('location_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('assets')->nullOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->foreignId('status_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->foreignId('criticality_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->foreignId('meter_type_id')->nullable()->constrained('lookups')->nullOnDelete();
            $table->string('code', 50)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->string('manufacturer')->nullable();
            $table->string('model')->nullable();
            $table->string('serial_no')->nullable();
            $table->date('purchase_date')->nullable();
            $table->date('warranty_expiry')->nullable();
            $table->decimal('current_meter', 14, 2)->nullable();
            $table->string('qr_token', 64)->nullable()->unique();
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('asset_meters', function (Blueprint $table) {
            $table->id();
            $table->foreignId('asset_id')->constrained()->cascadeOnDelete();
            $table->decimal('reading', 14, 2);
            $table->date('reading_date');
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('asset_meters');
        Schema::dropIfExists('assets');
    }
};
