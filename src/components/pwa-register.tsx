"use client";

import { useEffect, useState } from "react";

export function PwaRegister() {
  const [aviso, setAviso] = useState<string | null>(null);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let activo = true;

    async function preparar() {
      try {
        await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
        const offline = await caches.match("/offline");
        if (!offline) throw new Error("La página sin conexión no está en caché.");
      } catch (error) {
        if (!activo) return;
        console.warn("No se pudo activar el modo sin conexión:", error);
        setAviso(
          "No se pudo activar el modo sin conexión. Algunas funciones pueden requerir internet.",
        );
      }
    }

    void preparar();
    return () => {
      activo = false;
    };
  }, []);

  if (!aviso) return null;
  return (
    <p role="status" className="px-4 py-2 text-center text-sm text-destructive">
      {aviso}
    </p>
  );
}
