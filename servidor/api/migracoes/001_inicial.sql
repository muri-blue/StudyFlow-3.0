-- StudyFlow — tabelas iniciais
-- Cada arquivo desta pasta roda UMA vez, em ordem (ver migrar.py).

-- Escolas da rede municipal
CREATE TABLE escolas (
    id          text PRIMARY KEY,              -- ex.: "pedroivo"
    nome        text NOT NULL
);

-- Turmas (ex.: "pedroivo-8a" = 8º ano A da EMEB Pedro Ivo)
CREATE TABLE turmas (
    id          text PRIMARY KEY,
    escola_id   text NOT NULL REFERENCES escolas(id),
    nome        text NOT NULL,                 -- "8º ano A"
    serie       smallint NOT NULL CHECK (serie BETWEEN 1 AND 9),
    ano_letivo  smallint NOT NULL DEFAULT extract(year FROM now())
);
CREATE INDEX turmas_escola ON turmas (escola_id);

-- Contas: alunos, professores, Secretaria e admin
CREATE TABLE usuarios (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    matricula       text NOT NULL,
    senha_hash      text,                      -- argon2; NULL = ainda sem senha (precisa criar)
    nome            text NOT NULL,
    papel           text NOT NULL DEFAULT 'Aluno(a)',
    acessos         text[] NOT NULL DEFAULT '{aluno}'
                    CHECK (acessos <@ ARRAY['aluno','professor','secretaria']::text[] AND cardinality(acessos) > 0),
    escola_id       text REFERENCES escolas(id),
    turma_id        text REFERENCES turmas(id),  -- turma do aluno
    demo            boolean NOT NULL DEFAULT false,
    ativo           boolean NOT NULL DEFAULT true,
    criado_em       timestamptz NOT NULL DEFAULT now(),
    ultimo_acesso   timestamptz
);
CREATE UNIQUE INDEX usuarios_matricula ON usuarios (lower(matricula));
CREATE INDEX usuarios_turma ON usuarios (turma_id);

-- Turmas de cada professor(a)
CREATE TABLE professor_turmas (
    usuario_id  bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    turma_id    text NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
    PRIMARY KEY (usuario_id, turma_id)
);

-- Sessões de login (guarda só o resumo do código, nunca o código em si)
CREATE TABLE sessoes (
    token_hash  bytea PRIMARY KEY,
    usuario_id  bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    criada_em   timestamptz NOT NULL DEFAULT now(),
    expira_em   timestamptz NOT NULL,
    usada_em    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX sessoes_usuario ON sessoes (usuario_id);
CREATE INDEX sessoes_expira ON sessoes (expira_em);

-- Tentativas de login erradas (para travar quem tenta adivinhar senha)
CREATE TABLE login_falhas (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    matricula   text NOT NULL,
    ip          inet,
    quando      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_falhas_matricula ON login_falhas (lower(matricula), quando);
CREATE INDEX login_falhas_ip ON login_falhas (ip, quando);

-- Dados do aluno: uma linha por chave (as mesmas chaves do Dados.salvar no site)
CREATE TABLE dados_aluno (
    usuario_id      bigint NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    chave           text NOT NULL CHECK (chave !~ '^__' AND length(chave) <= 100),
    valor           jsonb NOT NULL,
    atualizado_em   timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (usuario_id, chave)
);

-- Eventos que o professor cria para a turma (aparecem no calendário dos alunos)
CREATE TABLE eventos_turma (
    id              text PRIMARY KEY,
    turma_id        text NOT NULL REFERENCES turmas(id) ON DELETE CASCADE,
    professor_id    bigint REFERENCES usuarios(id) ON DELETE SET NULL,
    professor_nome  text NOT NULL,
    titulo          text NOT NULL CHECK (length(titulo) BETWEEN 1 AND 200),
    data            date NOT NULL,
    hora            text NOT NULL DEFAULT '',
    materia         text NOT NULL DEFAULT '',
    tipo            text NOT NULL DEFAULT 'tarefa',
    prioridade      text NOT NULL DEFAULT 'media',
    criado_em       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX eventos_turma_turma ON eventos_turma (turma_id, data);

-- As 4 escolas da rede municipal de Santa Rosa do Sul
INSERT INTO escolas (id, nome) VALUES
    ('pedroivo', 'EMEB Governador Pedro Ivo Campos'),
    ('alzira',   'EMEB Alzira Ramos de Souza'),
    ('hercilio', 'EMEB Professor Hercílio de Faveri'),
    ('anaregis', 'EMEB Ana Régis Arantes');
