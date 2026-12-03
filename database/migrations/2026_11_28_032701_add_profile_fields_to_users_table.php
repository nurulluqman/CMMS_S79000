<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('yard_id')->nullable()->after('id')->constrained('lookups')->nullOnDelete();
            $table->foreignId('department_id')->nullable()->after('yard_id')->constrained('lookups')->nullOnDelete();
            $table->string('employee_no', 50)->nullable()->unique()->after('email');
            $table->string('phone', 50)->nullable()->after('employee_no');
            $table->boolean('is_active')->default(true)->after('phone');
            $table->timestamp('last_login_at')->nullable()->after('is_active');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('yard_id');
            $table->dropConstrainedForeignId('department_id');
            $table->dropColumn(['employee_no', 'phone', 'is_active', 'last_login_at']);
        });
    }
};
