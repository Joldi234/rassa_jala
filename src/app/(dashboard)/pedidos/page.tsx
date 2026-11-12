"use client";

import { useState } from "react";
import { Plus, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableHeader, TableHeaderCell, TableRow, TableCell } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

const ORDER_STATUSES: Record<string, string> = {
  pendiente: "Pendiente",
  confirmado: "Confirmado",
  en_preparacion: "En proceso",
  listo_para_retirar: "Listo para retirar",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

const STATUS_CONFIG: Record<string, { bg: string; text: string }> = {
  pendiente: { bg: "bg-ochre-soft", text: "text-ochre-900" },
  confirmado: { bg: "bg-primary-soft", text: "text-primary-900" },
  en_preparacion: { bg: "bg-primary-soft", text: "text-primary-900" },
  listo_para_retirar: { bg: "bg-primary-soft", text: "text-primary-900" },
  entregado: { bg: "bg-green-50", text: "text-green-700" },
  cancelado: { bg: "bg-clay-soft", text: "text-clay-900" },
};

const orders = [
  { id: "PED-001", cliente: "Ana Ramírez", estado: "Pendiente", monto: "$450.00", productos: 4 },
  { id: "PED-002", cliente: "José Sánchez", estado: "Confirmado", monto: "$280.00", productos: 3 },
  { id: "PED-003", cliente: "Sofía Torres", estado: "Entregado", monto: "$180.00", productos: 5 },
  { id: "PED-004", cliente: "Luis Flores", estado: "Pendiente", monto: "$89.00", productos: 3 },
  { id: "PED-005", cliente: "Carlos Hernández", estado: "Listo para retirar", monto: "$210.00", productos: 6 },
  { id: "PED-006", cliente: "Martha Díaz", estado: "Entregado", monto: "$65.00", productos: 4 },
];

export default function PedidosPage() {
  const [filterStatus, setFilterStatus] = useState("todos");

  const filteredOrders = orders.filter(
    (o) => filterStatus === "todos" || o.estado === filterStatus
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Pedidos
          </h1>
          <p className="text-muted text-sm">
            Gestiona todos los pedidos de la plataforma
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button className="flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <span className="h-4 w-4">+</span>
            Nuevo pedido
          </Button>
          <Button outline className="flex items-center gap-2 rounded-md bg-transparent px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <Filter className="h-4 w-4 mr-2" />
            Filtrar
          </Button>
          <Button outline className="flex items-center gap-2 rounded-md bg-transparent px-3 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            <Print className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
        </div>
      </div>

      <div className="flex flex-col">
        <div className="-mx-4 overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell className="w-[80px]">ID Pedido</TableHeaderCell>
                <TableHeaderCell className="w-[200px]">Cliente</TableHeaderCell>
                <TableHeaderCell className="w-[120px]">Estado</TableHeaderCell>
                <TableHeaderCell className="w-[100px] text-right">Total</TableHeaderCell>
                <TableHeaderCell className="w-[100px] text-right">Acciones</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredOrders.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="font-medium text-foreground">{order.id}</TableCell>
                  <TableCell>{order.cliente}</TableCell>
                  <TableCell>{order.fecha}</TableCell>
                  <TableCell>
                    <Badge className={STATUS_CONFIG[order.estado as keyof typeof STATUS_CONFIG]?.bg || ""}>
                      {STATUS_LABELS[order.estado]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm font-medium text-foreground">{order.monto}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" className="px-2 py-1">
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}

import { ArrowRight } from "lucide-react";