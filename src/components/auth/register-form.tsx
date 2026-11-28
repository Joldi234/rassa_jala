"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { signUp } from "@/lib/auth/actions";
import { PUBLIC_REGISTRATION_ROLES } from "@/lib/auth/public-roles";
import type { RegistrationInput } from "@/lib/auth/types";
import {
  validateRegistration,
  type FieldErrors,
} from "@/lib/auth/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type LocalityOption = {
  id: number;
  name: string;
  municipality: string;
};

const initialValues: RegistrationInput = {
  email: "",
  password: "",
  phone: "",
  role: PUBLIC_REGISTRATION_ROLES[0].value,
  firstName: "",
  lastName: "",
  motherLastName: "",
  birthDate: "",
  sex: "M",
  address: "",
  localityId: "",
};

export function RegisterForm({
  localities,
}: {
  localities: LocalityOption[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<RegistrationInput>(initialValues);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function update(field: keyof RegistrationInput) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValues((current) => ({ ...current, [field]: event.target.value }));
    };
  }

  function fieldError(field: keyof RegistrationInput) {
    return errors[field] ? (
      <p className="text-sm text-destructive">{errors[field]}</p>
    ) : null;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateRegistration(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setErrors({});
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      const result = await signUp(values);
      if (result.ok && result.requiresConfirmation) {
        setMessage("Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.");
      } else if (result.ok && result.route) {
        router.replace(result.route);
        router.refresh();
      } else {
        setError(result.error ?? "No se pudo completar el registro.");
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
          <Label htmlFor="firstName">Nombre</Label>
          <Input id="firstName" value={values.firstName} onChange={update("firstName")} />
          {fieldError("firstName")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="lastName">Apellido paterno</Label>
          <Input id="lastName" value={values.lastName} onChange={update("lastName")} />
          {fieldError("lastName")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="motherLastName">Apellido materno (opcional)</Label>
          <Input
            id="motherLastName"
            value={values.motherLastName}
            onChange={update("motherLastName")}
          />
          {fieldError("motherLastName")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="birthDate">Fecha de nacimiento</Label>
          <Input
            id="birthDate"
            type="date"
            value={values.birthDate}
            onChange={update("birthDate")}
          />
          {fieldError("birthDate")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="sex">Sexo</Label>
          <select
            id="sex"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={values.sex}
            onChange={update("sex")}
          >
            <option value="M">Masculino</option>
            <option value="F">Femenino</option>
            <option value="O">Otro</option>
          </select>
          {fieldError("sex")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Teléfono</Label>
          <Input
            id="phone"
            inputMode="tel"
            placeholder="55 1234 5678"
            value={values.phone}
            onChange={update("phone")}
          />
          {fieldError("phone")}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="address">Domicilio</Label>
          <Input id="address" value={values.address} onChange={update("address")} />
          {fieldError("address")}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="localityId">Localidad</Label>
          <select
            id="localityId"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={values.localityId}
            onChange={update("localityId")}
          >
            <option value="">Selecciona tu localidad</option>
            {localities.map((locality) => (
              <option key={locality.id} value={locality.id}>
                {locality.name} — {locality.municipality}
              </option>
            ))}
          </select>
          {fieldError("localityId")}
        </div>
        <div className="space-y-2">
          <Label htmlFor="role">Tipo de cuenta</Label>
          <select
            id="role"
            className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            value={values.role}
            onChange={update("role")}
          >
            {PUBLIC_REGISTRATION_ROLES.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
          {fieldError("role")}
          <p className="text-xs text-muted">
            Las cuentas de agricultor y administrador las crea el administrador.
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Correo electrónico</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={update("email")}
          />
          {fieldError("email")}
        </div>
        <div className="space-y-2 sm:col-span-2">
          <Label htmlFor="password">Contraseña</Label>
          <Input
            id="password"
            type="password"
            autoComplete="new-password"
            placeholder="Mínimo 8 caracteres"
            value={values.password}
            onChange={update("password")}
          />
          {fieldError("password")}
        </div>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {message && <p className="text-sm text-primary">{message}</p>}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Creando cuenta…" : "Crear cuenta"}
      </Button>
      <p className="text-center text-sm text-muted">
        ¿Ya tienes cuenta?{" "}
        <Link href="/login" className="text-primary hover:underline">
          Inicia sesión
        </Link>
      </p>
    </form>
  );
}
