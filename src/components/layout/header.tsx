import { Menu, Bell, User } from "lucide-react";

export function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-6">
      <div className="flex items-center gap-4">
        <button className="hidden lg:inline-flex items-center justify-center rounded-md p-2 text-muted hover:bg-accent hover:text-accent-foreground">
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-xl font-bold tracking-tight text-primary">RASSA JALA</span>
      </div>
      <div className="flex items-center gap-4">
        <button className="relative flex items-center gap-2 rounded-full border border-input bg-surface px-3 py-2 text-sm text-muted hover:bg-accent hover:text-accent-foreground">
          <Bell className="h-5 w-5" />
          <span className="absolute -right-1 -top-1 rounded-full h-2 w-2 bg-clay" />
        </button>
        <div className="hidden md:flex flex-col items-end gap-1 text-right">
          <p className="text-sm font-medium text-foreground">Usuario demostrativo</p>
          <p className="text-xs text-muted">Administrador</p>
        </div>
        <div className="hidden md:flex items-center gap-2 rounded-full border border-input bg-surface px-3 py-1">
          <User className="h-5 w-5 text-muted" />
          <span className="text-sm font-medium text-foreground">Perfil</span>
        </div>
      </div>
    </header>
  );
}