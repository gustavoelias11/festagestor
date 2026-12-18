import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, Search, X } from "lucide-react";

/**
 * Combobox reutilizável com busca instantânea, carregamento sob demanda (onOpen)
 * e suporte a renderização customizada das opções (para Clientes e Itens).
 */
export function ComboboxSelect({
  options = [],
  value = null,
  onChange,
  onOpen,
  isLoading = false,
  placeholder = "Selecione uma opção...",
  searchPlaceholder = "Digite para filtrar...",
  emptyMessage = "Nenhum resultado encontrado.",
  getOptionKey = (opt) => opt.id,
  getOptionLabel = (opt) => opt.label ?? opt.nome ?? "",
  getOptionSearchText = (opt) => opt.label ?? opt.nome ?? "",
  isOptionDisabled = () => false,
  renderOption,
  keepOpenOnSelect = false,
  clearable = true,
  disabled = false,
  id,
}) {
  const generatedId = useId();
  const comboboxId = id ?? generatedId;
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");

  const opcaoSelecionada = useMemo(() => {
    if (value === null || value === undefined || value === "") return null;
    return options.find((opt) => getOptionKey(opt) === value) ?? null;
  }, [options, value, getOptionKey]);

  const opcoesFiltradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    if (!termo) return options;
    return options.filter((opt) =>
      (getOptionSearchText(opt) ?? "").toLowerCase().includes(termo),
    );
  }, [options, busca, getOptionSearchText]);

  const abrirDropdown = () => {
    if (disabled) return;
    setAberto(true);
    setBusca("");
    onOpen?.();
  };

  const fecharDropdown = () => {
    setAberto(false);
    setBusca("");
  };

  useEffect(() => {
    if (!aberto) return;
    const timer = setTimeout(() => {
      searchInputRef.current?.focus();
    }, 10);
    return () => clearTimeout(timer);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;

    const handleClickFora = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        fecharDropdown();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        fecharDropdown();
      }
    };

    document.addEventListener("mousedown", handleClickFora);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickFora);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [aberto]);

  const selecionarOpcao = (opt) => {
    if (isOptionDisabled(opt)) return;
    onChange?.(opt);
    if (keepOpenOnSelect) {
      setBusca("");
      searchInputRef.current?.focus();
    } else {
      fecharDropdown();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <button
          id={comboboxId}
          type="button"
          disabled={disabled}
          aria-expanded={aberto}
          aria-haspopup="listbox"
          onClick={() => (aberto ? fecharDropdown() : abrirDropdown())}
          className={`flex min-h-10 w-full items-center justify-between gap-2 rounded-md border border-input bg-surface px-3 py-2 text-left text-sm shadow-sm transition-colors focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${
            opcaoSelecionada ? "text-foreground font-medium" : "text-muted-foreground"
          }`}
        >
          <span className="truncate">
            {opcaoSelecionada ? getOptionLabel(opcaoSelecionada) : placeholder}
          </span>
          <span className="flex items-center gap-1 shrink-0">
            {isLoading && (
              <Loader2 className="w-4 h-4 animate-spin text-primary" />
            )}
            <ChevronDown
              className={`w-4 h-4 text-muted-foreground transition-transform ${
                aberto ? "rotate-180" : ""
              }`}
            />
          </span>
        </button>

        {clearable && opcaoSelecionada && !disabled && (
          <button
            type="button"
            title="Limpar seleção"
            aria-label="Limpar seleção"
            onClick={(e) => {
              e.stopPropagation();
              onChange?.(null);
            }}
            className="absolute right-8 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {aberto && (
        <div className="absolute left-0 right-0 z-30 mt-1.5 rounded-xl border border-border bg-surface shadow-xl overflow-hidden">
          <div className="border-b border-border/60 p-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                ref={searchInputRef}
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder={searchPlaceholder}
                className="h-9 w-full rounded-md border border-input bg-background pl-8 pr-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
              />
            </div>
          </div>

          <ul
            role="listbox"
            className="max-h-64 overflow-y-auto py-1 divide-y divide-border/40"
          >
            {isLoading && options.length === 0 ? (
              <li className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                Carregando opções...
              </li>
            ) : opcoesFiltradas.length === 0 ? (
              <li className="py-6 px-4 text-center text-sm text-muted-foreground">
                {emptyMessage}
              </li>
            ) : (
              opcoesFiltradas.map((opt) => {
                const chave = getOptionKey(opt);
                const selecionado = value !== null && chave === value;
                const desabilitado = isOptionDisabled(opt);

                return (
                  <li
                    key={chave}
                    role="option"
                    aria-selected={selecionado}
                    aria-disabled={desabilitado}
                    onClick={() => selecionarOpcao(opt)}
                    className={`flex items-center justify-between gap-3 px-3 py-2.5 text-sm transition-colors ${
                      desabilitado
                        ? "opacity-55 cursor-not-allowed bg-surface-muted/40"
                        : selecionado
                          ? "bg-primary/5 text-foreground cursor-pointer"
                          : "hover:bg-accent cursor-pointer"
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      {renderOption ? (
                        renderOption(opt, { selecionado, desabilitado })
                      ) : (
                        <span className="block truncate font-medium">
                          {getOptionLabel(opt)}
                        </span>
                      )}
                    </div>
                    {selecionado && (
                      <Check className="w-4 h-4 shrink-0 text-primary" />
                    )}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
