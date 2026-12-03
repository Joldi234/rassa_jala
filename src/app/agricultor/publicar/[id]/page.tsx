import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { requirePanelUser } from "@/lib/auth/roles";
import { mxnFormatter } from "@/lib/format";
import {
  addPublicationItem,
  closePublication,
  publishPublication,
  removePublicationItem,
  updatePublicationItem,
} from "@/lib/publications/actions";
import {
  getFarmerPublication,
  getPublicationOptions,
  type FarmerPublicationItem,
  type PublicationOption,
} from "@/lib/publications/data";
import { formatMexicanDate } from "@/lib/week";

const statusLabels = {
  borrador: "Borrador",
  publicado: "Publicada",
  cerrado: "Cerrada",
  cancelado: "Cancelada",
} as const;

function optionSelect(
  name: string,
  options: PublicationOption[],
  selected: number,
  id: string,
) {
  const available = options.some((option) => option.id === selected);
  return (
    <select
      id={id}
      name={name}
      defaultValue={selected}
      className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
    >
      {!available && <option value={selected}>Ya no disponible</option>}
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </select>
  );
}

function itemForm(
  publicationId: number,
  item: FarmerPublicationItem,
  options: { products: PublicationOption[]; units: PublicationOption[] },
) {
  return (
    <form action={updatePublicationItem} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="publicacion_id" value={publicationId} />
      <input type="hidden" name="item_id" value={item.id} />
      <div className="w-40 space-y-1">
        <Label htmlFor={`producto-${item.id}`}>Producto</Label>
        {optionSelect(
          "fk_producto",
          options.products,
          item.fk_producto,
          `producto-${item.id}`,
        )}
      </div>
      <div className="w-32 space-y-1">
        <Label htmlFor={`unidad-${item.id}`}>Unidad</Label>
        {optionSelect("fk_unidad", options.units, item.fk_unidad, `unidad-${item.id}`)}
      </div>
      <div className="w-24 space-y-1">
        <Label htmlFor={`stock-${item.id}`}>Stock</Label>
        <Input
          id={`stock-${item.id}`}
          name="stock"
          type="number"
          min="1"
          step="1"
          defaultValue={item.stock}
        />
      </div>
      <div className="w-28 space-y-1">
        <Label htmlFor={`precio-${item.id}`}>Precio</Label>
        <Input
          id={`precio-${item.id}`}
          name="precio"
          type="number"
          min="0.01"
          step="0.01"
          defaultValue={item.precio}
        />
      </div>
      <div className="min-w-48 flex-1 space-y-1">
        <Label htmlFor={`foto-${item.id}`}>Foto (JPG, PNG, WEBP o GIF)</Label>
        <input type="hidden" name="foto" value={item.foto ?? ""} />
        <Input
          id={`foto-${item.id}`}
          name="foto_archivo"
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
        />
        {item.foto && (
          <p className="text-xs text-muted">Ya tiene foto; sube otra para reemplazarla.</p>
        )}
      </div>
      <Button type="submit" size="sm" variant="outline">
        Guardar
      </Button>
      <Button type="submit" size="sm" variant="ghost" formAction={removePublicationItem}>
        Quitar
      </Button>
    </form>
  );
}

export default async function PublicationDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const publicationId = Number(id);
  if (!Number.isInteger(publicationId) || publicationId <= 0) notFound();

  const { error } = await searchParams;
  const context = await requirePanelUser();
  const publication = await getFarmerPublication(
    context.profile.id_usuario,
    publicationId,
  );
  if (!publication) notFound();

  const options = await getPublicationOptions();
  const editable = publication.estado === "borrador";

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4">
      <PageHeader
        title={`Semana ${publication.week} de ${publication.year}`}
        description={formatMexicanDate(publication.fecha)}
        action={
          <div className="flex items-center gap-2">
            <Badge variant={publication.estado === "publicado" ? "success" : "warning"}>
              {statusLabels[publication.estado]}
            </Badge>
            <Button asChild size="sm" variant="outline">
              <Link href="/agricultor/publicar">Volver</Link>
            </Button>
          </div>
        }
      />

      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {publication.estado === "borrador" && (
        <form action={publishPublication}>
          <input type="hidden" name="publicacion_id" value={publication.id} />
          <Button type="submit" disabled={publication.items.length === 0}>
            Publicar semana
          </Button>
        </form>
      )}
      {publication.estado === "publicado" && (
        <form action={closePublication}>
          <input type="hidden" name="publicacion_id" value={publication.id} />
          <Button type="submit">Cerrar publicación</Button>
        </form>
      )}

      {editable && (
        <Card>
          <CardHeader>
            <CardTitle>Agregar producto</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={addPublicationItem} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="publicacion_id" value={publication.id} />
              <div className="w-48 space-y-1">
                <Label htmlFor="new-producto">Producto</Label>
                <select
                  id="new-producto"
                  name="fk_producto"
                  required
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {options.products.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-32 space-y-1">
                <Label htmlFor="new-unidad">Unidad</Label>
                <select
                  id="new-unidad"
                  name="fk_unidad"
                  required
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {options.units.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-24 space-y-1">
                <Label htmlFor="new-stock">Stock</Label>
                <Input id="new-stock" name="stock" type="number" min="1" step="1" required />
              </div>
              <div className="w-28 space-y-1">
                <Label htmlFor="new-precio">Precio</Label>
                <Input
                  id="new-precio"
                  name="precio"
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                />
              </div>
              <div className="min-w-48 flex-1 space-y-1">
                <Label htmlFor="new-foto">Foto (JPG, PNG, WEBP o GIF)</Label>
                <Input
                  id="new-foto"
                  name="foto_archivo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                />
              </div>
              <Button type="submit">Agregar</Button>
            </form>
          </CardContent>
        </Card>
      )}

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold text-foreground">
          Productos de la publicación
        </h2>
        {publication.items.length === 0 ? (
          <p className="text-sm text-muted">Aún no hay productos activos.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {publication.items.map((item) => (
              <div key={item.id} className="overflow-x-auto rounded-md border border-border p-3">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="font-medium">{mxnFormatter.format(item.precio)}</span>
                  <span className="text-muted">
                    {item.stock} disponibles
                  </span>
                </div>
                {editable ? (
                  itemForm(publication.id, item, options)
                ) : (
                  <p className="text-sm text-muted">
                    {options.products.find((option) => option.id === item.fk_producto)?.name ??
                      "Producto"}
                    {" · "}
                    {options.units.find((option) => option.id === item.fk_unidad)?.name ??
                      "Unidad"}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
