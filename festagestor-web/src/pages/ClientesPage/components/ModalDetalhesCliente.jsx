import { useEffect } from "react";
import { MapPin, Phone, X } from "lucide-react";
import { obterIniciais } from "../../../utils/formatters";

export function ModalDetalhesCliente({ isOpen, onClose, cliente }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !cliente) return null;

  const endereco = cliente.endereco ?? {};
  const linhaEndereco = [endereco.logradouro, endereco.numero].filter(Boolean).join(", ");

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-detalhes-cliente-titulo"
        className="w-full max-w-md rounded-xl bg-surface shadow-xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border/60 p-6 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 shrink-0 rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground flex items-center justify-center font-bold text-lg shadow-sm">
              {obterIniciais(cliente.nome)}
            </div>
            <div className="min-w-0">
              <h2
                id="modal-detalhes-cliente-titulo"
                className="text-xl font-bold text-foreground truncate"
              >
                {cliente.nome}
              </h2>
              <span className="text-sm text-muted-foreground font-medium">
                Cód: {cliente.id}
              </span>
            </div>
          </div>
          <button
            type="button"
            aria-label="Fechar detalhes"
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer p-1 rounded-full hover:bg-accent"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="bg-surface-muted/60 rounded-lg p-3 border border-border/60">
            <span className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
              Telefone
            </span>
            <span className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <Phone className="w-4 h-4 text-primary" />
              {cliente.telefone}
            </span>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-foreground mb-3 border-b border-border/60 pb-2 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-primary" />
              Endereço
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2 flex flex-col">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Rua
                </span>
                <span className="text-sm font-medium text-foreground">
                  {linhaEndereco || "Não informado"}
                </span>
              </div>
              {endereco.complemento && (
                <div className="col-span-2 flex flex-col">
                  <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                    Complemento
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {endereco.complemento}
                  </span>
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Bairro
                </span>
                <span className="text-sm font-medium text-foreground">
                  {endereco.bairro || "Não informado"}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  CEP
                </span>
                <span className="text-sm font-medium text-foreground">
                  {endereco.cep || "Não informado"}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Cidade
                </span>
                <span className="text-sm font-medium text-foreground">
                  {endereco.cidade || "Não informada"}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1">
                  Estado
                </span>
                <span className="text-sm font-medium text-foreground">
                  {endereco.uf || "—"}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-border/60 p-4 bg-surface-muted/60 rounded-b-xl flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md bg-surface border border-input px-5 py-2 text-sm font-semibold text-foreground/80 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-primary transition-colors cursor-pointer shadow-sm"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
