<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Rename seeded display branding from AAB to MAN without changing
     * account emails, yard/vessel codes, employee numbers, asset serials,
     * database names or any primary/composite identifiers.
     */
    public function up(): void
    {
        $now = now();

        DB::table('settings')
            ->where('group', 'general')
            ->where('key', 'app_name')
            ->update(['value' => 'MAN Shipyard CMMS', 'updated_at' => $now]);

        DB::table('lookups')
            ->where('type', 'yard')
            ->where('code', 'AAB')
            ->update(['name' => 'MAN Shipyard', 'updated_at' => $now]);

        DB::table('vessels')
            ->where('code', 'AAB-TV-01')
            ->update([
                'name' => 'MV MAN Cendekia',
                'description' => 'Fictional training vessel owned by MAN Shipyard; all demonstration data is synthetic.',
                'updated_at' => $now,
            ]);

        $userNames = [
            'admin@aab.test' => 'MAN Chief Engineer',
            'user@aab.test' => 'MAN Technician',
            'viewer@aab.test' => 'MAN Viewer',
        ];

        foreach ($userNames as $email => $name) {
            DB::table('users')
                ->where('email', $email)
                ->update(['name' => $name, 'updated_at' => $now]);
        }

        DB::table('work_orders')
            ->where('description', 'like', '%AAB Shipyard CMMS%')
            ->update([
                'description' => DB::raw("REPLACE(description, 'AAB Shipyard CMMS', 'MAN Shipyard CMMS')"),
                'updated_at' => $now,
            ]);
    }

    public function down(): void
    {
        $now = now();

        DB::table('settings')
            ->where('group', 'general')
            ->where('key', 'app_name')
            ->where('value', 'MAN Shipyard CMMS')
            ->update(['value' => 'AAB Shipyard CMMS', 'updated_at' => $now]);

        DB::table('lookups')
            ->where('type', 'yard')
            ->where('code', 'AAB')
            ->where('name', 'MAN Shipyard')
            ->update(['name' => 'AAB Shipyard', 'updated_at' => $now]);

        DB::table('vessels')
            ->where('code', 'AAB-TV-01')
            ->where('name', 'MV MAN Cendekia')
            ->update([
                'name' => 'MV AAB Cendekia',
                'description' => 'Fictional training vessel owned by AAB Shipyard; all demonstration data is synthetic.',
                'updated_at' => $now,
            ]);

        $userNames = [
            'admin@aab.test' => 'AAB Chief Engineer',
            'user@aab.test' => 'AAB Technician',
            'viewer@aab.test' => 'AAB Viewer',
        ];

        foreach ($userNames as $email => $name) {
            DB::table('users')
                ->where('email', $email)
                ->where('name', str_replace('AAB', 'MAN', $name))
                ->update(['name' => $name, 'updated_at' => $now]);
        }

        DB::table('work_orders')
            ->where('description', 'like', '%MAN Shipyard CMMS%')
            ->update([
                'description' => DB::raw("REPLACE(description, 'MAN Shipyard CMMS', 'AAB Shipyard CMMS')"),
                'updated_at' => $now,
            ]);
    }
};
