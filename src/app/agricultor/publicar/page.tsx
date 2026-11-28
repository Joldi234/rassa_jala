import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { requirePanelUser } from "@/lib/auth/roles";
import {
  cancelPublication,
  createPublication,
} from "@/lib/publications/actions";
import { listFarmerPublications } from "@/lib/publications/data";
import { formatMexicanDate, isMondayInMexico } from "@/lib/week";

const statusLabels = {
  borrador: "Borrador",
  publicado: "Publicada",
  cerrado: "Cerrada",
  cancelado: "Cancelada",
} as const;

const statusVariants = {
  borrador: "warning",
  publicado: "success",
  cerrado: "secondary",
  cancelado: "outline",
} as const;

export default async function PublicarPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const context = await requirePanelUser();
  const publications = await listFarmerPublications(context.profile.id_usuario);
  const monday = isMondayInMexico();

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-6 p-4">
      <PageHeader
        title="Publicaciones semanales"
        description="Prepara la publicación de la próxima semana y administra sus productos."
        action={
          <form action={createPublication}>
            <Button type="submit" disabled={!monday}>
              Nueva publicación
            </Button>
          </form>
        }
      />

      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {!monday && (
        <p className="rounded-md bg-muted p-3 text-sm text-muted">
          Las publicaciones solo pueden crearse o editarse los lunes.
        </p>
      )}

      {publications.length === 0 ? (
        <EmptyState
          title="Aún no hay publicaciones"
          description="Crea una publicación el lunes para ofrecer tus productos de la próxima semana."
        />
      ) : (
        <div className="overflow-x-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Semana</TableHeaderCell>
                <TableHeaderCell>Fecha</TableHeaderCell>
                <TableHeaderCell>Estado</TableHeaderCell>
                <TableHeaderCell>Productos</TableHeaderCell>
                <TableHeaderCell className="text-right">Acciones</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {publications.map((publication) => (
                <TableRow key={publication.id}>
                  <TableCell>
                    Semana {publication.week} de {publication.year}
                  </TableCell>
                  <TableCell>{formatMexicanDate(publication.fecha)}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariants[publication.estado]}>
                      {statusLabels[publication.estado]}
                    </Badge>
                  </TableCell>
                  <TableCell>{publication.items.length}</TableCell>
                  <TableCell className="flex justify-end gap-2">
                    <Button asChild size="sm" variant="outline">
                      <Link href={`/agricultor/publicar/${publication.id}`}>
                        {publication.estado === "borrador" ? "Editar" : "Ver"}
                      </Link>
                    </Button>
                    {publication.estado === "borrador" && (
                      <form action={cancelPublication}>
                        <input type="hidden" name="publicacion_id" value={publication.id} />
                        <Button type="submit" size="sm" variant="ghost">
                          Cancelar
                        </Button>
                      </form>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </main>
  );
}
