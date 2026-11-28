import Link from "next/link";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type SearchParams = { token_hash?: string; type?: string };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const tokenHash = params.token_hash ?? "";
  const valid = tokenHash.length > 0 && params.type === "recovery";

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">Nueva contraseña</CardTitle>
        </CardHeader>
        <CardContent>
          {valid ? (
            <ResetPasswordForm tokenHash={tokenHash} />
          ) : (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted">
                Este enlace no es válido para recuperar tu contraseña.
              </p>
              <Link
                href="/recuperar"
                className="text-sm text-primary hover:underline"
              >
                Solicitar un enlace nuevo
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
