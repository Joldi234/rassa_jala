"use server";

import { redirect } from "next/navigation";
import { PUBLIC_REGISTRATION_ROLE_NAMES } from "@/lib/auth/public-roles";
import {
  getSessionContext,
  resolveRoles,
  routeForRoles,
} from "@/lib/auth/roles";
import type {
  ActionResult,
  PasswordChangeInput,
  ProfileInput,
  RecoveryInput,
  RegistrationInput,
  SignInInput,
} from "@/lib/auth/types";
import {
  isSex,
  validateEmail,
  validatePassword,
  validatePasswordChange,
  validateProfile,
  validateRegistration,
  validateSignIn,
} from "@/lib/auth/validation";
import { getCurrentProfile } from "@/lib/data";
import { requiredEnv, type RassaClient } from "@/lib/supabase";
import { getAdminClient, getServerClient } from "@/lib/supabase-server";

function hasErrors(errors: Record<string, string>): boolean {
  return Object.keys(errors).length > 0;
}

async function rollbackSignUp(
  admin: RassaClient,
  authUserId: string,
  personaId?: number,
  userId?: number,
): Promise<void> {
  if (userId !== undefined) {
    await admin.from("usuario").delete().eq("id_usuario", userId);
  }
  if (personaId !== undefined) {
    await admin.from("persona").delete().eq("id_persona", personaId);
  }
  await admin.auth.admin.deleteUser(authUserId);
}

export async function signIn(input: SignInInput): Promise<ActionResult> {
  const errors = validateSignIn(input.email, input.password);
  if (hasErrors(errors)) return { ok: false, errors };

  const supabase = await getServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: input.email.trim().toLowerCase(),
    password: input.password,
  });
  if (error) {
    return { ok: false, error: "Correo electrónico o contraseña inválidos." };
  }

  const profile = await getCurrentProfile(supabase);
  const roles = profile ? await resolveRoles(profile, supabase) : [];
  return { ok: true, route: routeForRoles(roles) };
}

export async function signUp(input: RegistrationInput): Promise<ActionResult> {
  const errors = validateRegistration(input);
  if (hasErrors(errors)) return { ok: false, errors };
  if (!isSex(input.sex)) return { ok: false, error: "Selecciona un sexo válido." };

  const admin = getAdminClient();
  const localityId = Number(input.localityId);
  const [{ data: role }, { data: locality }] = await Promise.all([
    admin
      .from("roles")
      .select("id_rol")
      .eq("nombre_rol", input.role)
      .eq("estado", true)
      .maybeSingle(),
    admin
      .from("localidad")
      .select("id_localidad")
      .eq("id_localidad", localityId)
      .maybeSingle(),
  ]);

  if (
    !role ||
    !locality ||
    !PUBLIC_REGISTRATION_ROLE_NAMES.includes(input.role)
  ) {
    return {
      ok: false,
      error: "El tipo de cuenta o la localidad seleccionada no está disponible.",
    };
  }

  const email = input.email.trim().toLowerCase();
  const supabase = await getServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: {
      data: { nombre: input.firstName.trim() },
    },
  });
  if (error) {
    return {
      ok: false,
      error: error.message.toLowerCase().includes("registered")
        ? "Este correo ya está registrado."
        : "No se pudo crear la cuenta. Intenta de nuevo.",
    };
  }

  const authUserId = data.user?.id;
  if (!authUserId) {
    return { ok: false, error: "No se pudo crear la cuenta. Intenta de nuevo." };
  }

  const { data: persona, error: personaError } = await admin
    .from("persona")
    .insert({
      nombre: input.firstName.trim(),
      apellido_paterno: input.lastName.trim(),
      apellido_materno: input.motherLastName.trim() || null,
      fecha_nacimiento: input.birthDate,
      sexo: input.sex,
      domicilio: input.address.trim(),
      fk_localidad: locality.id_localidad,
    })
    .select("id_persona")
    .single();
  if (personaError || !persona) {
    await rollbackSignUp(admin, authUserId);
    return { ok: false, error: "No se pudo guardar tus datos personales." };
  }

  const { data: usuario, error: usuarioError } = await admin
    .from("usuario")
    .insert({
      fk_persona: persona.id_persona,
      telefono: input.phone.replace(/\D/g, ""),
      // Columna heredada: Supabase Auth es la única autoridad de credenciales.
      contrasenia: "",
      correo: email,
      fk_rol: role.id_rol,
      auth_user_id: authUserId,
    })
    .select("id_usuario")
    .single();
  if (usuarioError || !usuario) {
    await rollbackSignUp(admin, authUserId, persona.id_persona);
    return { ok: false, error: "No se pudo crear tu perfil de usuario." };
  }

  const { error: roleError } = await admin
    .from("usuario_roles")
    .insert({ fk_usuario: usuario.id_usuario, fk_rol: role.id_rol });
  if (roleError) {
    await rollbackSignUp(admin, authUserId, persona.id_persona, usuario.id_usuario);
    return { ok: false, error: "No se pudo asignar tu rol. Intenta de nuevo." };
  }

  return {
    ok: true,
    requiresConfirmation: data.session === null,
    route: routeForRoles([input.role]),
  };
}

