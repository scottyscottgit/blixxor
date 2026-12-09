-- Migration : Barème Métier, Objectif "In the Black" & Mémoire de Prix
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS target_margin_percent NUMERIC DEFAULT 30,
ADD COLUMN IF NOT EXISTS default_op_markup NUMERIC DEFAULT 15,
ADD COLUMN IF NOT EXISTS overtime_multiplier NUMERIC DEFAULT 1.5,
ADD COLUMN IF NOT EXISTS labor_rates JSONB DEFAULT '[
  {"id": "lead", "role": "Lead Craftsman / Chef d''équipe", "hourly_rate": 85, "unit": "HR"},
  {"id": "tech", "role": "Journeyman / Ouvrier qualifié", "hourly_rate": 65, "unit": "HR"},
  {"id": "appr", "role": "Apprentice / Aide chantier", "hourly_rate": 45, "unit": "HR"},
  {"id": "urgent", "role": "Overtime / Shift Urgence de nuit", "hourly_rate": 125, "unit": "HR"}
]'::jsonb,
ADD COLUMN IF NOT EXISTS standard_items JSONB DEFAULT '[]'::jsonb;

-- Mise à jour de la ligne par défaut si elle existe déjà sans ces valeurs
UPDATE company_settings 
SET 
  target_margin_percent = COALESCE(target_margin_percent, 30),
  default_op_markup = COALESCE(default_op_markup, 15),
  overtime_multiplier = COALESCE(overtime_multiplier, 1.5),
  labor_rates = COALESCE(labor_rates, '[
    {"id": "lead", "role": "Lead Craftsman / Chef d''équipe", "hourly_rate": 85, "unit": "HR"},
    {"id": "tech", "role": "Journeyman / Ouvrier qualifié", "hourly_rate": 65, "unit": "HR"},
    {"id": "appr", "role": "Apprentice / Aide chantier", "hourly_rate": 45, "unit": "HR"},
    {"id": "urgent", "role": "Overtime / Shift Urgence de nuit", "hourly_rate": 125, "unit": "HR"}
  ]'::jsonb)
WHERE id = 'default';