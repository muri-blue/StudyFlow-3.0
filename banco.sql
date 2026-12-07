--
-- PostgreSQL database dump
--

\restrict 8g03GBCly3zcTNon5WYAzMeOEd5QwTdkaOq87pS1kmbVTurSsfsLJPrsTvDZCMk

-- Dumped from database version 16.16
-- Dumped by pg_dump version 16.16

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

-- *not* creating schema, since initdb creates it


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: dados_aluno; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dados_aluno (
    usuario_id bigint NOT NULL,
    chave text NOT NULL,
    valor jsonb NOT NULL,
    atualizado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT dados_aluno_chave_check CHECK (((chave !~ '^__'::text) AND (length(chave) <= 100)))
);


--
-- Name: escolas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.escolas (
    id text NOT NULL,
    nome text NOT NULL
);


--
-- Name: eventos_turma; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.eventos_turma (
    id text NOT NULL,
    turma_id text NOT NULL,
    professor_id bigint,
    professor_nome text NOT NULL,
    titulo text NOT NULL,
    data date NOT NULL,
    hora text DEFAULT ''::text NOT NULL,
    materia text DEFAULT ''::text NOT NULL,
    tipo text DEFAULT 'tarefa'::text NOT NULL,
    prioridade text DEFAULT 'media'::text NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT eventos_turma_titulo_check CHECK (((length(titulo) >= 1) AND (length(titulo) <= 200)))
);