export async function signOut(): Promise<void> {
  const supabase = await getServerClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function updateProfile(input: ProfileInput): Promise<ActionResult> {
  const context = await getSessionContext();
  if (!context) return { ok: false, error: "Tu sesión terminó. Inicia sesión de nuevo." };

  const errors = validateProfile(input);
  if (hasErrors(errors)) return { ok: false, errors };
  if (!isSex(input.sex)) return { ok: false, error: "Selecciona un sexo válido." };

  const supabase = await getServerClient();
  const { error: userError } = await supabase
    .from("usuario")
    .update({ telefono: input.phone.replace(/\D/g, "") })
    .eq("id_usuario", context.profile.id_usuario);
  if (userError) return { ok: false, error: "No se pudo actualizar tu teléfono." };

  const { error: personaError } = await supabase
    .from("persona")
    .update({
      nombre: input.firstName.trim(),
      apellido_paterno: input.lastName.trim(),
      apellido_materno: input.motherLastName.trim() || null,
      fecha_nacimiento: input.birthDate,
      sexo: input.sex,
      domicilio: input.address.trim(),
      fk_localidad: input.localityId ? Number(input.localityId) : null,
    })
    .eq("id_persona", context.profile.fk_persona);
  if (personaError) return { ok: false, error: "No se pudo actualizar tu perfil." };

  return { ok: true };
}

export async function changePassword(
  input: PasswordChangeInput,
): Promise<ActionResult> {
  const context = await getSessionContext();
  if (!context) return { ok: false, error: "Tu sesión terminó. Inicia sesión de nuevo." };

  const errors = validatePasswordChange(input);
  if (hasErrors(errors)) return { ok: false, errors };

  const supabase = await getServerClient();
  const { error: verificationError } = await supabase.auth.signInWithPassword({
    email: context.email,
    password: input.currentPassword,
  });
  if (verificationError) {
    return { ok: false, error: "La contraseña actual es incorrecta." };
  }

  const { error } = await supabase.auth.updateUser({ password: input.newPassword });
  if (error) return { ok: false, error: "No se pudo cambiar la contraseña." };
  return { ok: true };
}

export async function requestPasswordReset(email: string): Promise<ActionResult> {
  const valid = validateEmail(email) === null;
  if (valid) {
    const supabase = await getServerClient();
    const appUrl = requiredEnv("NEXT_PUBLIC_APP_URL").replace(/\/$/, "");
    await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${appUrl}/actualizar-contrasena`,
    });
  }
  return {
    ok: true,
    message: "Si el correo está registrado, te enviamos un enlace para recuperar tu contraseña.",
  };
}

export async function confirmRecovery(
  input: RecoveryInput,
): Promise<ActionResult> {
  if (!input.tokenHash) {
    return { ok: false, error: "El enlace de recuperación no es válido." };
  }
  const passwordError = validatePassword(input.password);
  if (passwordError) return { ok: false, errors: { password: passwordError } };

  const supabase = await getServerClient();
  const { error: otpError } = await supabase.auth.verifyOtp({
    token_hash: input.tokenHash,
    type: "recovery",
  });
  if (otpError) {
    return {
      ok: false,
      error: "El enlace ya no es válido. Solicita uno nuevo.",
    };
  }

  const { error } = await supabase.auth.updateUser({ password: input.password });
  if (error) return { ok: false, error: "No se pudo guardar la contraseña." };
  return { ok: true, route: "/market" };
}
