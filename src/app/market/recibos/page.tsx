import Link from "next/link";
import { ReceiptText } from "lucide-react";
import { MarketHero } from "@/components/layout/market-hero";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { mexicanDateTimeFormatter, mxnFormatter } from "@/lib/format";
import { listBuyerReceipts } from "@/lib/payments/data";

export default async function BuyerReceiptsPage() {
  const receipts = await listBuyerReceipts();

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 sm:p-6">
      <MarketHero
        eyebrow="Pagos"
        title="Mis recibos"
        description="Consulta los pagos registrados de tus pedidos."
        action={
          <Button asChild variant="secondary" size="sm">
            <Link href="/market/pedidos">Ver mis pedidos</Link>
          </Button>
        }
      />

      {receipts.length === 0 ? (
        <Card className="border-dashed border-border bg-surface/60">
          <EmptyState
            title="No tienes recibos aún"
            description="Cuando se registre el pago de un pedido, aparecerá aquí."
            icon={<ReceiptText className="h-6 w-6" aria-hidden="true" />}
          />
        </Card>
      ) : (
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle className="text-xl">Recibos registrados</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Folio</TableHeaderCell>
                  <TableHeaderCell>Pedido</TableHeaderCell>
                  <TableHeaderCell>Monto</TableHeaderCell>
                  <TableHeaderCell>Fecha</TableHeaderCell>
                  <TableHeaderCell className="text-right">Acción</TableHeaderCell>
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipts.map((receipt) => (
                  <TableRow key={receipt.id}>
                    <TableCell className="font-medium">{receipt.folio}</TableCell>
                    <TableCell>#{receipt.pedido}</TableCell>
                    <TableCell>{mxnFormatter.format(receipt.monto)}</TableCell>
                    <TableCell>
                      {mexicanDateTimeFormatter.format(new Date(receipt.fechaPago))}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/market/recibos/${receipt.id}`}>Ver recibo</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