--
-- Name: login_falhas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.login_falhas (
    id bigint NOT NULL,
    matricula text NOT NULL,
    ip inet,
    quando timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: login_falhas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.login_falhas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.login_falhas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: migracoes_aplicadas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.migracoes_aplicadas (
    arquivo text NOT NULL,
    aplicada_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: professor_turmas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.professor_turmas (
    usuario_id bigint NOT NULL,
    turma_id text NOT NULL
);


--
-- Name: sessoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sessoes (
    token_hash bytea NOT NULL,
    usuario_id bigint NOT NULL,
    criada_em timestamp with time zone DEFAULT now() NOT NULL,
    expira_em timestamp with time zone NOT NULL,
    usada_em timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: turmas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.turmas (
    id text NOT NULL,
    escola_id text NOT NULL,
    nome text NOT NULL,
    serie smallint NOT NULL,
    ano_letivo smallint DEFAULT EXTRACT(year FROM now()) NOT NULL,
    CONSTRAINT turmas_serie_check CHECK (((serie >= 1) AND (serie <= 9)))
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id bigint NOT NULL,
    matricula text NOT NULL,
    senha_hash text,
    nome text NOT NULL,
    papel text DEFAULT 'Aluno(a)'::text NOT NULL,
    acessos text[] DEFAULT '{aluno}'::text[] NOT NULL,
    escola_id text,
    turma_id text,
    demo boolean DEFAULT false NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT now() NOT NULL,
    ultimo_acesso timestamp with time zone,
    dados_versao bigint DEFAULT 0 NOT NULL,
    trocar_senha boolean DEFAULT false NOT NULL,
    criado_por bigint,
    CONSTRAINT usuarios_acessos_check CHECK (((acessos <@ ARRAY['aluno'::text, 'professor'::text, 'secretaria'::text]) AND (cardinality(acessos) > 0)))
);


--
-- Name: usuarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuarios ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usuarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Data for Name: dados_aluno; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.dados_aluno (usuario_id, chave, valor, atualizado_em) FROM stdin;
14	estatisticas	{"acessos": 1, "eventos": 1, "carinhos": 15, "diasSeguidos": 1, "recordeSequencia": 1}	2026-12-07 19:31:31.384602+00
14	conquistas	{"evento-1": {"em": 1796671866094, "resgatada": false}, "carinho-10": {"em": 1796671889804, "resgatada": false}, "boas-vindas": {"em": 1796671696554, "resgatada": false}}	2026-12-07 19:31:31.384602+00
14	eventos	[]	2026-12-07 19:35:10.484013+00
1	aceite	{"em": "2026-12-07T18:04:21.463Z", "versao": "2026-12-07-v5"}	2026-12-07 18:04:21.997131+00
1	ultimoAcesso	"2026-12-07"	2026-12-07 19:18:45.016213+00
1	estatisticas	{"acessos": 1, "diasSeguidos": 1, "recordeSequencia": 1}	2026-12-07 19:18:45.016213+00
1	conquistas	{"boas-vindas": {"em": 1796671125125, "resgatada": false}}	2026-12-07 19:18:45.016213+00
12	aceite	{"em": "2026-12-07T19:21:05.166Z", "versao": "2026-12-07-v5"}	2026-12-07 19:21:05.502147+00
13	aceite	{"em": "2026-12-07T19:23:04.729Z", "versao": "2026-12-07-v5"}	2026-12-07 19:23:05.062909+00
14	ultimoAcesso	"2026-12-07"	2026-12-07 19:28:16.432028+00
14	aceite	{"em": "2026-12-07T19:28:29.009Z", "versao": "2026-12-07-v5"}	2026-12-07 19:28:28.876314+00
14	planos	[]	2026-12-07 19:31:17.755425+00
14	metas	[]	2026-12-07 19:31:17.755425+00
14	mascote	{"xp": 5, "itens": ["capelo", "oculos-leitura", "livro"], "energia": 80, "equipados": {"mao": "livro", "rosto": "oculos-leitura", "cabeca": "capelo", "pescoco": null}, "sabedoria": 30, "atualizado": 1796671891065, "felicidade": 100}	2026-12-07 19:31:31.384602+00
\.


--
-- Data for Name: escolas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.escolas (id, nome) FROM stdin;
pedroivo	EMEB Governador Pedro Ivo Campos
alzira	EMEB Alzira Ramos de Souza
hercilio	EMEB Professor Hercílio de Faveri
anaregis	EMEB Ana Régis Arantes
\.


--
-- Data for Name: eventos_turma; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.eventos_turma (id, turma_id, professor_id, professor_nome, titulo, data, hora, materia, tipo, prioridade, criado_em) FROM stdin;
\.


--
-- Data for Name: login_falhas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.login_falhas (id, matricula, ip, quando) FROM stdin;
7	112233	201.76.13.175	2026-12-07 19:22:29.130402+00
\.


--
-- Data for Name: migracoes_aplicadas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.migracoes_aplicadas (arquivo, aplicada_em) FROM stdin;
001_inicial.sql	2026-11-30 19:14:26.846373+00
002_contas_teste.sql	2026-11-30 19:38:51.087896+00
003_dados_versao.sql	2026-12-07 17:05:38.218645+00
004_senha_inicial.sql	2026-12-07 18:02:48.90466+00
\.


--
-- Data for Name: professor_turmas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.professor_turmas (usuario_id, turma_id) FROM stdin;
12	pedroivo-8a
\.


--
-- Data for Name: sessoes; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.sessoes (token_hash, usuario_id, criada_em, expira_em, usada_em) FROM stdin;
\\xd2e57da1c615e733d08c6fec3c601e3eb9f87f4d680676bcb6c75cdb3f0653ab	1	2026-12-07 16:47:01.186776+00	2026-12-08 04:47:01.186776+00	2026-12-07 16:47:01.538447+00
\\x9a41f7ad405056e84cb00256db89c3ed6b073ea8223a0995724a990abf3fe2c6	1	2026-12-07 16:53:45.188394+00	2026-12-08 04:53:45.188394+00	2026-12-07 16:54:30.180763+00
\\xf33afb1dd617265c3a50f2ba697f1fe4b5749062039a0306992ceb6c8de7e82c	14	2026-12-07 19:29:54.119847+00	2026-12-08 07:29:54.119847+00	2026-12-07 19:38:20.859667+00
\\xa16d4baf90fa1880744049cad2d9476e63af89091b7ad0560338341844f67191	14	2026-12-07 19:44:30.686429+00	2026-12-08 07:44:30.686429+00	2026-12-07 19:44:44.198077+00
\.


--
-- Data for Name: turmas; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.turmas (id, escola_id, nome, serie, ano_letivo) FROM stdin;
pedroivo-8a	pedroivo	8º ano A	8	2026
\.


--
-- Data for Name: usuarios; Type: TABLE DATA; Schema: public; Owner: -
--

COPY public.usuarios (id, matricula, senha_hash, nome, papel, acessos, escola_id, turma_id, demo, ativo, criado_em, ultimo_acesso, dados_versao, trocar_senha, criado_por) FROM stdin;
14	110220	$argon2id$v=19$m=65536,t=3,p=4$9xaOf3vof63nQuVZZF9NCQ$/EWp9yySyMMqskFkoUEG8LoGHzfQhhx2IOBgPtg78J8	Murilo Borges	Aluno(a)	{aluno}	pedroivo	pedroivo-8a	f	t	2026-12-07 19:27:19.101102+00	2026-12-07 19:44:30.686429+00	6	f	13
1	admin	$argon2id$v=19$m=65536,t=3,p=4$AwHIWu1DaBXoUzAT17iHrw$oi5+Sl4ovimjj7m4kDnJqDClYlfOnwT0dJ9OjHo8AeU	Administrador	Administrador	{aluno,professor,secretaria}	\N	\N	t	t	2026-11-30 19:38:59.894866+00	2026-12-07 18:33:24.140445+00	6	f	\N
13	1112233	$argon2id$v=19$m=65536,t=3,p=4$jJk6tuZnqD202AsMC6TJzQ$rycmd5uO/Ashx/PwrM5v9h7aYCyD+9Xg6O4ZmzVXDfA	Elis Bianchini	Secretaria de Educação	{secretaria}	\N	\N	f	t	2026-12-07 19:21:39.902649+00	2026-12-07 19:22:59.38429+00	1	f	1
12	102030	$argon2id$v=19$m=65536,t=3,p=4$EOdiKJEfkYWTjJllCjBylA$+3oKNbd4AY/T3ocpjtZFiNdnub1AL2Deo6V1f2Q2k/4	Gabriel Caio	Professor(a)	{professor}	pedroivo	\N	f	t	2026-12-07 19:20:04.997222+00	2026-12-07 19:29:09.087141+00	1	f	1
\.


--
-- Name: login_falhas_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.login_falhas_id_seq', 7, true);


--
-- Name: usuarios_id_seq; Type: SEQUENCE SET; Schema: public; Owner: -
--

SELECT pg_catalog.setval('public.usuarios_id_seq', 14, true);


--
-- Name: dados_aluno dados_aluno_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dados_aluno
    ADD CONSTRAINT dados_aluno_pkey PRIMARY KEY (usuario_id, chave);


--
-- Name: escolas escolas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.escolas
    ADD CONSTRAINT escolas_pkey PRIMARY KEY (id);


--
-- Name: eventos_turma eventos_turma_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.eventos_turma
    ADD CONSTRAINT eventos_turma_pkey PRIMARY KEY (id);


--
-- Name: login_falhas login_falhas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.login_falhas
    ADD CONSTRAINT login_falhas_pkey PRIMARY KEY (id);


--
-- Name: migracoes_aplicadas migracoes_aplicadas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.migracoes_aplicadas
    ADD CONSTRAINT migracoes_aplicadas_pkey PRIMARY KEY (arquivo);


--
-- Name: professor_turmas professor_turmas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.professor_turmas
    ADD CONSTRAINT professor_turmas_pkey PRIMARY KEY (usuario_id, turma_id);


--
-- Name: sessoes sessoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes
    ADD CONSTRAINT sessoes_pkey PRIMARY KEY (token_hash);


--
-- Name: turmas turmas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.turmas
    ADD CONSTRAINT turmas_pkey PRIMARY KEY (id);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: eventos_turma_turma; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX eventos_turma_turma ON public.eventos_turma USING btree (turma_id, data);


--
-- Name: login_falhas_ip; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX login_falhas_ip ON public.login_falhas USING btree (ip, quando);


--
-- Name: login_falhas_matricula; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX login_falhas_matricula ON public.login_falhas USING btree (lower(matricula), quando);


--
-- Name: sessoes_expira; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessoes_expira ON public.sessoes USING btree (expira_em);


--
-- Name: sessoes_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX sessoes_usuario ON public.sessoes USING btree (usuario_id);


--
-- Name: turmas_escola; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX turmas_escola ON public.turmas USING btree (escola_id);


--
-- Name: usuarios_matricula; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX usuarios_matricula ON public.usuarios USING btree (lower(matricula));


--
-- Name: usuarios_turma; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX usuarios_turma ON public.usuarios USING btree (turma_id);


--
-- Name: dados_aluno dados_aluno_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dados_aluno
    ADD CONSTRAINT dados_aluno_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: eventos_turma eventos_turma_professor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.eventos_turma
    ADD CONSTRAINT eventos_turma_professor_id_fkey FOREIGN KEY (professor_id) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: eventos_turma eventos_turma_turma_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.eventos_turma
    ADD CONSTRAINT eventos_turma_turma_id_fkey FOREIGN KEY (turma_id) REFERENCES public.turmas(id) ON DELETE CASCADE;


--
-- Name: professor_turmas professor_turmas_turma_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.professor_turmas
    ADD CONSTRAINT professor_turmas_turma_id_fkey FOREIGN KEY (turma_id) REFERENCES public.turmas(id) ON DELETE CASCADE;


--
-- Name: professor_turmas professor_turmas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.professor_turmas
    ADD CONSTRAINT professor_turmas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: sessoes sessoes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sessoes
    ADD CONSTRAINT sessoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: turmas turmas_escola_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.turmas
    ADD CONSTRAINT turmas_escola_id_fkey FOREIGN KEY (escola_id) REFERENCES public.escolas(id);


--
-- Name: usuarios usuarios_criado_por_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_criado_por_fkey FOREIGN KEY (criado_por) REFERENCES public.usuarios(id) ON DELETE SET NULL;


--
-- Name: usuarios usuarios_escola_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_escola_id_fkey FOREIGN KEY (escola_id) REFERENCES public.escolas(id);


--
-- Name: usuarios usuarios_turma_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_turma_id_fkey FOREIGN KEY (turma_id) REFERENCES public.turmas(id);


--
-- PostgreSQL database dump complete
--

\unrestrict 8g03GBCly3zcTNon5WYAzMeOEd5QwTdkaOq87pS1kmbVTurSsfsLJPrsTvDZCMk

