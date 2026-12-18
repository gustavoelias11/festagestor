import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Plus, Search, Users, X } from "lucide-react";
import { Sidebar } from "../../components/layout/Sidebar";
import { ConfirmModal } from "../../components/ui/ConfirmModal";
import { clienteService } from "../../services/clienteService";
import { ClienteCard } from "./components/ClienteCard";
import { ModalCliente } from "./components/ModalCliente";
import { ModalDetalhesCliente } from "./components/ModalDetalhesCliente";
import { apenasDigitos } from "../../utils/formatters";

function ClienteCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-surface p-6 shadow-sm animate-pulse">
      <div className="flex justify-between items-start mb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-surface-muted" />
          <div>
            <div className="h-5 w-32 rounded bg-surface-muted mb-2" />
            <div className="h-4 w-24 rounded bg-surface-muted" />
          </div>
        </div>
        <div className="flex gap-1">
          <div className="h-8 w-8 rounded-md bg-surface-muted" />
          <div className="h-8 w-8 rounded-md bg-surface-muted" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/60">
        <div className="h-8 w-24 rounded bg-surface-muted" />
        <div className="h-8 w-12 rounded bg-surface-muted justify-self-end" />
      </div>
    </div>
  );
}

const MENSAGEM_ERRO_LISTAGEM =
  "Não foi possível carregar os clientes. Verifique sua conexão e tente novamente.";

