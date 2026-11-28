import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getSessionContext, routeForRoles } from "@/lib/auth/roles";

export default async function LoginPage() {
  const context = await getSessionContext();
  if (context) redirect(routeForRoles(context.roles));

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">Iniciar sesión</CardTitle>
          <p className="text-center text-sm text-muted">
            Accede a tu cuenta de RASSA JALA
          </p>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </div>
  );
}
