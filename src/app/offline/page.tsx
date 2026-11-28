import Link from "next/link";
import type { Metadata } from "next";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Sin conexión",
};

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-center">Sin conexión</CardTitle>
          <p className="text-center text-sm text-muted">
            No hay conexión a internet en este momento.
          </p>
        </CardHeader>
        <CardContent className="space-y-4 text-center text-sm text-muted">
          <p>
            Los mensajes pendientes se enviarán automáticamente cuando vuelva la conexión.
          </p>
          <Link
            href="/"
            className="inline-flex items-center rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary-900"
          >
            Reintentar
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
