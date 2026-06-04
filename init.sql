-- Connect to the correct database
\c homelab_db;
-- Enable the vector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 1. Create the Schema
CREATE SCHEMA IF NOT EXISTS inventory;

-- 2. Create the Products Table
CREATE TABLE IF NOT EXISTS inventory.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_name TEXT NOT NULL,
    brand_name TEXT,
    barcode_digits TEXT NOT NULL UNIQUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. (Optional) Create an index on barcode for lightning-fast lookups
CREATE INDEX IF NOT EXISTS idx_barcode ON inventory.products(barcode_digits);