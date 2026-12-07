-- Número que sobe a cada gravação nos dados da conta. O site compara com o
-- que tem guardado para saber se outro aparelho mudou alguma coisa.
ALTER TABLE usuarios ADD COLUMN dados_versao bigint NOT NULL DEFAULT 0;
