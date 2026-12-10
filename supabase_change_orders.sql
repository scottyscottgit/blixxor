-- ========================================================
-- BLIXXOR - OPTION A : TABLE DES AVENANTS EXPRESS (CHANGE ORDERS)
-- ========================================================

CREATE TABLE IF NOT EXISTS project_change_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    order_number INT NOT NULL DEFAULT 1,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Chiffrage déterministe
    total_hours NUMERIC(10, 2) NOT NULL DEFAULT 0,
    hourly_rate NUMERIC(10, 2) NOT NULL DEFAULT 48.00,
    material_cost NUMERIC(10, 2) NOT NULL DEFAULT 0,
    selling_price NUMERIC(10, 2) NOT NULL DEFAULT 0,
    margin_pct NUMERIC(5, 2) NOT NULL DEFAULT 30.00,
    
    -- Statut & Signature légale sur site
    status VARCHAR(50) NOT NULL DEFAULT 'draft', -- 'draft', 'signed', 'rejected'
    signer_name VARCHAR(255),
    signature_data TEXT, -- Image de la signature tracée au doigt (base64)
    signed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Index pour requêtes ultra-rapides sur mobile
CREATE INDEX IF NOT EXISTS idx_change_orders_project_id ON project_change_orders(project_id);

-- Activation Row Level Security (RLS)
ALTER TABLE project_change_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access on change orders"
    ON project_change_orders FOR SELECT
    USING (true);

CREATE POLICY "Allow public insert on change orders"
    ON project_change_orders FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow public update on change orders"
    ON project_change_orders FOR UPDATE
    USING (true);