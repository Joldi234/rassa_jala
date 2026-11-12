export default function PerfilPage() {
  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4">
        <button className="flex items-center gap-2 rounded-md p-2 text-muted hover:bg-accent hover:text-accent-foreground">
          <ArrowLeft className="h-5 w-5" />
        </button>
        <h1 className="text-xl font-bold text-foreground">Perfil</h1>
        <div className="w-8" />
      </header>
      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-4">
              <div className="w-24 h-24 rounded-full bg-primary-soft flex items-center justify-center text-primary">
                <span className="text-[12px] font-bold">JM</span>
              </div>
              <div className="flex flex-col">
                <h1 className="text-xl font-bold text-foreground">Jordi Meza</h1>
                <p className="text-sm text-muted">jordi@example.com</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 p-4">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">Correo electrónico</p>
                <p className="text-xs text-muted">jordi@example.com</p>
              </div>
              <button className="text-sm text-primary">Editar</button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">Teléfono</p>
                <p className="text-xs text-muted">+52 1 555 123 4567</p>
              </div>
              <button className="text-sm text-primary">Editar</button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">Familia</p>
                <p className="text-xs text-muted">Familia Pérez</p>
              </div>
              <button className="text-sm text-primary">Ver familia</button>
            </div>
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-4">
              <div className="flex flex-col">
                <p className="text-sm font-medium text-foreground">Crédito disponible</p>
                <p className="text-sm font-bold text-foreground">$180.00</p>
              </div>
              <button className="text-sm text-primary">Ver detalles</button>
            </div>
          </div>

          <div className="flex flex-col gap-2 p-4">
            <button className="flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm text-muted hover:bg-accent hover:text-accent-foreground">
              <span className="h-5 w-5 text-muted">📋</span>
              Historial de pedidos
            </button>
            <button className="flex items-center gap-2 rounded-md border border-border bg-surface px-4 py-3 text-sm text-muted hover:bg-accent hover:text-accent-foreground">
              <span className="h-5 w-5 text-muted">🔒</span>
              Cambiar contraseña
            </button>
            <button className="flex items-center gap-2 rounded-md border border-red-50 bg-red-50 px-4 py-3 text-sm text-red-700 hover:bg-red-100">
              <span className="h-5 w-5 text-red-700">🚪</span>
              Cerrar sesión
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { ArrowLeft } from "lucide.react";