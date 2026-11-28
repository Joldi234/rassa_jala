import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getLocalities } from "@/lib/data";
import { getSessionContext, routeForRoles } from "@/lib/auth/roles";

export default async function RegisterPage() {
  const context = await getSessionContext();
  if (context) redirect(routeForRoles(context.roles));
  const localities = await getLocalities();

  return (
    <div className="min-h-screen bg-background p-4 py-10 text-foreground">
      <Card className="mx-auto w-full max-w-2xl">
        <CardHeader>
          <CardTitle className="text-center">Crear cuenta</CardTitle>
          <p className="text-center text-sm text-muted">
            Regístrate para consultar la publicación semanal y realizar pedidos.
          </p>
        </CardHeader>
        <CardContent>
          <RegisterForm localities={localities} />
        </CardContent>
      </Card>
    </div>
  );
}
