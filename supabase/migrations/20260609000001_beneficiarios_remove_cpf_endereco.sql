-- M14: remove CPF e endereço do cadastro de beneficiários.
-- A unidade não coleta mais CPF nem dados de endereço. Os campos são
-- removidos do schema e os dados existentes são descartados.
--
-- A view_atendimentos referencia b.cpf, então é recriada sem essa coluna
-- ANTES de dropar a coluna da tabela base.

-- ─── 1. Recriar view_atendimentos sem beneficiario_cpf ───────────────────────
-- CREATE OR REPLACE não permite remover colunas de uma view existente
-- (ERRO 42P16: cannot drop columns from view); por isso dropamos antes.
DROP VIEW IF EXISTS public.view_atendimentos;

CREATE VIEW public.view_atendimentos AS
SELECT
  a.id,
  a.beneficiario_id,
  a.setor_id,
  a.servico_id,
  a.status_id,
  a.servidor_id,
  a.criado_por,
  a.prioritario,
  a.anotacoes,
  a.criado_em,
  a.atualizado_em,
  a.assumido_em,
  a.concluido_em,
  -- beneficiário
  b.nome        AS beneficiario_nome,
  -- setor
  se.nome       AS setor_nome,
  se.codigo     AS setor_codigo,
  -- serviço
  sv.nome       AS servico_nome,
  sv.codigo     AS servico_codigo,
  -- status
  st.nome       AS status_nome,
  st.cor        AS status_cor,
  st.ordem      AS status_ordem,
  -- servidor
  p.nome        AS servidor_nome,
  p.role        AS servidor_role,
  p.email       AS servidor_email
FROM public.atendimentos a
LEFT JOIN public.beneficiarios       b   ON b.id  = a.beneficiario_id
LEFT JOIN public.setores             se  ON se.id = a.setor_id
LEFT JOIN public.servicos            sv  ON sv.id = a.servico_id
LEFT JOIN public.status_atendimento  st  ON st.id = a.status_id
LEFT JOIN public.perfis              p   ON p.id  = a.servidor_id;

GRANT SELECT ON public.view_atendimentos TO authenticated;

-- ─── 2. Remover constraint e índices de CPF ──────────────────────────────────
ALTER TABLE public.beneficiarios
  DROP CONSTRAINT IF EXISTS beneficiarios_cpf_formato;

DROP INDEX IF EXISTS public.beneficiarios_cpf_idx;
DROP INDEX IF EXISTS public.beneficiarios_cpf_trgm_idx;

-- ─── 3. Dropar as colunas de CPF e endereço ──────────────────────────────────
-- O UNIQUE de cpf cai junto com a coluna.
ALTER TABLE public.beneficiarios
  DROP COLUMN IF EXISTS cpf,
  DROP COLUMN IF EXISTS logradouro,
  DROP COLUMN IF EXISTS numero,
  DROP COLUMN IF EXISTS complemento,
  DROP COLUMN IF EXISTS bairro,
  DROP COLUMN IF EXISTS cidade,
  DROP COLUMN IF EXISTS uf,
  DROP COLUMN IF EXISTS cep;
