import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { AlertCircle, Loader2, X } from "lucide-react";
import { MaskedInput } from "../../../components/ui/MaskedInput";
import { MASCARAS } from "../../../utils/mascaras";
import { useCep } from "../../../hooks/useCep";
import {
  apenasDigitos,
  normalizarErrosBackend,
  validarCpf,
} from "../../../utils/formatters";

const VALORES_INICIAIS = {
  nome: "",
  cpf: "",
  telefone: "",
  endereco: {
    cep: "",
    logradouro: "",
    numero: "",
    complemento: "",
    bairro: "",
    cidade: "",
    uf: "",
  },
};

const classesInput =
  "h-10 w-full rounded-md border border-input bg-surface px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-muted-foreground read-only:bg-surface-muted";
const classesLabel = "mb-1 block text-sm font-semibold text-foreground/80";

function MensagemErro({ erro }) {
  if (!erro) return null;
  return (
    <span className="text-xs font-semibold text-danger">{erro.message}</span>
  );
}

/**
 * Modal de formulário de cliente, reutilizado para cadastro e edição.
 * - Cadastro: envia { nome, cpf, telefone, endereco } para POST /clientes
 * - Edição: envia { nome, telefone, endereco } para PUT /clientes/{id} (CPF não é alterável)
 */
