import { PUBLIC_REGISTRATION_ROLE_NAMES } from "@/lib/auth/public-roles";
import type {
  PasswordChangeInput,
  ProfileInput,
  RegistrationInput,
} from "@/lib/auth/types";

const EMAIL_REGEX = /^[^\s@]+@[^\s@][^\s.@]*\.[^\s@]+$/;
const NAME_REGEX = /^[\sA-Za-zÁÉÍÓÚÜÑáéíóúüñ]+$/;
const DATE_REGEX = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MIN_PASSWORD_LENGTH = 8;

export type FieldErrors = Record<string, string>;

export function validateEmail(value: string): string | null {
  const email = value.trim();
  if (!email) return "Ingresa tu correo electrónico.";
  if (!EMAIL_REGEX.test(email)) return "El correo no tiene un formato válido.";
  if (email.length > 150) return "El correo no puede exceder 150 caracteres.";
  return null;
}

export function validatePassword(value: string): string | null {
  if (!value) return "Ingresa tu contraseña.";
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`;
  }
  return null;
}

export function validatePhone(value: string): string | null {
  const digits = value.replace(/\D/g, "");
  if (!digits) return "Ingresa tu teléfono.";
  if (digits.length !== 10 && digits.length !== 12) {
    return "El teléfono debe tener 10 dígitos nacionales o 12 internacionales.";
  }
  return null;
}

export function validateName(value: string, field: string): string | null {
  const name = value.trim();
  if (!name) return `El ${field} es obligatorio.`;
  if (name.length > 100) return `El ${field} no puede exceder 100 caracteres.`;
  if (!NAME_REGEX.test(name)) return `El ${field} solo puede contener letras.`;
  return null;
}

export function validateBirthDate(value: string): string | null {
  if (!value.trim()) return "La fecha de nacimiento es obligatoria.";
  if (!DATE_REGEX.test(value) || Number.isNaN(Date.parse(value))) {
    return "La fecha de nacimiento debe tener el formato AAAA-MM-DD.";
  }
  const birth = new Date(`${value}T00:00:00`);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age -= 1;
  }
  if (age < 18) return "Debes ser mayor de 18 años para registrarte.";
  return null;
}

export function validateSignIn(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function isSex(value: string): value is "M" | "F" | "O" {
  return value === "M" || value === "F" || value === "O";
}

function validateCommonProfile(input: ProfileInput): FieldErrors {
  const errors: FieldErrors = {};
  const checks: [string, string | null][] = [
    ["phone", validatePhone(input.phone)],
    ["firstName", validateName(input.firstName, "nombre")],
    ["lastName", validateName(input.lastName, "apellido paterno")],
    ["birthDate", validateBirthDate(input.birthDate)],
  ];

  if (input.motherLastName.trim()) {
    checks.push([
      "motherLastName",
      validateName(input.motherLastName, "apellido materno"),
    ]);
  }
  if (!isSex(input.sex)) {
    errors.sex = "Selecciona un sexo válido.";
  }
  if (!input.address.trim()) errors.address = "El domicilio es obligatorio.";
  else if (input.address.trim().length > 300) {
    errors.address = "El domicilio no puede exceder 300 caracteres.";
  }
  const locality = Number(input.localityId);
  if (input.localityId && (!Number.isInteger(locality) || locality <= 0)) {
    errors.localityId = "Selecciona una localidad válida.";
  }

  for (const [field, error] of checks) {
    if (error) errors[field] = error;
  }
  return errors;
}

export function validateRegistration(input: RegistrationInput): FieldErrors {
  const errors = validateCommonProfile(input);
  const emailError = validateEmail(input.email);
  const passwordError = validatePassword(input.password);
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (!PUBLIC_REGISTRATION_ROLE_NAMES.includes(input.role)) {
    errors.role = "Selecciona un tipo de cuenta válido.";
  }
  if (!input.localityId) errors.localityId = "Selecciona tu localidad.";
  return errors;
}

export function validateProfile(input: ProfileInput): FieldErrors {
  return validateCommonProfile(input);
}

export function validatePasswordChange(
  input: PasswordChangeInput,
): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.currentPassword) {
    errors.currentPassword = "Ingresa tu contraseña actual.";
  }
  const passwordError = validatePassword(input.newPassword);
  if (passwordError) errors.newPassword = passwordError;
  else if (input.newPassword === input.currentPassword) {
    errors.newPassword = "La nueva contraseña debe ser diferente a la actual.";
  }
  return errors;
}
