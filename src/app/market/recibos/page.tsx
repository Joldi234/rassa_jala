import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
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
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <PageHeader title="Mis recibos" description="Pagos registrados de tus pedidos." />
      {receipts.length === 0 ? (
        <EmptyState
          title="No tienes recibos aún"
          description="Cuando se registre el pago de un pedido, aparecerá aquí."
        />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Recibos</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHeaderCell>Folio</TableHeaderCell>
                  <TableHeaderCell>Pedido</TableHeaderCell>
                  <TableHeaderCell>Monto</TableHeaderCell>
                  <TableHeaderCell>Fecha</TableHeaderCell>
                  <TableHeaderCell />
                </TableRow>
              </TableHeader>
              <TableBody>
                {receipts.map((receipt) => (
                  <TableRow key={receipt.id}>
                    <TableCell>{receipt.folio}</TableCell>
                    <TableCell>#{receipt.pedido}</TableCell>
                    <TableCell>{mxnFormatter.format(receipt.monto)}</TableCell>
                    <TableCell>
                      {mexicanDateTimeFormatter.format(new Date(receipt.fechaPago))}
                    </TableCell>
                    <TableCell>
                      <Button asChild variant="ghost" size="sm">
                        <Link href={`/market/recibos/${receipt.id}`}>Ver</Link>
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
