import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Loader2,
  Package,
  User,
} from "lucide-react";
import { formatarDataHora, formatarMoeda } from "../../../utils/formatters";

export function ResumoFinanceiroAluguel({
  clienteSelecionado,
  dataEntrega,
  dataRetirada,
  duracaoTexto,
  itensCesta,
  totais,
  pendenciasValidacao,
  podeConcluir,
  isSubmitting,
}) {
  return (
    <aside className="lg:sticky lg:top-8 rounded-xl border border-border bg-surface p-6 shadow-sm space-y-5">
      <div>
        <h2 className="text-lg font-bold text-foreground">Resumo do Contrato</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Valores calculados automaticamente em tempo real
        </p>
      </div>

      {/* Resumo de Cliente e Período */}
      <div className="space-y-3 rounded-lg bg-surface-muted/60 border border-border/60 p-3.5 text-xs">
        <div className="flex items-start gap-2.5">
          <User className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="min-w-0">
            <span className="block font-semibold uppercase tracking-wider text-[10px] text-muted-foreground">
              Cliente
            </span>
            <span className="font-semibold text-foreground block truncate">
              {clienteSelecionado ? clienteSelecionado.nome : "Não selecionado"}
            </span>
          </div>
        </div>

        <div className="flex items-start gap-2.5 pt-2 border-t border-border/60">
          <CalendarClock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <span className="block font-semibold uppercase tracking-wider text-[10px] text-muted-foreground">
              Período
            </span>
            {dataEntrega && dataRetirada ? (
              <>
                <p className="text-foreground">
                  <span className="text-muted-foreground">De:</span>{" "}
                  {formatarDataHora(dataEntrega)}
                </p>
                <p className="text-foreground">
                  <span className="text-muted-foreground">Até:</span>{" "}
                  {formatarDataHora(dataRetirada)}
                </p>
                {duracaoTexto && (
                  <p className="text-primary font-semibold pt-0.5">
                    Duração: {duracaoTexto}
                  </p>
                )}
              </>
            ) : (
              <span className="text-muted-foreground">Defina entrega e retirada</span>
            )}
          </div>
        </div>
      </div>

      {/* Resumo rápido dos itens na cesta */}
      <div>
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          <span>Cesta ({totais.totalItensDistintos})</span>
          <span>{totais.totalUnidades} un.</span>
        </div>

        {itensCesta.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border py-4 px-3 text-center text-xs text-muted-foreground">
            Adicione brinquedos ou decorações para compor o valor.
          </div>
        ) : (
          <ul className="max-h-44 overflow-y-auto divide-y divide-border/50 border-y border-border/60">
            {itensCesta.map((item) => (
              <li
                key={item.idItem}
                className="py-2 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <Package className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate font-medium text-foreground">
                    {item.nome}
                  </span>
                  <span className="text-muted-foreground shrink-0">
                    x{item.quantidade}
                  </span>
                </div>
                <span className="font-semibold text-foreground shrink-0">
                  {formatarMoeda(item.precoUnitario * item.quantidade)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Composição Financeira */}
      <div className="space-y-2 text-sm pt-1">
        <div className="flex items-center justify-between text-muted-foreground">
          <span>Subtotal dos itens</span>
          <span className="font-medium text-foreground">
            {formatarMoeda(totais.subtotalItens)}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>+ Frete</span>
          <span className="font-medium text-foreground">
            {formatarMoeda(totais.valorFrete)}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>+ Acréscimo</span>
          <span className="font-medium text-foreground">
            {formatarMoeda(totais.valorAcrescimo)}
          </span>
        </div>

        <div className="flex items-center justify-between text-muted-foreground">
          <span>- Desconto</span>
          <span className="font-medium text-danger">
            - {formatarMoeda(totais.valorDesconto)}
          </span>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-border">
          <span className="text-base font-bold text-foreground">Valor Total</span>
          <span
            className={`text-2xl font-extrabold ${
              totais.descontoExcedeTotal ? "text-danger" : "text-primary"
            }`}
          >
            {formatarMoeda(Math.max(0, totais.valorTotal))}
          </span>
        </div>
      </div>

      {/* Checklist de pendências para orientar o administrador */}
      {pendenciasValidacao.length > 0 ? (
        <div className="rounded-lg bg-warning/10 border border-warning/30 p-3 space-y-1.5">
          <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <AlertCircle className="w-3.5 h-3.5 text-warning shrink-0" />
            Para concluir o aluguel:
          </p>
          <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5">
            {pendenciasValidacao.map((pendencia) => (
              <li key={pendencia}>{pendencia}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-lg bg-success/10 border border-success/30 p-3 flex items-center gap-2 text-xs font-medium text-success">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          Contrato pronto para ser registrado!
        </div>
      )}

      <button
        type="submit"
        disabled={!podeConcluir || isSubmitting}
        className={`w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold text-white shadow transition-colors ${
          podeConcluir && !isSubmitting
            ? "bg-success hover:bg-success/90 cursor-pointer"
            : "bg-muted-foreground/50 cursor-not-allowed"
        }`}
      >
        {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
        {isSubmitting ? "Registrando contrato..." : "Concluir Aluguel"}
      </button>
    </aside>
  );
}
