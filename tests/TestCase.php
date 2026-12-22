<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Str;

abstract class TestCase extends BaseTestCase
{
    /** @var array{chief: string, technician: string, viewer: string}|null */
    private static ?array $demoPasswords = null;

    protected function setUp(): void
    {
        parent::setUp();

        // Test-only, run-random synthetic passwords so seeded demo password
        // values never need to be stored in the repository.
        self::$demoPasswords ??= [
            'chief' => Str::password(24),
            'technician' => Str::password(24),
            'viewer' => Str::password(24),
        ];

        config(['demo.passwords' => self::$demoPasswords]);
    }

    protected function demoPassword(string $role): string
    {
        return self::$demoPasswords[$role];
    }
}
