"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Beneficiario } from "@/lib/types";

const schema = z.object({
  nome: z.string().min(3, "Nome deve ter ao menos 3 caracteres").max(150),
  prioritario: z.boolean().default(false),
});

export type BeneficiarioFormData = z.infer<typeof schema>;

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function listarBeneficiarios(
  search = "",
  page = 1,
  pageSize = 10
): Promise<{ items: Beneficiario[]; total: number }> {
  const supabase = await createClient();
  // autenticação garantida pelo RLS — createClient() já valida a sessão SSR
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from("beneficiarios")
    .select("*", { count: "exact" })
    .order("nome");

  if (search.trim()) {
    query = query.ilike("nome", `%${search}%`);
  }

  const { data, error, count } = await query.range(from, to);

  if (error) {
    console.error("[listarBeneficiarios]", error.message);
    throw new Error("Falha ao buscar beneficiários.");
  }
  return { items: (data ?? []) as Beneficiario[], total: count ?? 0 };
}

export async function buscarBeneficiario(id: string): Promise<Beneficiario | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("beneficiarios")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return null;
  return data as Beneficiario;
}

export async function criarBeneficiario(raw: BeneficiarioFormData): Promise<ActionResult<Beneficiario>> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("beneficiarios")
    .insert({
      nome: parsed.data.nome,
      prioritario: parsed.data.prioritario,
    })
    .select()
    .single();

  if (error) {
    console.error("[criarBeneficiario]", error.message);
    return { ok: false, error: "Falha ao salvar beneficiário. Tente novamente." };
  }

  revalidatePath("/beneficiarios");
  return { ok: true, data: data as Beneficiario };
}

export async function atualizarBeneficiario(id: string, raw: BeneficiarioFormData): Promise<ActionResult<Beneficiario>> {
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("beneficiarios")
    .update({
      nome: parsed.data.nome,
      prioritario: parsed.data.prioritario,
      atualizado_em: new Date().toISOString(),
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("[atualizarBeneficiario]", error.message);
    return { ok: false, error: "Falha ao atualizar beneficiário. Tente novamente." };
  }

  revalidatePath("/beneficiarios");
  revalidatePath(`/beneficiarios/${id}`);
  return { ok: true, data: data as Beneficiario };
}

export async function excluirBeneficiario(id: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.from("beneficiarios").delete().eq("id", id);

  if (error) {
    if (error.code === "23503") return { ok: false, error: "Este beneficiário possui atendimentos e não pode ser excluído." };
    console.error("[excluirBeneficiario]", error.message);
    return { ok: false, error: "Falha ao excluir beneficiário. Tente novamente." };
  }

  revalidatePath("/beneficiarios");
  return { ok: true, data: undefined };
}
