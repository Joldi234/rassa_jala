import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { Card } from "@/components/ui/card";
import { getSessionContext, routeForRoles } from "@/lib/auth/roles";

export default async function LoginPage() {
  const context = await getSessionContext();
  if (context) redirect(routeForRoles(context.roles));

  return (
    <main className="flex min-h-screen bg-background text-foreground">
      <section className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-primary p-12 text-primary-foreground lg:flex">
        <div
          aria-hidden="true"
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-primary-2/60"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-clay/30"
        />
        <div className="relative flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-foreground text-lg font-bold text-primary">
            R
          </span>
          <span className="text-lg font-semibold tracking-wide">RASSA JALA</span>
        </div>
        <div className="relative max-w-md">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary-soft">
            Comercio agrícola semanal
          </p>
          <h2 className="mt-3 font-serif text-4xl leading-tight">
            Del campo a tu mesa, en cada pedido.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-primary-soft">
            Publicaciones frescas, productores de la región y pedidos claros en un solo lugar.
          </p>
        </div>
        <p className="relative text-sm text-primary-soft">© {new Date().getFullYear()} RASSA JALA</p>
      </section>

      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-base font-bold text-primary-foreground">
              R
            </span>
            <span className="text-base font-semibold">RASSA JALA</span>
          </div>
          <Card className="border-border/70 shadow-xl">
            <div className="p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-clay">
                Bienvenido de nuevo
              </p>
              <h1 className="mt-2 font-serif text-3xl">Iniciar sesión</h1>
              <p className="mt-2 text-sm text-muted">
                Accede a tu cuenta para revisar la publicación de la semana.
              </p>
              <div className="mt-6">
                <LoginForm />
              </div>
            </div>
          </Card>
        </div>
      </section>
    </main>
  );
}
