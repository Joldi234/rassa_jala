import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
} from "@/components/ui/table";
import { mxnFormatter } from "@/lib/format";
import type { ReceiptDetail } from "@/lib/payments/data";

type Props = {
  receipt: ReceiptDetail;
  backHref: string;
  backLabel: string;
};

export function ReceiptDetailView({ receipt, backHref, backLabel }: Props) {
  const rows: Array<[string, string]> = [
    ["Folio", receipt.folio],
    ["Pedido", `#${receipt.pedido}`],
    ["Cliente", receipt.clientName],
    ["Método de pago", receipt.paymentType],
    ["Monto", receipt.montoLabel],
    ["Referencia", receipt.referencia || "—"],
    ["Total del pedido", receipt.totalLabel],
    ["Fecha", receipt.fechaLabel],
  ];

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4">
      <PageHeader
        title={`Recibo ${receipt.folio}`}
        description={`Pedido #${receipt.pedido}`}
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={backHref}>{backLabel}</Link>
          </Button>
        }
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Detalle del pago</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2 p-4 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <span className="text-muted">{label}</span>
              <span className="text-right font-medium">{value}</span>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Productos</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Producto</TableHeaderCell>
                <TableHeaderCell>Cantidad</TableHeaderCell>
                <TableHeaderCell>Precio unitario</TableHeaderCell>
                <TableHeaderCell>Importe</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {receipt.lines.map((line, index) => (
                <TableRow key={`${line.name}-${index}`}>
                  <TableCell>{line.name}</TableCell>
                  <TableCell>{line.quantity}</TableCell>
                  <TableCell>{mxnFormatter.format(line.unitPrice)}</TableCell>
                  <TableCell>{mxnFormatter.format(line.amount)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
