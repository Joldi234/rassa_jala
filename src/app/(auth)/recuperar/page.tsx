import { RecoverForm } from "@/components/auth/recover-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function RecoverPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">Recuperar contraseña</CardTitle>
          <p className="text-center text-sm text-muted">
            Te enviaremos un enlace para establecer una nueva contraseña.
          </p>
        </CardHeader>
        <CardContent>
          <RecoverForm />
        </CardContent>
      </Card>
    </div>
  );
}
