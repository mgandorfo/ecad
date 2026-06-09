"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { Loader2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { Beneficiario } from "@/lib/types";

const schema = z.object({
  nome: z.string().min(3, "Nome deve ter ao menos 3 caracteres").max(150),
  prioritario: z.boolean(),
});

export type BeneficiarioFormData = z.infer<typeof schema>;

interface BeneficiarioFormProps {
  initial?: Beneficiario;
  onSave: (data: BeneficiarioFormData) => Promise<void>;
  onCancel?: () => void;
}

export function BeneficiarioForm({ initial, onSave, onCancel }: BeneficiarioFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [prioritario, setPrioritario] = useState(initial?.prioritario ?? false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<BeneficiarioFormData>({
    resolver: zodResolver(schema),
    defaultValues: initial
      ? {
          nome: initial.nome,
          prioritario: initial.prioritario,
        }
      : { prioritario: false },
  });

  async function onSubmit(data: BeneficiarioFormData) {
    setSaving(true);
    try {
      await onSave(data);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-6">
      {/* Dados pessoais */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-sm font-semibold text-muted-foreground mb-2">
          Dados pessoais
        </legend>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="b-nome">Nome Completo</Label>
          <Input
            id="b-nome"
            {...register("nome")}
            placeholder="Ex: Maria das Graças Pereira"
            aria-invalid={!!errors.nome}
          />
          {errors.nome && (
            <p className="text-xs text-destructive">{errors.nome.message}</p>
          )}
        </div>
      </fieldset>

      {/* Atendimento prioritário */}
      <fieldset className="flex flex-col gap-4">
        <legend className="text-sm font-semibold text-muted-foreground mb-2">
          Prioridade
        </legend>
        <div className="flex items-center justify-between gap-4 rounded-lg border p-4">
          <div>
            <p className="text-sm font-medium">Beneficiário prioritário</p>
            <p className="text-xs text-muted-foreground">
              Novos atendimentos deste beneficiário já iniciarão como prioritários
            </p>
          </div>
          <Switch
            checked={prioritario}
            onCheckedChange={(checked) => {
              setPrioritario(checked);
              setValue("prioritario", checked);
            }}
          />
        </div>
      </fieldset>

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          disabled={saving}
          onClick={() => onCancel ? onCancel() : router.back()}
        >
          Cancelar
        </Button>
        <Button type="submit" disabled={saving}>
          {saving && <Loader2Icon className="animate-spin" />}
          {initial ? "Salvar alterações" : "Cadastrar beneficiário"}
        </Button>
      </div>
    </form>
  );
}
