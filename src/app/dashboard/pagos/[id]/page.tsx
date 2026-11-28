import { notFound } from "next/navigation";
import { ReceiptDetailView } from "@/components/receipts/receipt-detail";
import { getReceipt } from "@/lib/payments/data";

export default async function PanelReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const receipt = await getReceipt(Number(id), "panel");
  if (!receipt) notFound();

  return (
    <ReceiptDetailView
      receipt={receipt}
      backHref={`/dashboard/pedidos/${receipt.pedido}`}
      backLabel="Volver al pedido"
    />
  );
}
