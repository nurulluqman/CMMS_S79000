<?php

return [
    'types' => [
        'yard' => [
            'label' => 'Yards',
            'singular' => 'Yard',
            'description' => 'Shipyard sites and operating locations.',
            'parent' => null,
            'meta' => [],
        ],
        'department' => [
            'label' => 'Departments',
            'singular' => 'Department',
            'description' => 'Departments within a yard.',
            'parent' => 'yard',
            'meta' => [],
        ],
        'location' => [
            'label' => 'Locations',
            'singular' => 'Location',
            'description' => 'Physical locations such as docks, workshops and berths.',
            'parent' => 'yard',
            'meta' => [],
        ],
        'warehouse' => [
            'label' => 'Warehouses',
            'singular' => 'Warehouse',
            'description' => 'Stores and warehouses for spare parts.',
            'parent' => 'yard',
            'meta' => [],
        ],
        'supplier' => [
            'label' => 'Suppliers',
            'singular' => 'Supplier',
            'description' => 'External suppliers and vendors.',
            'parent' => null,
            'meta' => ['contact_person', 'phone', 'email', 'address'],
        ],
        'asset_category' => [
            'label' => 'Asset Categories',
            'singular' => 'Asset Category',
            'description' => 'Categories used to classify assets.',
            'parent' => null,
            'meta' => [],
        ],
        'asset_status' => [
            'label' => 'Asset Statuses',
            'singular' => 'Asset Status',
            'description' => 'Operational states for assets.',
            'parent' => null,
            'meta' => [],
        ],
        'criticality' => [
            'label' => 'Criticalities',
            'singular' => 'Criticality',
            'description' => 'Criticality levels for assets and work orders.',
            'parent' => null,
            'meta' => [],
        ],
        'meter_type' => [
            'label' => 'Meter Types',
            'singular' => 'Meter Type',
            'description' => 'Measurement types for asset meters.',
            'parent' => null,
            'meta' => [],
        ],
        'work_order_type' => [
            'label' => 'Work Order Types',
            'singular' => 'Work Order Type',
            'description' => 'Corrective, preventive, emergency and inspection work.',
            'parent' => null,
            'meta' => [],
        ],
        'work_order_status' => [
            'label' => 'Work Order Statuses',
            'singular' => 'Work Order Status',
            'description' => 'Statuses used in the work-order workflow.',
            'parent' => null,
            'meta' => [],
        ],
        'priority' => [
            'label' => 'Priorities',
            'singular' => 'Priority',
            'description' => 'Priority levels for maintenance work.',
            'parent' => null,
            'meta' => [],
        ],
        'trade' => [
            'label' => 'Trades',
            'singular' => 'Trade',
            'description' => 'Labour trades and disciplines.',
            'parent' => null,
            'meta' => [],
        ],
        'failure_code' => [
            'label' => 'Failure Codes',
            'singular' => 'Failure Code',
            'description' => 'Standard failure codes for analysis.',
            'parent' => null,
            'meta' => [],
        ],
        'maintenance_frequency' => [
            'label' => 'Maintenance Frequencies',
            'singular' => 'Maintenance Frequency',
            'description' => 'Common maintenance intervals.',
            'parent' => null,
            'meta' => [],
        ],
        'inventory_category' => [
            'label' => 'Inventory Categories',
            'singular' => 'Inventory Category',
            'description' => 'Categories for spare parts and consumables.',
            'parent' => null,
            'meta' => [],
        ],
        'uom' => [
            'label' => 'Units of Measure',
            'singular' => 'Unit of Measure',
            'description' => 'Units used for inventory quantities.',
            'parent' => null,
            'meta' => [],
        ],
        'document_category' => [
            'label' => 'Document Categories',
            'singular' => 'Document Category',
            'description' => 'Categories for manuals, certificates and reports.',
            'parent' => null,
            'meta' => [],
        ],
    ],

    'references' => [
        'yard' => [
            ['table' => 'users', 'column' => 'yard_id'],
            ['table' => 'assets', 'column' => 'yard_id'],
        ],
        'department' => [
            ['table' => 'users', 'column' => 'department_id'],
            ['table' => 'assets', 'column' => 'department_id'],
            ['table' => 'maintenance_requests', 'column' => 'department_id'],
        ],
        'location' => [
            ['table' => 'assets', 'column' => 'location_id'],
        ],
        'warehouse' => [
            ['table' => 'inventory_items', 'column' => 'warehouse_id'],
            ['table' => 'stock_movements', 'column' => 'warehouse_id'],
        ],
        'asset_category' => [
            ['table' => 'assets', 'column' => 'category_id'],
        ],
        'asset_status' => [
            ['table' => 'assets', 'column' => 'status_id'],
        ],
        'criticality' => [
            ['table' => 'assets', 'column' => 'criticality_id'],
        ],
        'meter_type' => [
            ['table' => 'assets', 'column' => 'meter_type_id'],
        ],
        'work_order_type' => [
            ['table' => 'work_orders', 'column' => 'type_id'],
        ],
        'work_order_status' => [
            ['table' => 'work_orders', 'column' => 'status_id'],
        ],
        'priority' => [
            ['table' => 'work_orders', 'column' => 'priority_id'],
            ['table' => 'maintenance_plans', 'column' => 'priority_id'],
            ['table' => 'maintenance_requests', 'column' => 'priority_id'],
        ],
        'trade' => [
            ['table' => 'work_order_labor', 'column' => 'trade_id'],
        ],
        'inventory_category' => [
            ['table' => 'inventory_items', 'column' => 'category_id'],
        ],
        'uom' => [
            ['table' => 'inventory_items', 'column' => 'uom_id'],
        ],
        'document_category' => [
            ['table' => 'documents', 'column' => 'category_id'],
        ],
    ],
];
