"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { updateProfile } from "@/lib/auth/actions";
import type { ProfileInput } from "@/lib/auth/types";
import { validateProfile, type FieldErrors } from "@/lib/auth/validation";
import type { LocalityOption } from "@/components/auth/register-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ProfileForm({
  values,
  localities,
}: {
  values: ProfileInput;
  localities: LocalityOption[];
}) {
  const [form, setForm] = useState<ProfileInput>(values);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(field: keyof ProfileInput) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
    };
  }

  function fieldError(field: keyof ProfileInput) {
    return errors[field] ? (
      <p className="text-sm text-destructive">{errors[field]}</p>
    ) : null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateProfile(form);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setErrors({});
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      const result = await updateProfile(form);
      if (result.ok) setMessage("Tus datos se guardaron correctamente.");
      else {
        setError(result.error ?? "No se pudo guardar tu perfil.");
        setErrors(result.errors ?? {});
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="profile-firstName">Nombre</Label>
          <Input
            id="profile-firstName"
            value={form.firstName}
            onChange={update("firstName")}
          />
          {fieldError("firstName")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-lastName">Apellido paterno</Label>
          <Input
            id="profile-lastName"
            value={form.lastName}
            onChange={update("lastName")}
          />
          {fieldError("lastName")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-motherLastName">Apellido materno</Label>
          <Input
            id="profile-motherLastName"
            value={form.motherLastName}
            onChange={update("motherLastName")}
          />
          {fieldError("motherLastName")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-birthDate">Fecha de nacimiento</Label>
          <Input
            id="profile-birthDate"
            type="date"
            value={form.birthDate}
            onChange={update("birthDate")}
          />
          {fieldError("birthDate")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-sex">Sexo</Label>
          <select
            id="profile-sex"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={form.sex}
            onChange={update("sex")}
          >
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
            <option value="O">Otro</option>
          </select>
          {fieldError("sex")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="profile-phone">Teléfono</Label>
          <Input
            id="profile-phone"
            inputMode="tel"
            value={form.phone}
            onChange={update("phone")}
          />
          {fieldError("phone")}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="profile-address">Domicilio</Label>
          <Input
            id="profile-address"
            value={form.address}
            onChange={update("address")}
          />
          {fieldError("address")}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="profile-localityId">Localidad</Label>
          <select
            id="profile-localityId"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={form.localityId}
            onChange={update("localityId")}
          >
            <option value="">Sin localidad asignada</option>
            {localities.map((locality) => (
              <option key={locality.id} value={locality.id}>
                {locality.name} — {locality.municipality}
              </option>
            ))}
          </select>
          {fieldError("localityId")}
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {message && <p className="text-sm text-primary">{message}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Guardando…" : "Guardar cambios"}
      </Button>
    </form>
  );
}
