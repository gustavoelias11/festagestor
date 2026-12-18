import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Loader2,
  MapPin,
  Phone,
  Truck,
} from "lucide-react";
import { Sidebar } from "../../components/layout/Sidebar";
import { ComboboxSelect } from "../../components/ui/ComboboxSelect";
import { MaskedInput } from "../../components/ui/MaskedInput";
import { useCep } from "../../hooks/useCep";
import { aluguelService } from "../../services/aluguelService";
import { clienteService } from "../../services/clienteService";
import { itemService } from "../../services/itemService";
import {
  apenasDigitos,
  mascararMoeda,
  normalizarErrosBackend,
  obterIniciais,
} from "../../utils/formatters";
import { MASCARAS } from "../../utils/mascaras";
import {
  calcularDuracaoEvento,
  calcularTotaisAluguel,
  mapearOcupacaoItensNoPeriodo,
} from "../../utils/aluguelUtils";
import { CestaItensAluguel } from "./components/CestaItensAluguel";
import { ResumoFinanceiroAluguel } from "./components/ResumoFinanceiroAluguel";

const classesInput =
  "h-10 w-full rounded-md border border-input bg-surface px-3 text-sm text-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary read-only:bg-surface-muted";
const classesLabel = "mb-1 block text-sm font-semibold text-foreground/80";

function normalizarDataHoraLocal(valor) {
  if (!valor) return null;
  return valor.length === 16 ? `${valor}:00` : valor;
}

