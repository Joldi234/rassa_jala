import { notFound } from "next/navigation";
import { ReceiptDetailView } from "@/components/receipts/receipt-detail";
import { getReceipt } from "@/lib/payments/data";

export default async function BuyerReceiptPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const receipt = await getReceipt(Number(id), "buyer");
  if (!receipt) notFound();

  return (
    <ReceiptDetailView
      receipt={receipt}
      backHref="/market/recibos"
      backLabel="Volver a mis recibos"
    />
  );
}
