import { PasswordForm } from "@/components/auth/password-form";
import { ProfileForm } from "@/components/auth/profile-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signOut } from "@/lib/auth/actions";
import { requireMarketUser } from "@/lib/auth/roles";
import type { ProfileInput } from "@/lib/auth/types";
import { getLocalities } from "@/lib/data";
import { getServerClient } from "@/lib/supabase-server";

export default async function PerfilPage() {
  const context = await requireMarketUser();
  const supabase = await getServerClient();
  const [localities, { data: credit }] = await Promise.all([
    getLocalities(),
    supabase
      .from("limite_cliente")
      .select("monto")
      .eq("fk_usuario", context.profile.id_usuario)
      .maybeSingle(),
  ]);

  const persona = context.persona;
  const values: ProfileInput = {
    phone: context.profile.telefono,
    firstName: persona?.nombre ?? "",
    lastName: persona?.apellido_paterno ?? "",
    motherLastName: persona?.apellido_materno ?? "",
    birthDate: persona?.fecha_nacimiento ?? "",
    sex: persona?.sexo?.trim() || "M",
    address: persona?.domicilio ?? "",
    localityId: persona?.fk_localidad ? String(persona.fk_localidad) : "",
  };
  const formattedCredit = new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
  }).format(Number(credit?.monto ?? 0));

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-4">
      <h1 className="text-2xl font-semibold">Mi perfil</h1>
      <Card>
        <CardHeader>
          <CardTitle>Datos personales</CardTitle>
        </CardHeader>
        <CardContent>
          <ProfileForm values={values} localities={localities} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Crédito disponible</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold text-primary">{formattedCredit}</p>
          <p className="text-sm text-muted">
            Límite de compra de tu cuenta y de tu familia.
          </p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Contraseña</CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm />
        </CardContent>
      </Card>
      <form action={signOut}>
        <button
          type="submit"
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-muted hover:bg-accent hover:text-accent-foreground"
        >
          Cerrar sesión
        </button>
      </form>
    </div>
  );
}
