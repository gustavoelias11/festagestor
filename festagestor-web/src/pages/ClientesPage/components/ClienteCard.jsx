import { Pen, Phone, Trash2 } from "lucide-react";
import { obterIniciais } from "../../../utils/formatters";

export function ClienteCard({ cliente, onEditar, onExcluir, onDetalhe }) {
  const cidade = cliente.endereco?.cidade || "Não informada";
  const uf = cliente.endereco?.uf || "—";

  return (
    <div
      className="flex flex-col rounded-xl border border-border bg-surface text-foreground shadow-sm hover:shadow-md transition-shadow cursor-pointer"
      onClick={() => onDetalhe(cliente)}
    >
      <div className="p-6 flex flex-col flex-1">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 shrink-0 rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground flex items-center justify-center font-bold text-lg shadow-sm">
              {obterIniciais(cliente.nome)}
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-lg leading-tight truncate text-foreground">
                {cliente.nome}
              </h3>
              <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
                <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{cliente.telefone}</span>
              </div>
            </div>
          </div>
          <div className="flex gap-1 shrink-0">
            <button
              type="button"
              title="Editar cliente"
              aria-label={`Editar ${cliente.nome}`}
              onClick={(e) => {
                e.stopPropagation();
                onEditar(cliente.id);
              }}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-accent hover:text-accent-foreground h-8 w-8 cursor-pointer"
            >
              <Pen className="w-4 h-4 text-muted-foreground" />
            </button>
            <button
              type="button"
              title="Excluir cliente"
              aria-label={`Excluir ${cliente.nome}`}
              onClick={(e) => {
                e.stopPropagation();
                onExcluir(cliente.id);
              }}
              className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring hover:bg-danger/10 h-8 w-8 cursor-pointer"
            >
              <Trash2 className="w-4 h-4 text-danger" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 pt-4 mt-auto border-t border-border/60">
          <div className="min-w-0">
            <p className="text-sm font-medium text-foreground truncate">{cidade}</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              Cidade
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-foreground">{uf}</p>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
              Estado
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