export function ModalCliente({
  isOpen,
  onClose,
  onSalvar,
  clienteSelecionado = null,
  errosBackend,
  isSubmitting = false,
}) {
  const isEdicao = !!clienteSelecionado;
  const { buscarCep, buscandoCep, erroCep, resetarCep } = useCep();

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    setFocus,
    getFieldState,
    formState: { errors, isValid },
  } = useForm({
    defaultValues: VALORES_INICIAIS,
    mode: "onChange",
  });

  useEffect(() => {
    if (!isOpen) return;
    resetarCep();
    if (clienteSelecionado) {
      reset({
        nome: clienteSelecionado.nome ?? "",
        cpf: "",
        telefone: clienteSelecionado.telefone ?? "",
        endereco: {
          cep: clienteSelecionado.endereco?.cep ?? "",
          logradouro: clienteSelecionado.endereco?.logradouro ?? "",
          numero: clienteSelecionado.endereco?.numero ?? "",
          complemento: clienteSelecionado.endereco?.complemento ?? "",
          bairro: clienteSelecionado.endereco?.bairro ?? "",
          cidade: clienteSelecionado.endereco?.cidade ?? "",
          uf: clienteSelecionado.endereco?.uf ?? "",
        },
      });
    } else {
      reset(VALORES_INICIAIS);
    }
  }, [isOpen, clienteSelecionado, reset, resetarCep]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !isSubmitting) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Busca o CEP apenas no onBlur (evita uma requisição por tecla digitada)
  const handleCepBlur = async (cepDigitado) => {
    if (isEdicao && !getFieldState("endereco.cep").isDirty) return;

    const endereco = await buscarCep(cepDigitado);
    if (!endereco) return;

    const opcoes = { shouldValidate: true, shouldDirty: true };
    setValue("endereco.logradouro", endereco.logradouro, opcoes);
    setValue("endereco.bairro", endereco.bairro, opcoes);
    setValue("endereco.cidade", endereco.cidade, opcoes);
    setValue("endereco.uf", endereco.uf, opcoes);
    setFocus("endereco.numero");
  };

  const prepararEnvio = (dados) => {
    const endereco = {
      logradouro: dados.endereco.logradouro.trim(),
      numero: dados.endereco.numero.trim(),
      bairro: dados.endereco.bairro.trim(),
      complemento: dados.endereco.complemento?.trim() || null,
      cidade: dados.endereco.cidade.trim(),
      uf: dados.endereco.uf.trim().toUpperCase(),
      cep: dados.endereco.cep,
    };

    const payload = isEdicao
      ? {
          id: clienteSelecionado.id,
          nome: dados.nome.trim(),
          telefone: dados.telefone,
          endereco,
        }
      : {
          nome: dados.nome.trim(),
          cpf: dados.cpf,
          telefone: dados.telefone,
          endereco,
        };

    onSalvar(payload);
  };

  if (!isOpen) return null;

  const listaErrosBackend = normalizarErrosBackend(errosBackend);
  const titulo = isEdicao ? "Alterar Cliente" : "Novo Cliente";

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-cliente-titulo"
        className="w-full max-w-lg rounded-xl bg-surface p-6 shadow-xl z-50 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="modal-cliente-titulo" className="text-xl font-bold text-foreground">
            {titulo}
          </h2>
          <button
            type="button"
            aria-label="Fechar modal"
            disabled={isSubmitting}
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer p-1 rounded-full hover:bg-accent disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {listaErrosBackend.length > 0 && (
          <div
            role="alert"
            className="mb-4 rounded-md bg-danger/10 p-4 border border-danger/20"
          >
            <h3 className="text-sm font-bold text-danger">
              {isEdicao
                ? "Não foi possível atualizar o cliente:"
                : "Não foi possível salvar o cliente:"}
            </h3>
            <ul className="mt-2 text-sm text-danger list-disc list-inside space-y-1">
              {listaErrosBackend.map((erro) => (
                <li key={erro.id}>{erro.texto}</li>
              ))}
            </ul>
          </div>
        )}

        <form onSubmit={handleSubmit(prepararEnvio)} className="space-y-4" noValidate>
          {/* Dados pessoais */}
          <div>
            <label htmlFor="cliente-nome" className={classesLabel}>
              Nome completo
            </label>
            <input
              id="cliente-nome"
              type="text"
              autoComplete="name"
              {...register("nome", {
                required: "O nome do cliente é obrigatório!",
                validate: (v) => v.trim().length > 0 || "O nome do cliente é obrigatório!",
              })}
              className={classesInput}
            />
            <MensagemErro erro={errors.nome} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {!isEdicao && (
              <div>
                <label htmlFor="cliente-cpf" className={classesLabel}>
                  CPF
                </label>
                <Controller
                  name="cpf"
                  control={control}
                  rules={{
                    required: "O CPF é obrigatório!",
                    validate: (v) => validarCpf(v) || "Informe um CPF válido!",
                  }}
                  render={({ field }) => (
                    <MaskedInput
                      {...field}
                      id="cliente-cpf"
                      mask={MASCARAS.cpf}
                      placeholder="000.000.000-00"
                      inputMode="numeric"
                    />
                  )}
                />
                <MensagemErro erro={errors.cpf} />
              </div>
            )}

            <div className={isEdicao ? "sm:col-span-2" : ""}>
              <label htmlFor="cliente-telefone" className={classesLabel}>
                Telefone
              </label>
              <Controller
                name="telefone"
                control={control}
                rules={{
                  required: "O telefone é obrigatório!",
                  validate: (v) =>
                    apenasDigitos(v).length >= 10 || "Informe um telefone válido com DDD!",
                }}
                render={({ field }) => (
                  <MaskedInput
                    {...field}
                    id="cliente-telefone"
                    mask={MASCARAS.telefone}
                    placeholder="(00) 00000-0000"
                    inputMode="tel"
                  />
                )}
              />
              <MensagemErro erro={errors.telefone} />
            </div>
          </div>

          {/* Endereço */}
          <div className="pt-2 border-t border-border/60">
            <h3 className="text-sm font-semibold text-foreground mt-2 mb-3">Endereço</h3>

            <div className="space-y-4">
              <div className="sm:w-1/2">
                <label htmlFor="cliente-cep" className={classesLabel}>
                  CEP
                </label>
                <div className="relative">
                  <Controller
                    name="endereco.cep"
                    control={control}
                    rules={{
                      required: "O CEP é obrigatório!",
                      validate: (v) =>
                        apenasDigitos(v).length === 8 || "O CEP deve ter 8 dígitos!",
                    }}
                    render={({ field }) => (
                      <MaskedInput
                        {...field}
                        id="cliente-cep"
                        mask={MASCARAS.cep}
                        placeholder="00000-000"
                        inputMode="numeric"
                        className="pr-9"
                        onBlur={() => {
                          field.onBlur();
                          handleCepBlur(field.value);
                        }}
                      />
                    )}
                  />
                  {buscandoCep && (
                    <Loader2
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-primary"
                      aria-label="Buscando endereço"
                    />
                  )}
                </div>
                {errors.endereco?.cep ? (
                  <MensagemErro erro={errors.endereco.cep} />
                ) : (
                  <span className="text-xs text-muted-foreground">
                    Ao sair do campo, o endereço é preenchido automaticamente.
                  </span>
                )}
              </div>

              {erroCep && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 p-3 text-sm text-foreground"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-warning" />
                  <span>{erroCep}</span>
                </div>
              )}

              <div>
                <label htmlFor="cliente-logradouro" className={classesLabel}>
                  Rua
                </label>
                <input
                  id="cliente-logradouro"
                  type="text"
                  readOnly={buscandoCep}
                  {...register("endereco.logradouro", {
                    required: "A rua é obrigatória!",
                  })}
                  className={classesInput}
                />
                <MensagemErro erro={errors.endereco?.logradouro} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor="cliente-numero" className={classesLabel}>
                    Número
                  </label>
                  <input
                    id="cliente-numero"
                    type="text"
                    {...register("endereco.numero", {
                      required: "O número é obrigatório!",
                    })}
                    className={classesInput}
                  />
                  <MensagemErro erro={errors.endereco?.numero} />
                </div>
                <div className="col-span-2">
                  <label htmlFor="cliente-complemento" className={classesLabel}>
                    Complemento <span className="font-normal text-muted-foreground">(opcional)</span>
                  </label>
                  <input
                    id="cliente-complemento"
                    type="text"
                    placeholder="Apto, bloco, referência..."
                    {...register("endereco.complemento")}
                    className={classesInput}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cliente-bairro" className={classesLabel}>
                  Bairro
                </label>
                <input
                  id="cliente-bairro"
                  type="text"
                  readOnly={buscandoCep}
                  {...register("endereco.bairro", {
                    required: "O bairro é obrigatório!",
                  })}
                  className={classesInput}
                />
                <MensagemErro erro={errors.endereco?.bairro} />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="col-span-2">
                  <label htmlFor="cliente-cidade" className={classesLabel}>
                    Cidade
                  </label>
                  <input
                    id="cliente-cidade"
                    type="text"
                    readOnly={buscandoCep}
                    {...register("endereco.cidade", {
                      required: "A cidade é obrigatória!",
                    })}
                    className={classesInput}
                  />
                  <MensagemErro erro={errors.endereco?.cidade} />
                </div>
                <div>
                  <label htmlFor="cliente-uf" className={classesLabel}>
                    Estado
                  </label>
                  <input
                    id="cliente-uf"
                    type="text"
                    maxLength={2}
                    placeholder="UF"
                    readOnly={buscandoCep}
                    {...register("endereco.uf", {
                      required: "A UF é obrigatória!",
                      pattern: {
                        value: /^[A-Za-z]{2}$/,
                        message: "Use a sigla (ex: SP)",
                      },
                      setValueAs: (v) => (v ?? "").toUpperCase(),
                    })}
                    className={`${classesInput} uppercase`}
                  />
                  <MensagemErro erro={errors.endereco?.uf} />
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex justify-end gap-3 border-t border-border/60 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-md border border-input bg-surface px-4 py-2 text-sm font-semibold text-foreground/80 hover:bg-accent focus:outline-none focus:ring-2 focus:ring-input cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!isValid || isSubmitting || buscandoCep}
              className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold text-white focus:outline-none focus:ring-2 transition-colors ${
                isValid && !isSubmitting && !buscandoCep
                  ? isEdicao
                    ? "bg-primary hover:bg-primary/90 focus:ring-primary cursor-pointer"
                    : "bg-success hover:bg-success/90 focus:ring-success cursor-pointer"
                  : "bg-muted-foreground/50 cursor-not-allowed"
              }`}
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {isSubmitting ? "Salvando..." : isEdicao ? "Salvar Alterações" : "Confirmar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
