"use client";

import { useState } from "react";
import { Home, ShoppingCart, User, Search, Plus } from "lucide-react";
import { Image } from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PWA_BOTTOM_NAV } from "@/components/layout/mobile-bottom-nav";

export default function MarketPage() {
  const [search, setSearch] = useState("");

  const productos = [
    { id: "1", nombre: "Tomate Saladet", categoria: "Verduras", precio: "$25.00", unidad: "kg", stock: 50, imagen: "🍅", agricultor: "Juan Pérez" },
    { id: "2", nombre: "Cebolla Blanca", categoria: "Verduras", precio: "$18.00", unidad: "kg", stock: 40, imagen: "🧅", agricultor: "María López" },
    { id: "3", nombre: "Lechuga Romana", categoria: "Verduras", precio: "$15.00", unidad: "pieza", stock: 30, imagen: "🥬", agricultor: "Pedro González" },
    { id: "P-004", nombre: "Zanahoria", categoria: "Tubérculos", precio: "$22.00", unidad: "kg", stock: 30, imagen: "🥕", agricultor: "Juan Pérez" },
    { id: "P-005", nombre: "Chile Serrano", categoria: "Verduras", precio: "$35.00", unidad: "kg", stock: 15, imagen: "🌶️", agricultor: "Rosa Martínez" },
    { id: "P-006", nombre: "Cilantro", categoria: "Verduras", precio: "$10.00", unidad: "manojo", stock: 25, imagen: "🌿", agricultor: "Rosa Martínez" },
  ];

  const filtrados = productos.filter(p =>
    p.nombre.toLowerCase().includes(search.toLowerCase()) ||
    p.categoria.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-full bg-primary flex items-center justify-center text-white">
              <span className="text-[10px]">🌱</span>
            </div>
            <div className="flex flex-col">
              <p className="text-sm font-medium text-foreground">Hola, Lucía</p>
              <p className="text-xs text-muted">Mercado de la semana</p>
            </div>
          </div>
          <div className="relative">
            <input
              type="text"
              placeholder="Buscar productos..."
              className="w-48 rounded-md border border-input bg-surface px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <span className="absolute right-2.5 top-2.5 text-muted">
              <Search className="h-4 w-4" />
            </span>
          </div>
        </div>
        <button className="rounded-md bg-primary text-primary-foreground px-3 py-2 text-sm hover:bg-primary/90">
          <Plus className="h-4 w-4" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex flex-col">
            <p className="text-xs font-medium tracking-wider text-clay uppercase">Mercado de la semana</h1>
            <p className="text-xl font-serif font-bold text-foreground">Semana 45</p>
          </div>
          <div className="rounded-lg border border-primary-soft bg-primary-soft px-3 py-1 text-sm text-primary">
            <span className="mr-1">⏰</span>
            <span>Cierra en 3 días, 14:20</span>
          </div>
        </div>

        {/* Crédito familiar */}
        <div className="mt-4 rounded-xl border border-oak-soft bg-ocre-soft p-4 flex flex-col gap-2">
          <div className="flex justify-between items-center">
            <div className="flex flex-col">
              <p className="text-sm font-medium text-muted">Crédito familiar</p>
              <p className="text-sm font-semibold text-foreground">Familia Pérez</p>
            </div>
            <div className="text-right text-sm font-bold text-primary">$500.00</p>
          </div>
          <div className="flex h-2 w-full rounded-md bg-surface/50">
            <div className="h-full w-3/4 bg-ochre rounded-md"></div>
          </div>
          <div className="flex justify-between text-xs text-muted">
            <span>Disponible: $250.00</span>
            <span>Usado: $250.00</span>
          </div>
        </div>

        {/* Categorías */}
        <div className="flex flex-wrap gap-2 mt-4 mb-4">
          {[("Todas", "Verduras", "Frutas", "Lácteos", "Legumbres", "Hierbas y Especias", "Tubérculos")] as const].map((cat, i) => (
            <button key={cat} className="rounded-full border border-border bg-surface px-3 py-1 text-sm font-medium text-muted hover:bg-accent hover:text-accent-foreground">
              {cat}
            </button>
          ))}
        </div>

        {/* Productos */}
        <div className="grid grid-cols-2 gap-4">
          {filtrados.map((prod) => (
            <div key={prod.id} className="flex flex-col rounded-xl border border-border bg-surface p-4">
              <div className="flex items-center justify-center h-24 rounded-xl bg-surface/50">
                <span className="text-2xl">{prod.imagen}</span>
              </div>
              <div className="flex-1 mt-2">
                <p className="text-sm font-semibold text-foreground">{prod.nombre_producto}</p>
                <p className="text-xs text-muted">{prod.categoria}</p>
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-sm font-bold text-foreground">{producto.precio}</span>
                <span className="text-xs text-muted">{producto.unidad}</span>
              </div>
              <Button size="sm" className="w-full mt-2 text-xs">
                +
              </Button>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-14 bg-surface border-t border-border">
        <div className="flex items-center justify-around px-4 py-2">
          <Button className="flex flex-col items-center gap-1 w-12 bg-primary text-primary-foreground">
            <Home className="h-5 w-5" />
            <span className="text-[10px]">Inicio</span>
          </Button>
          <Button className="flex flex-col items-center gap-1 w-12 text-muted hover:bg-accent hover:text-accent-foreground">
            <ShoppingCart className="h-5 w-5" />
            <span className="text-[10px]">Carrito</span>
          </Button>
          <Button className="flex flex-col items-center gap-1 w-12 text-muted hover:bg-accent hover:text-accent-foreground">
            <ClipboardList className="h-5 w-5" />
            <span className="text-[10px]">Pedidos</span>
          </Button>
          <Button className="flex flex-col items-center gap-1 w-12 text-muted hover:bg-accent hover:text-accent-foreground">
            <User className="h-5 w-5" />
            <span className="text-[10px]">Perfil</span>
          </Button>
        </div>
      </nav>
    </div>
  );
}