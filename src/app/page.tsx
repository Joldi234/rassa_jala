export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <section className="w-full max-w-2xl rounded-2xl border border-border bg-surface p-8 shadow-sm sm:p-12">
        <p className="text-sm font-medium tracking-wide text-primary uppercase">
          Plataforma agrícola
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
          RASSA JALA
        </h1>
        <p className="mt-4 text-base leading-7 text-muted sm:text-lg">
          Comercialización semanal de productos agrícolas.
        </p>
        <div className="mt-8 rounded-xl border border-border bg-background p-4 text-sm text-muted">
          La aplicación está en construcción. Próximamente estarán disponibles la
          publicación semanal, los pedidos y la administración.
        </div>
      </section>
    </main>
  );
}
