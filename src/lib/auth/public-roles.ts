/** Roles que el registro público puede otorgar; una sola fuente para servidor e interfaz. */
export const PUBLIC_REGISTRATION_ROLES = [
  { value: "Cliente", label: "Comprador" },
  { value: "Vendedor", label: "Vendedor" },
] as const;

export type PublicRegistrationRole =
  (typeof PUBLIC_REGISTRATION_ROLES)[number]["value"];

export const PUBLIC_REGISTRATION_ROLE_NAMES: readonly string[] =
  PUBLIC_REGISTRATION_ROLES.map((role) => role.value);
