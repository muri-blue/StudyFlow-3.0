-- Turmas usadas pelas contas de teste (8º ano A e B da EMEB Pedro Ivo).
-- As demais turmas entram com os painéis (F4) ou com a lista real da Secretaria.
INSERT INTO turmas (id, escola_id, nome, serie, ano_letivo) VALUES
    ('pedroivo-8a', 'pedroivo', '8º ano A', 8, 2026),
    ('pedroivo-8b', 'pedroivo', '8º ano B', 8, 2026)
ON CONFLICT (id) DO NOTHING;