export default function ClientesPage() {
  const navigate = useNavigate();
  const [clientes, setClientes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState("");
  const [erroAcao, setErroAcao] = useState("");
  const [termoBusca, setTermoBusca] = useState("");

  const [isModalNovoOpen, setIsModalNovoOpen] = useState(false);
  const [errosCadastro, setErrosCadastro] = useState(null);
  const [salvandoNovo, setSalvandoNovo] = useState(false);

  const [clienteParaEditar, setClienteParaEditar] = useState(null);
  const [errosEdicao, setErrosEdicao] = useState(null);
  const [salvandoEdicao, setSalvandoEdicao] = useState(false);

  const [clienteParaExcluir, setClienteParaExcluir] = useState(null);
  const [excluindo, setExcluindo] = useState(false);

  const [clienteDetalhe, setClienteDetalhe] = useState(null);

  const tratarErroListagem = useCallback(
    (error) => {
      console.error("Erro ao buscar clientes:", error);
      if (
        error.response &&
        (error.response.status === 401 || error.response.status === 403)
      ) {
        navigate("/");
        return;
      }
      setErroCarregamento(error.response?.data?.mensagem || MENSAGEM_ERRO_LISTAGEM);
    },
    [navigate],
  );

  useEffect(() => {
    let isMounted = true;

    clienteService
      .listar()
      .then((dados) => {
        if (isMounted) setClientes(dados);
      })
      .catch((error) => {
        if (isMounted) tratarErroListagem(error);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [tratarErroListagem]);

  const handleRecarregarClientes = async () => {
    setLoading(true);
    setErroCarregamento("");
    try {
      const dados = await clienteService.listar();
      setClientes(dados);
    } catch (error) {
      tratarErroListagem(error);
    } finally {
      setLoading(false);
    }
  };

  const termo = termoBusca.trim().toLowerCase();
  const termoDigitos = apenasDigitos(termo);

  const clientesFiltrados = clientes.filter((cliente) => {
    if (!termo) return true;
    const nome = (cliente.nome || "").toLowerCase().includes(termo);
    const cidade = (cliente.endereco?.cidade || "").toLowerCase().includes(termo);
    const telefone =
      termoDigitos.length > 0 && apenasDigitos(cliente.telefone).includes(termoDigitos);
    return nome || cidade || telefone;
  });

  const extrairErros = (error, mensagemPadrao) => {
    if (error.response && error.response.status >= 400 && error.response.status < 500) {
      return error.response.data || mensagemPadrao;
    }
    return "Erro de conexão com o servidor. Tente novamente.";
  };

  // Cadastro
  const handleAbrirModalNovo = () => {
    setErrosCadastro(null);
    setIsModalNovoOpen(true);
  };

  const handleFecharModalNovo = () => {
    setErrosCadastro(null);
    setIsModalNovoOpen(false);
  };

  const handleSalvarCliente = async (payload) => {
    setSalvandoNovo(true);
    setErrosCadastro(null);
    try {
      const novoCliente = await clienteService.cadastrar(payload);
      setClientes((listaAnterior) => [...listaAnterior, novoCliente]);
      setIsModalNovoOpen(false);
    } catch (error) {
      console.error("Erro ao cadastrar cliente:", error);
      setErrosCadastro(
        extrairErros(error, "Verifique os dados informados e tente novamente."),
      );
    } finally {
      setSalvandoNovo(false);
    }
  };

  // Edição
  const handleEditar = (id) => {
    setErrosEdicao(null);
    setClienteParaEditar(clientes.find((cliente) => cliente.id === id) ?? null);
  };

  const handleFecharModalEdicao = () => {
    setErrosEdicao(null);
    setClienteParaEditar(null);
  };

  const handleEditarCliente = async ({ id, ...dadosAtualizacao }) => {
    setSalvandoEdicao(true);
    setErrosEdicao(null);
    try {
      const clienteAtualizado = await clienteService.atualizar(id, dadosAtualizacao);
      setClientes((listaAtual) =>
        listaAtual.map((cliente) =>
          cliente.id === clienteAtualizado.id ? clienteAtualizado : cliente,
        ),
      );
      setClienteParaEditar(null);
    } catch (error) {
      console.error("Erro ao atualizar cliente:", error);
      setErrosEdicao(extrairErros(error, "Não foi possível atualizar o cliente."));
    } finally {
      setSalvandoEdicao(false);
    }
  };

  // Exclusão (soft delete no backend)
  const handleExcluirClick = (id) => {
    setErroAcao("");
    setClienteParaExcluir(clientes.find((cliente) => cliente.id === id) ?? null);
  };

  const confirmarExclusao = async () => {
    if (!clienteParaExcluir) return;

    setExcluindo(true);
    setErroAcao("");
    try {
      await clienteService.deletar(clienteParaExcluir.id);
      setClientes((listaAnterior) =>
        listaAnterior.filter((cliente) => cliente.id !== clienteParaExcluir.id),
      );
    } catch (error) {
      console.error("Erro ao excluir cliente:", error);
      setErroAcao(
        error.response?.data?.mensagem ||
          "Não foi possível excluir o cliente. Tente novamente.",
      );
    } finally {
      setExcluindo(false);
      setClienteParaExcluir(null);
    }
  };

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground">
      <Sidebar />
      <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-7xl mx-auto w-full min-w-0">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Clientes
            </h1>
            <p className="text-muted-foreground mt-1">
              Gerencie os clientes cadastrados no sistema
            </p>
          </div>
          <button
            type="button"
            onClick={handleAbrirModalNovo}
            className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2 shrink-0 gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Novo Cliente
          </button>
        </div>

        {(erroCarregamento || erroAcao) && (
          <div
            role="alert"
            className="mb-6 flex items-center justify-between gap-4 rounded-xl border border-danger/20 bg-danger/10 p-4 text-sm text-danger"
          >
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span className="font-medium">{erroCarregamento || erroAcao}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {erroCarregamento && (
                <button
                  type="button"
                  onClick={handleRecarregarClientes}
                  className="rounded-md bg-danger px-3 py-1.5 text-xs font-semibold text-white hover:bg-danger/90 transition-colors cursor-pointer"
                >
                  Tentar novamente
                </button>
              )}
              {erroAcao && (
                <button
                  type="button"
                  aria-label="Fechar alerta"
                  onClick={() => setErroAcao("")}
                  className="rounded-full p-1 hover:bg-danger/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex gap-4 mb-6">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              aria-label="Buscar clientes"
              className="flex h-9 w-full rounded-md border border-input bg-surface px-3 py-1 text-sm shadow-sm transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring pl-9"
              placeholder="Buscar por nome, telefone ou cidade..."
              value={termoBusca}
              onChange={(e) => setTermoBusca(e.target.value)}
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <ClienteCardSkeleton key={index} />
            ))}
          </div>
        ) : !erroCarregamento && clientes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface py-16 px-4 text-center">
            <div className="bg-primary/10 p-3 rounded-full text-primary mb-3">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Nenhum cliente cadastrado
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Comece cadastrando seu primeiro cliente.
            </p>
          </div>
        ) : !erroCarregamento && clientesFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-surface py-14 px-4 text-center">
            <div className="bg-surface-muted p-3 rounded-full text-muted-foreground mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              Nenhum cliente encontrado para &ldquo;{termoBusca}&rdquo;
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              Tente buscar por outro termo ou limpe o filtro.
            </p>
            <button
              type="button"
              onClick={() => setTermoBusca("")}
              className="mt-4 rounded-md border border-input bg-surface px-4 py-1.5 text-sm font-medium text-foreground hover:bg-accent transition-colors cursor-pointer"
            >
              Limpar busca
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {clientesFiltrados.map((cliente) => (
              <ClienteCard
                key={cliente.id}
                cliente={cliente}
                onDetalhe={() => setClienteDetalhe(cliente)}
                onEditar={handleEditar}
                onExcluir={handleExcluirClick}
              />
            ))}
          </div>
        )}
      </div>

      <ModalCliente
        isOpen={isModalNovoOpen}
        onClose={handleFecharModalNovo}
        onSalvar={handleSalvarCliente}
        errosBackend={errosCadastro}
        isSubmitting={salvandoNovo}
      />

      <ModalCliente
        isOpen={!!clienteParaEditar}
        onClose={handleFecharModalEdicao}
        onSalvar={handleEditarCliente}
        clienteSelecionado={clienteParaEditar}
        errosBackend={errosEdicao}
        isSubmitting={salvandoEdicao}
      />

      <ConfirmModal
        isOpen={!!clienteParaExcluir}
        onClose={() => {
          if (excluindo) return;
          setClienteParaExcluir(null);
        }}
        onConfirm={confirmarExclusao}
        title="Excluir Cliente"
        message={`Tem certeza que deseja excluir o cliente ${clienteParaExcluir?.nome ?? ""}? Esta ação removerá o cliente do sistema.`}
        confirmText="Excluir"
        cancelText="Cancelar"
        isDestructive={true}
        isLoading={excluindo}
      />

      <ModalDetalhesCliente
        isOpen={!!clienteDetalhe}
        onClose={() => setClienteDetalhe(null)}
        cliente={clienteDetalhe}
      />
    </div>
  );
}
