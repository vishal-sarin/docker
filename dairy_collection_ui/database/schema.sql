-- Automatic Milk Collection Software (AMCS) - PostgreSQL Schema
-- Compatible with Azure Database for PostgreSQL Flexible Server (PaaS)

CREATE TABLE IF NOT EXISTS dairy_settings (
    id SERIAL PRIMARY KEY,
    dairy_name VARCHAR(150) NOT NULL DEFAULT 'Shree Krishna Milk Producers Co-op Society',
    dairy_code VARCHAR(50) NOT NULL DEFAULT 'AMCS-001',
    address VARCHAR(255) DEFAULT 'Main Road, Anand, Gujarat',
    phone VARCHAR(30) DEFAULT '+91 98765 43210',
    default_language VARCHAR(10) NOT NULL DEFAULT 'en',
    snf_constant_a NUMERIC(6, 4) NOT NULL DEFAULT 0.2500,
    snf_constant_b NUMERIC(6, 4) NOT NULL DEFAULT 0.2100,
    snf_constant_c NUMERIC(6, 4) NOT NULL DEFAULT 0.3600,
    scale_port VARCHAR(30) DEFAULT 'COM3 (9600 baud)',
    analyzer_port VARCHAR(30) DEFAULT 'COM4 (9600 baud)',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farmers (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    phone VARCHAR(30),
    village VARCHAR(100),
    default_milk_type VARCHAR(20) NOT NULL DEFAULT 'cow',
    bank_name VARCHAR(100),
    account_number VARCHAR(50),
    ifsc_code VARCHAR(20),
    opening_balance NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_configs (
    id SERIAL PRIMARY KEY,
    milk_type VARCHAR(20) NOT NULL UNIQUE, -- 'cow', 'buffalo', 'mix'
    pricing_mode VARCHAR(30) NOT NULL DEFAULT 'fat_snf', -- 'fat_snf', 'fat_only', 'matrix'
    fat_rate_per_kg NUMERIC(10, 2) NOT NULL DEFAULT 360.00,
    snf_rate_per_kg NUMERIC(10, 2) NOT NULL DEFAULT 240.00,
    fat_point_rate NUMERIC(10, 2) NOT NULL DEFAULT 7.50,
    min_fat NUMERIC(4, 2) NOT NULL DEFAULT 2.50,
    max_fat NUMERIC(4, 2) NOT NULL DEFAULT 10.00,
    min_snf NUMERIC(4, 2) NOT NULL DEFAULT 7.00,
    max_snf NUMERIC(4, 2) NOT NULL DEFAULT 10.00,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_matrix (
    id SERIAL PRIMARY KEY,
    milk_type VARCHAR(20) NOT NULL,
    fat NUMERIC(4, 1) NOT NULL,
    snf NUMERIC(4, 1) NOT NULL,
    rate_per_litre NUMERIC(10, 2) NOT NULL,
    UNIQUE (milk_type, fat, snf)
);

CREATE TABLE IF NOT EXISTS milk_collections (
    id SERIAL PRIMARY KEY,
    collection_date DATE NOT NULL,
    shift VARCHAR(15) NOT NULL, -- 'morning', 'evening'
    farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
    milk_type VARCHAR(20) NOT NULL, -- 'cow', 'buffalo', 'mix'
    litres NUMERIC(10, 2) NOT NULL,
    fat NUMERIC(5, 2) NOT NULL,
    snf NUMERIC(5, 2) NOT NULL,
    clr NUMERIC(5, 2),
    rate_per_litre NUMERIC(10, 2) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    entry_mode VARCHAR(20) NOT NULL DEFAULT 'manual', -- 'manual', 'auto_hardware'
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_collections_date_shift ON milk_collections (collection_date, shift);
CREATE INDEX IF NOT EXISTS idx_collections_farmer ON milk_collections (farmer_id);

CREATE TABLE IF NOT EXISTS local_sales (
    id SERIAL PRIMARY KEY,
    sale_date DATE NOT NULL,
    shift VARCHAR(15) NOT NULL,
    customer_name VARCHAR(150) NOT NULL,
    milk_type VARCHAR(20) NOT NULL DEFAULT 'cow',
    litres NUMERIC(10, 2) NOT NULL,
    rate_per_litre NUMERIC(10, 2) NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'paid', -- 'paid', 'credit'
    notes VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS farmer_transactions (
    id SERIAL PRIMARY KEY,
    tx_date DATE NOT NULL,
    farmer_id INTEGER NOT NULL REFERENCES farmers(id) ON DELETE RESTRICT,
    tx_type VARCHAR(30) NOT NULL, -- 'payout', 'advance', 'feed_deduction', 'bonus'
    amount NUMERIC(12, 2) NOT NULL,
    payment_mode VARCHAR(30) DEFAULT 'cash', -- 'cash', 'bank_transfer', 'upi'
    remarks VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_farmer_tx_farmer ON farmer_transactions (farmer_id, tx_date);
