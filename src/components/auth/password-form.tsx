"use client";

import { useState, type FormEvent } from "react";
import { changePassword } from "@/lib/auth/actions";
import {
  validatePasswordChange,
  type FieldErrors,
} from "@/lib/auth/validation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function PasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validatePasswordChange({ currentPassword, newPassword });
    if (Object.keys(found).length > 0) {
      setErrors(found);
      return;
    }
    setErrors({});
    setError(null);
    setMessage(null);
    setPending(true);
    try {
      const result = await changePassword({ currentPassword, newPassword });
      if (result.ok) {
        setMessage("Tu contraseña se actualizó correctamente.");
        setCurrentPassword("");
        setNewPassword("");
      } else {
        setError(result.error ?? "No se pudo cambiar la contraseña.");
        setErrors(result.errors ?? {});
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="currentPassword">Contraseña actual</Label>
        <Input
          id="currentPassword"
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
        {errors.currentPassword && (
          <p className="text-sm text-destructive">{errors.currentPassword}</p>
        )}
      </div>
      <div className="space-y-2">
        <Label htmlFor="newPassword">Nueva contraseña</Label>
        <Input
          id="newPassword"
          type="password"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
        {errors.newPassword && (
          <p className="text-sm text-destructive">{errors.newPassword}</p>
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {message && <p className="text-sm text-primary">{message}</p>}
      <Button type="submit" disabled={pending}>
        {pending ? "Actualizando…" : "Cambiar contraseña"}
      </Button>
    </form>
  );
}
