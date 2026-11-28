import { signOut } from "@/lib/auth/actions";
import { getSessionContext } from "@/lib/auth/roles";

export async function Header() {
  const context = await getSessionContext();
  const persona = context?.persona;
  const name = persona
    ? `${persona.nombre} ${persona.apellido_paterno}`
    : "Usuario";
  const role = context?.roles[0] ?? "Sin rol";

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-6">
      <span className="text-xl font-bold tracking-tight text-primary">
        RASSA JALA
      </span>
      <div className="flex items-center gap-4">
        <div className="hidden flex-col items-end text-right md:flex">
          <p className="text-sm font-medium text-foreground">{name}</p>
          <p className="text-xs text-muted">{role}</p>
        </div>
        <form action={signOut}>
          <button
            type="submit"
            className="rounded-md border border-input bg-background px-3 py-2 text-sm text-muted hover:bg-accent hover:text-accent-foreground"
          >
            Cerrar sesión
          </button>
        </form>
      </div>
    </header>
  );
}
