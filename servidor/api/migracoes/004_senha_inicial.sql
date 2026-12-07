-- Conta criada pela escola (ou senha refeita): a pessoa precisa criar a própria
-- senha antes de usar o StudyFlow.
ALTER TABLE usuarios ADD COLUMN trocar_senha boolean NOT NULL DEFAULT false;
-- Quem cadastrou a conta
ALTER TABLE usuarios ADD COLUMN criado_por bigint REFERENCES usuarios(id) ON DELETE SET NULL;
