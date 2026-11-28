import { PlaceholderPage } from "@/components/ui/placeholder-page";

interface PedidoDetallePageProps {
  params: Promise<{ id: string }>;
}

export default async function PedidoDetallePage({
  params,
}: PedidoDetallePageProps) {
  const { id } = await params;

  return (
    <PlaceholderPage
      title={`Pedido ${id}`}
      description="Detalle, estado e historial del pedido."
    />
  );
}
