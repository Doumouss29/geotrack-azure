CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS base44_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  entity text NOT NULL,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_date timestamptz NOT NULL DEFAULT now(),
  updated_date timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_base44_records_entity ON base44_records(entity);
CREATE INDEX IF NOT EXISTS idx_base44_records_data_gin ON base44_records USING gin(data jsonb_path_ops);

-- Catégories par défaut, optionnelles
INSERT INTO base44_records(entity, data)
SELECT 'TicketCategory', x
FROM jsonb_array_elements('[
  {"name":"Collecte QField","description":"Tickets liés à la collecte QField","is_active":true,"order":1},
  {"name":"Plugin Traitement","description":"Tickets liés au plugin de traitement","is_active":true,"order":2},
  {"name":"Plugin CartoFlow","description":"Tickets liés au plugin CartoFlow","is_active":true,"order":3},
  {"name":"Plugin Shapify","description":"Tickets liés au plugin Shapify","is_active":true,"order":4}
]'::jsonb) AS x
WHERE NOT EXISTS (SELECT 1 FROM base44_records WHERE entity = 'TicketCategory');
