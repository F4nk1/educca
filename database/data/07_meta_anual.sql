-- ==============================================================================
-- Datos iniciales: meta_anual (Metas anuales MINAM 2026)
-- ==============================================================================

INSERT INTO meta_anual (anio, actividad_minam, indicador, meta_programada, presupuesto) VALUES
    (2026, 'PAC',     'Comerciantes y vecinos capacitados en segregación y reciclaje', 300, 18500.00),
    (2026, 'PAJ',     'Promotores ambientales juveniles formados y acreditados',       120, 12000.00),
    (2026, 'PAE',     'Promotores ambientales escolares capacitados',                  200, 15000.00),
    (2026, 'CAMPANA', 'Campañas municipales de ecoeficiencia y reciclaje inclusivo',    12, 24000.00)
ON CONFLICT (anio, actividad_minam, indicador) DO NOTHING;
