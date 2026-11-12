export const DashboardStats = () => {
  const stats = [
    { title: "Ventas del ciclo", value: "$45,200", change: "+18%", icon: "💰" },
    { title: "Pedidos", value: "8", change: "+5%", icon: "📋" },
    { title: "Stock publicado", value: "124", change: "-5%", icon: "📦" },
    { title: "Merma estimada", value: "4%", change: "-2%", icon: "🗑️" },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => (
        <div key={stat.title} className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted">{stat.title}</p>
              <p className="text-3xl font-serif font-bold text-foreground">
                {stat.value}
              </p>
              <p className="text-xs font-medium text-green-700">
                <span className="flex items-center gap-1">
                  <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded text-[10px] font-bold">
                    ▲
                  </span>
                  {stat.change} vs mes anterior
                </span>
              </p>
            </div>
            <div className="h-10 w-10 rounded-full bg-primary-soft flex items-center justify-center text-primary">
              {stat.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}