export default function NovoAluguelPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const dataPreSelecionada = searchParams.get("data");
  const dataValidaNaUrl =
    dataPreSelecionada && /^\d{4}-\d{2}-\d{2}$/.test(dataPreSelecionada)
      ? dataPreSelecionada
      : null;

  const { buscarCep, buscandoCep, erroCep, resetarCep } = useCep();

  // Catálogos carregados sob demanda (Async Select)
  const [clientes, setClientes] = useState([]);
  const [carregandoClientes, setCarregandoClientes] = useState(false);
  const [clientesCarregados, setClientesCarregados] = useState(false);

  const [catalogoItens, setCatalogoItens] = useState([]);
  const [carregandoItens, setCarregandoItens] = useState(false);
  const [itensCarregados, setItensCarregados] = useState(false);

  const [alugueisExistentes, setAlugueisExistentes] = useState([]);

  // Estado complexo do contrato: Cliente + Cesta + Endereço customizado
  const [clienteSelecionado, setClienteSelecionado] = useState(null);
  const [itensCesta, setItensCesta] = useState([]);
  const [usarEnderecoCliente, setUsarEnderecoCliente] = useState(true);

  const [salvando, setSalvando] = useState(false);
  const [errosBackend, setErrosBackend] = useState(null);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm({
    defaultValues: {
      dataEntrega: dataValidaNaUrl ? `${dataValidaNaUrl}T09:00` : "",
      dataRetirada: dataValidaNaUrl ? `${dataValidaNaUrl}T18:00` : "",
      valorFrete: "",
      valorAcrescimo: "",
      valorDesconto: "",
      endereco: {
        cep: "",
        logradouro: "",
        numero: "",
        complemento: "",
        bairro: "",
        cidade: "",
        uf: "",
      },
    },
    mode: "onChange",
  });

  const valoresAssistidos = useWatch({ control });
  const dataEntrega = valoresAssistidos.dataEntrega ?? "";
  const dataRetirada = valoresAssistidos.dataRetirada ?? "";
  const valorFrete = valoresAssistidos.valorFrete ?? "";
  const valorAcrescimo = valoresAssistidos.valorAcrescimo ?? "";
  const valorDesconto = valoresAssistidos.valorDesconto ?? "";
  const enderecoObservado = valoresAssistidos.endereco;

  // Carrega aluguéis existentes em background apenas para sinalizar conflitos de data preventivamente
  useEffect(() => {
    let ativo = true;
    aluguelService
      .listarTodos()
      .then((lista) => {
        if (ativo) setAlugueisExistentes(lista);
      })
      .catch((err) => {
        if (err.response && (err.response.status === 401 || err.response.status === 403)) {
          navigate("/");
        }
      });
    return () => {
      ativo = false;
    };
  }, [navigate]);

  const carregarClientesSobDemanda = useCallback(async () => {
    if (clientesCarregados || carregandoClientes) return;
    setCarregandoClientes(true);
    try {
      const lista = await clienteService.listar();
      setClientes(lista);
      setClientesCarregados(true);
    } catch (err) {
      console.error("Erro ao carregar clientes:", err);
    } finally {
      setCarregandoClientes(false);
    }
  }, [clientesCarregados, carregandoClientes]);

  const carregarItensSobDemanda = useCallback(async () => {
    if (itensCarregados || carregandoItens) return;
    setCarregandoItens(true);
    try {
      const lista = await itemService.listar();
      setCatalogoItens(lista);
      setItensCarregados(true);
    } catch (err) {
      console.error("Erro ao carregar itens:", err);
    } finally {
      setCarregandoItens(false);
    }
  }, [itensCarregados, carregandoItens]);

  // Mapa de ocupação preventiva de itens para o período escolhido (useMemo)
  const mapaOcupacao = useMemo(
    () =>
      mapearOcupacaoItensNoPeriodo(
        catalogoItens,
        alugueisExistentes,
        dataEntrega,
        dataRetirada,
      ),
    [catalogoItens, alugueisExistentes, dataEntrega, dataRetirada],
  );

  // Cálculo financeiro em tempo real usando useMemo + função pura
  const totais = useMemo(
    () =>
      calcularTotaisAluguel({
        itens: itensCesta,
        valorFrete,
        valorAcrescimo,
        valorDesconto,
      }),
    [itensCesta, valorFrete, valorAcrescimo, valorDesconto],
  );

  const duracaoTexto = useMemo(
    () => calcularDuracaoEvento(dataEntrega, dataRetirada),
    [dataEntrega, dataRetirada],
  );

  const datasValidas = useMemo(() => {
    if (!dataEntrega || !dataRetirada) return false;
    const inicio = new Date(dataEntrega);
    const fim = new Date(dataRetirada);
    return (
      !Number.isNaN(inicio.getTime()) &&
      !Number.isNaN(fim.getTime()) &&
      fim > inicio
    );
  }, [dataEntrega, dataRetirada]);

  const erroComparacaoDatas = useMemo(() => {
    if (!dataEntrega || !dataRetirada) return "";
    const inicio = new Date(dataEntrega);
    const fim = new Date(dataRetirada);
    if (fim <= inicio) {
      return "A data/hora de devolução deve ser posterior à data/hora de entrega.";
    }
    return "";
  }, [dataEntrega, dataRetirada]);

  const enderecoCustomizadoValido = useMemo(() => {
    if (usarEnderecoCliente) return true;
    const enderecoForm = enderecoObservado ?? {};
    return (
      apenasDigitos(enderecoForm.cep).length === 8 &&
      (enderecoForm.logradouro ?? "").trim().length > 0 &&
      (enderecoForm.numero ?? "").trim().length > 0 &&
      (enderecoForm.bairro ?? "").trim().length > 0 &&
      (enderecoForm.cidade ?? "").trim().length > 0 &&
      /^[A-Za-z]{2}$/.test((enderecoForm.uf ?? "").trim())
    );
  }, [usarEnderecoCliente, enderecoObservado]);

  const possuiConflitoCertoNaCesta = useMemo(
    () =>
      itensCesta.some((item) => {
        const ocupacao = mapaOcupacao.get(item.idItem);
        return ocupacao && ocupacao.totalUnidades <= 1;
      }),
    [itensCesta, mapaOcupacao],
  );

  // Lista clara de pendências exibida no card lateral
  const pendenciasValidacao = useMemo(() => {
    const lista = [];
    if (!clienteSelecionado) lista.push("Selecione um cliente");
    if (!dataEntrega || !dataRetirada) {
      lista.push("Informe as datas de entrega e devolução");
    } else if (!datasValidas) {
      lista.push("Corrija a data de devolução (deve ser maior que a entrega)");
    }
    if (itensCesta.length === 0) lista.push("Adicione pelo menos 1 item à cesta");
    if (possuiConflitoCertoNaCesta) {
      lista.push("Remova itens ocupados na data escolhida");
    }
    if (!usarEnderecoCliente && !enderecoCustomizadoValido) {
      lista.push("Preencha o endereço completo do evento");
    }
    if (totais.descontoExcedeTotal) {
      lista.push("O desconto não pode superar o valor do aluguel");
    }
    return lista;
  }, [
    clienteSelecionado,
    dataEntrega,
    dataRetirada,
    datasValidas,
    itensCesta.length,
    possuiConflitoCertoNaCesta,
    usarEnderecoCliente,
    enderecoCustomizadoValido,
    totais.descontoExcedeTotal,
  ]);

  const podeConcluir = pendenciasValidacao.length === 0 && !buscandoCep;

  // Manipuladores da Cesta de Itens
  const handleAdicionarItem = useCallback((itemCatalogo) => {
    setItensCesta((cestaAtual) => {
      const existente = cestaAtual.find((i) => i.idItem === itemCatalogo.id);
      if (existente) {
        return cestaAtual.map((i) =>
          i.idItem === itemCatalogo.id
            ? { ...i, quantidade: i.quantidade + 1 }
            : i,
        );
      }
      return [
        ...cestaAtual,
        {
          idItem: itemCatalogo.id,
          nome: itemCatalogo.nome,
          tipo: itemCatalogo.tipo,
          precoUnitario: Number(itemCatalogo.precoAluguel ?? 0),
          quantidade: 1,
        },
      ];
    });
  }, []);

  const handleAlterarQuantidade = useCallback((idItem, novaQuantidade) => {
    if (novaQuantidade < 1) return;
    setItensCesta((cestaAtual) =>
      cestaAtual.map((item) =>
        item.idItem === idItem ? { ...item, quantidade: novaQuantidade } : item,
      ),
    );
  }, []);

  const handleRemoverItem = useCallback((idItem) => {
    setItensCesta((cestaAtual) =>
      cestaAtual.filter((item) => item.idItem !== idItem),
    );
  }, []);

  // Busca automática de CEP para endereço alternativo do evento
  const handleCepBlur = async (cepDigitado) => {
    const endereco = await buscarCep(cepDigitado);
    if (!endereco) return;

    const opcoes = { shouldValidate: true, shouldDirty: true };
    setValue("endereco.logradouro", endereco.logradouro, opcoes);
    setValue("endereco.bairro", endereco.bairro, opcoes);
    setValue("endereco.cidade", endereco.cidade, opcoes);
    setValue("endereco.uf", endereco.uf, opcoes);
    setFocus("endereco.numero");
  };

  const handleSubmeterContrato = async (dadosForm) => {
    if (!podeConcluir || !clienteSelecionado) return;

    const payload = {
      idCliente: clienteSelecionado.id,
      endereco: usarEnderecoCliente
        ? null
        : {
            logradouro: dadosForm.endereco.logradouro.trim(),
            numero: dadosForm.endereco.numero.trim(),
            bairro: dadosForm.endereco.bairro.trim(),
            complemento: dadosForm.endereco.complemento?.trim() || null,
            cidade: dadosForm.endereco.cidade.trim(),
            uf: dadosForm.endereco.uf.trim().toUpperCase(),
            cep: dadosForm.endereco.cep,
          },
      dataEntrega: normalizarDataHoraLocal(dadosForm.dataEntrega),
      dataRetirada: normalizarDataHoraLocal(dadosForm.dataRetirada),
      valorFrete: totais.valorFrete,
      valorAcrescimo: totais.valorAcrescimo,
      valorDesconto: totais.valorDesconto,
      item: itensCesta.map((entrada) => ({
        idItem: entrada.idItem,
        quantidade: entrada.quantidade,
      })),
    };

    setSalvando(true);
    setErrosBackend(null);
    try {
      const aluguelCriado = await aluguelService.cadastrar(payload);
      navigate(`/alugueis/${aluguelCriado.id}?criado=true`);
    } catch (error) {
      console.error("Erro ao registrar aluguel:", error);
      if (error.response && error.response.status >= 400 && error.response.status < 500) {
        setErrosBackend(
          error.response.data || "Verifique os dados informados e tente novamente.",
        );
      } else {
        setErrosBackend("Erro de conexão com o servidor. Tente novamente.");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSalvando(false);
    }
  };

  const listaErrosBackend = normalizarErrosBackend(errosBackend);
  const endCliente = clienteSelecionado?.endereco;

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-7xl mx-auto w-full">
          {/* Topo */}
          <div className="mb-6">
            <button
              type="button"
              onClick={() => navigate("/alugueis")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors mb-3 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar para Aluguéis
            </button>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Novo Contrato de Aluguel
            </h1>
            <p className="text-muted-foreground mt-1">
              Selecione o cliente, defina o período do evento e monte a cesta de itens
            </p>
          </div>

          {listaErrosBackend.length > 0 && (
            <div
              role="alert"
              className="mb-6 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
            >
              <div className="flex items-center gap-2 font-bold">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>Não foi possível concluir o aluguel:</span>
              </div>
              <ul className="mt-2 list-disc list-inside space-y-1 pl-1">
                {listaErrosBackend.map((erro) => (
                  <li key={erro.id}>{erro.texto}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Layout Dividido: Formulário Principal (esquerda) + Resumo Financeiro (direita) */}
          <form
            onSubmit={handleSubmit(handleSubmeterContrato)}
            noValidate
            className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start"
          >
            <div className="space-y-6 min-w-0">
              {/* 1. SELEÇÃO DE CLIENTE */}
              <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-4">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    1. Cliente do Contrato
                  </h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Busque um cliente cadastrado por nome, telefone ou cidade
                  </p>
                </div>

                <ComboboxSelect
                  options={clientes}
                  value={clienteSelecionado?.id ?? null}
                  onOpen={carregarClientesSobDemanda}
                  isLoading={carregandoClientes}
                  placeholder="Selecionar cliente..."
                  searchPlaceholder="Digite o nome, telefone ou cidade do cliente..."
                  emptyMessage="Nenhum cliente encontrado."
                  getOptionKey={(c) => c.id}
                  getOptionLabel={(c) => `${c.nome} — ${c.telefone}`}
                  getOptionSearchText={(c) =>
                    [c.nome, c.telefone, c.endereco?.cidade, c.id]
                      .filter(Boolean)
                      .join(" ")
                  }
                  onChange={(cliente) => setClienteSelecionado(cliente)}
                  renderOption={(cliente) => (
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0">
                        {obterIniciais(cliente.nome)}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {cliente.nome}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {cliente.telefone}
                          {cliente.endereco?.cidade
                            ? ` • ${cliente.endereco.cidade}/${cliente.endereco.uf}`
                            : ""}
                        </p>
                      </div>
                    </div>
                  )}
                />

                {clienteSelecionado && (
                  <div className="rounded-lg border border-border/70 bg-surface-muted/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-full bg-linear-to-br from-primary to-primary-dark text-primary-foreground font-bold text-sm flex items-center justify-center shrink-0">
                        {obterIniciais(clienteSelecionado.nome)}
                      </div>
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-sm text-foreground truncate">
                          {clienteSelecionado.nome}
                        </p>
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                          <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                          {clienteSelecionado.telefone}
                        </p>
                      </div>
                    </div>

                    {endCliente && (
                      <div className="text-xs text-muted-foreground sm:text-right">
                        <span className="font-semibold text-foreground block">
                          Endereço cadastrado:
                        </span>
                        <span>
                          {endCliente.logradouro}, {endCliente.numero} —{" "}
                          {endCliente.cidade}/{endCliente.uf}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* 2. DATAS E LOCAL DO EVENTO */}
              <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      2. Datas e Local do Evento
                    </h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Informe quando os itens serão entregues/montados e retirados
                    </p>
                  </div>
                  {duracaoTexto && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      <CalendarClock className="w-3.5 h-3.5" />
                      Duração: {duracaoTexto}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="aluguel-entrega" className={classesLabel}>
                      Data e Hora de Entrega (Início)
                    </label>
                    <input
                      id="aluguel-entrega"
                      type="datetime-local"
                      {...register("dataEntrega", {
                        required: "Informe a data e hora de entrega.",
                      })}
                      className={classesInput}
                    />
                    {errors.dataEntrega && (
                      <span className="text-xs font-semibold text-danger">
                        {errors.dataEntrega.message}
                      </span>
                    )}
                  </div>

                  <div>
                    <label htmlFor="aluguel-retirada" className={classesLabel}>
                      Data e Hora de Retirada (Devolução)
                    </label>
                    <input
                      id="aluguel-retirada"
                      type="datetime-local"
                      min={dataEntrega || undefined}
                      {...register("dataRetirada", {
                        required: "Informe a data e hora de retirada.",
                      })}
                      className={classesInput}
                    />
                    {(errors.dataRetirada || erroComparacaoDatas) && (
                      <span className="text-xs font-semibold text-danger">
                        {errors.dataRetirada?.message || erroComparacaoDatas}
                      </span>
                    )}
                  </div>
                </div>

                {/* Escolha do endereço do evento */}
                <div className="pt-4 border-t border-border/60 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-primary" />
                      <span className="text-sm font-semibold text-foreground">
                        Local de Entrega / Montagem
                      </span>
                    </div>

                    <div className="inline-flex rounded-lg bg-surface-muted p-1 gap-1 self-start">
                      <button
                        type="button"
                        onClick={() => {
                          setUsarEnderecoCliente(true);
                          resetarCep();
                        }}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          usarEnderecoCliente
                            ? "bg-surface text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Endereço do cliente
                      </button>
                      <button
                        type="button"
                        onClick={() => setUsarEnderecoCliente(false)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                          !usarEnderecoCliente
                            ? "bg-surface text-foreground shadow-sm"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        Outro endereço
                      </button>
                    </div>
                  </div>

                  {usarEnderecoCliente ? (
                    <div className="rounded-lg border border-border/60 bg-surface-muted/40 p-3.5 text-xs text-muted-foreground">
                      {clienteSelecionado && endCliente ? (
                        <p>
                          A entrega será registrada no endereço de{" "}
                          <strong className="text-foreground">
                            {clienteSelecionado.nome}
                          </strong>
                          :{" "}
                          <span className="text-foreground font-medium">
                            {endCliente.logradouro}, {endCliente.numero}
                            {endCliente.complemento
                              ? ` (${endCliente.complemento})`
                              : ""}{" "}
                            — {endCliente.bairro}, {endCliente.cidade}/
                            {endCliente.uf} • CEP {endCliente.cep}
                          </span>
                        </p>
                      ) : (
                        <p>
                          Ao selecionar o cliente acima, o endereço cadastrado dele será utilizado automaticamente no contrato.
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4 rounded-lg border border-border p-4 bg-background/60">
                      <div className="sm:w-1/2">
                        <label htmlFor="evento-cep" className={classesLabel}>
                          CEP do Evento
                        </label>
                        <div className="relative">
                          <Controller
                            name="endereco.cep"
                            control={control}
                            render={({ field }) => (
                              <MaskedInput
                                {...field}
                                id="evento-cep"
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
                            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-primary" />
                          )}
                        </div>
                      </div>

                      {erroCep && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-md border border-warning/30 bg-warning/10 p-3 text-xs text-foreground"
                        >
                          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-warning" />
                          <span>{erroCep}</span>
                        </div>
                      )}

                      <div>
                        <label htmlFor="evento-logradouro" className={classesLabel}>
                          Rua
                        </label>
                        <input
                          id="evento-logradouro"
                          type="text"
                          readOnly={buscandoCep}
                          {...register("endereco.logradouro")}
                          className={classesInput}
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <label htmlFor="evento-numero" className={classesLabel}>
                            Número
                          </label>
                          <input
                            id="evento-numero"
                            type="text"
                            {...register("endereco.numero")}
                            className={classesInput}
                          />
                        </div>
                        <div className="col-span-2">
                          <label
                            htmlFor="evento-complemento"
                            className={classesLabel}
                          >
                            Complemento{" "}
                            <span className="font-normal text-muted-foreground">
                              (opcional)
                            </span>
                          </label>
                          <input
                            id="evento-complemento"
                            type="text"
                            placeholder="Salão, buffet, referência..."
                            {...register("endereco.complemento")}
                            className={classesInput}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                        <div className="sm:col-span-2">
                          <label htmlFor="evento-bairro" className={classesLabel}>
                            Bairro
                          </label>
                          <input
                            id="evento-bairro"
                            type="text"
                            readOnly={buscandoCep}
                            {...register("endereco.bairro")}
                            className={classesInput}
                          />
                        </div>
                        <div>
                          <label htmlFor="evento-cidade" className={classesLabel}>
                            Cidade
                          </label>
                          <input
                            id="evento-cidade"
                            type="text"
                            readOnly={buscandoCep}
                            {...register("endereco.cidade")}
                            className={classesInput}
                          />
                        </div>
                        <div>
                          <label htmlFor="evento-uf" className={classesLabel}>
                            UF
                          </label>
                          <input
                            id="evento-uf"
                            type="text"
                            maxLength={2}
                            placeholder="SP"
                            readOnly={buscandoCep}
                            {...register("endereco.uf", {
                              setValueAs: (v) => (v ?? "").toUpperCase(),
                            })}
                            className={`${classesInput} uppercase`}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* 3. CESTA DE ITENS */}
              <CestaItensAluguel
                catalogoItens={catalogoItens}
                carregandoItens={carregandoItens}
                onCarregarItens={carregarItensSobDemanda}
                itensCesta={itensCesta}
                onAdicionarItem={handleAdicionarItem}
                onAlterarQuantidade={handleAlterarQuantidade}
                onRemoverItem={handleRemoverItem}
                mapaOcupacao={mapaOcupacao}
              />

              {/* 4. VALORES ADICIONAIS (Frete, Acréscimo, Desconto) */}
              <section className="rounded-xl border border-border bg-surface p-6 shadow-sm space-y-4">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-primary" />
                  <div>
                    <h2 className="text-base font-bold text-foreground">
                      4. Valores Adicionais e Ajustes
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Opcionais — somam ou descontam automaticamente do total
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="aluguel-frete" className={classesLabel}>
                      Frete
                    </label>
                    <Controller
                      name="valorFrete"
                      control={control}
                      render={({ field: { onChange, value } }) => (
                        <input
                          id="aluguel-frete"
                          type="text"
                          inputMode="numeric"
                          placeholder="R$ 0,00"
                          value={value}
                          onChange={(e) => onChange(mascararMoeda(e.target.value))}
                          className={classesInput}
                        />
                      )}
                    />
                  </div>

                  <div>
                    <label htmlFor="aluguel-acrescimo" className={classesLabel}>
                      Acréscimo
                    </label>
                    <Controller
                      name="valorAcrescimo"
                      control={control}
                      render={({ field: { onChange, value } }) => (
                        <input
                          id="aluguel-acrescimo"
                          type="text"
                          inputMode="numeric"
                          placeholder="R$ 0,00"
                          value={value}
                          onChange={(e) => onChange(mascararMoeda(e.target.value))}
                          className={classesInput}
                        />
                      )}
                    />
                  </div>

                  <div>
                    <label htmlFor="aluguel-desconto" className={classesLabel}>
                      Desconto
                    </label>
                    <Controller
                      name="valorDesconto"
                      control={control}
                      render={({ field: { onChange, value } }) => (
                        <input
                          id="aluguel-desconto"
                          type="text"
                          inputMode="numeric"
                          placeholder="R$ 0,00"
                          value={value}
                          onChange={(e) => onChange(mascararMoeda(e.target.value))}
                          className={classesInput}
                        />
                      )}
                    />
                    {totais.descontoExcedeTotal && (
                      <span className="text-xs font-semibold text-danger">
                        O desconto excede o valor total do aluguel.
                      </span>
                    )}
                  </div>
                </div>
              </section>
            </div>

            {/* Coluna Direita: Resumo Financeiro em tempo real */}
            <ResumoFinanceiroAluguel
              clienteSelecionado={clienteSelecionado}
              dataEntrega={dataEntrega}
              dataRetirada={dataRetirada}
              duracaoTexto={duracaoTexto}
              itensCesta={itensCesta}
              totais={totais}
              pendenciasValidacao={pendenciasValidacao}
              podeConcluir={podeConcluir}
              isSubmitting={salvando}
            />
          </form>
        </div>
      </main>
    </div>
  );
}
