import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, Package, TrendingUp, Users } from "lucide-react";
import { Sidebar } from "../../components/layout/Sidebar";
import { ConfirmModal } from "../../components/ui/ConfirmModal";
import { StatCard } from "./components/StatCard";
import { ModalEdicaoAluguel } from "./components/ModalEdicaoAluguel";
import { ListaAlugueisRecentes } from "./components/ListaAlugueisRecentes";
import { RoteiroOperacionalDia } from "./components/RoteiroOperacionalDia";
import { formatarMoeda } from "../../utils/formatters";
import {
  aluguelService,
  atualizarStatusAluguel,
} from "../../services/aluguelService";
import { obterResumoDashboard } from "../../services/dashboardService";

export default function DashboardPage() {
  const navigate = useNavigate();
  const [alugueis, setAlugueis] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [aluguelSelecionado, setAluguelSelecionado] = useState(null);
  const [erroModal, setErroModal] = useState("");

  // Confirmação rápida vinda do Roteiro Operacional do Dia
  const [acaoRoteiroPendente, setAcaoRoteiroPendente] = useState(null);
  const [salvandoAcaoRoteiro, setSalvandoAcaoRoteiro] = useState(false);

  const [resumo, setResumo] = useState({
    itensCadastrados: 0,
    alugueisMes: 0,
    clientesAtivos: 0,
    faturamento: 0,
  });
  const [loading, setLoading] = useState(true);

  const sincronizarAluguelEstatisticas = async (idAluguel, statusEscolhido) => {
    await atualizarStatusAluguel(idAluguel, statusEscolhido);

    setAlugueis((alugueisAtuais) =>
      alugueisAtuais.map((aluguel) =>
        aluguel.id === idAluguel
          ? { ...aluguel, status: statusEscolhido }
          : aluguel,
      ),
    );

    const resumoAtualizado = await obterResumoDashboard();
    setResumo(resumoAtualizado);
  };

  const handleSalvarStatus = async (idAluguel, statusEscolhido) => {
    try {
      setErroModal("");
      await sincronizarAluguelEstatisticas(idAluguel, statusEscolhido);
      setIsModalOpen(false);
    } catch (error) {
      console.error("Erro ao atualizar status do aluguel:", error);
      if (error.response?.data?.mensagem) {
        setErroModal(error.response.data.mensagem);
      } else {
        setErroModal("Erro inesperado ao conectar com o servidor.");
      }
    }
  };

  const handleConfirmarAcaoRoteiro = async () => {
    if (!acaoRoteiroPendente) return;
    const { aluguel, acao } = acaoRoteiroPendente;

    setSalvandoAcaoRoteiro(true);
    try {
      await sincronizarAluguelEstatisticas(aluguel.id, acao.novoStatus);
      setAcaoRoteiroPendente(null);
    } catch (error) {
      console.error("Erro ao avançar etapa pelo roteiro:", error);
      setAcaoRoteiroPendente(null);
    } finally {
      setSalvandoAcaoRoteiro(false);
    }
  };

  const handleAbrirModal = (aluguel) => {
    setAluguelSelecionado(aluguel);
    setIsModalOpen(true);
    setErroModal("");
  };

  useEffect(() => {
    async function carregarDados() {
      try {
        const [todosAlugueis, respostaResumo] = await Promise.all([
          aluguelService.listarTodos(),
          obterResumoDashboard(),
        ]);

        setAlugueis(todosAlugueis);
        setResumo(respostaResumo);
      } catch (error) {
        console.error("Erro ao carregar dashboard:", error);
        if (
          error.response &&
          (error.response.status === 401 || error.response.status === 403)
        ) {
          navigate("/");
        }
      } finally {
        setLoading(false);
      }
    }
    carregarDados();
  }, [navigate]);

  const alugueisRecentes = alugueis.slice(0, 8);

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground">
      <Sidebar />

      <main className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        <div className="p-4 sm:p-6 lg:p-8 flex-1 max-w-7xl mx-auto w-full">
          <div className="mb-8">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">
              Dashboard
            </h1>
            <p className="text-muted-foreground mt-1">
              Bem-vindo de volta! Aqui está o resumo e a operação do seu negócio.
            </p>
          </div>

          {/* Cards Dinâmicos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              titulo="Itens Cadastrados"
              valor={resumo.itensCadastrados}
              corFundoIcone="bg-primary/10"
            >
              <Package className="w-6 h-6 text-primary" />
            </StatCard>

            <StatCard
              titulo="Aluguéis este Mês"
              valor={resumo.alugueisMes}
              corFundoIcone="bg-success/10"
            >
              <CalendarDays className="w-6 h-6 text-success" />
            </StatCard>

            <StatCard
              titulo="Clientes Ativos"
              valor={resumo.clientesAtivos}
              corFundoIcone="bg-primary-dark/10"
            >
              <Users className="w-6 h-6 text-primary-dark" />
            </StatCard>

            <StatCard
              titulo="Faturamento"
              valor={formatarMoeda(resumo.faturamento)}
              corFundoIcone="bg-success/10"
            >
              <TrendingUp className="w-6 h-6 text-success" />
            </StatCard>
          </div>

          {/* Roteiro Operacional Cronológico do Dia */}
          <RoteiroOperacionalDia
            alugueis={alugueis}
            loading={loading}
            onSolicitarAcaoStatus={(aluguel, acao) =>
              setAcaoRoteiroPendente({ aluguel, acao })
            }
          />

          {/* Últimos Aluguéis */}
          <ListaAlugueisRecentes
            alugueis={alugueisRecentes}
            loading={loading}
            onAluguelClick={handleAbrirModal}
          />
        </div>
      </main>

      <ModalEdicaoAluguel
        key={aluguelSelecionado ? aluguelSelecionado.id : "modal-vazio"}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        aluguel={aluguelSelecionado}
        onSalvar={handleSalvarStatus}
        erro={erroModal}
      />

      <ConfirmModal
        isOpen={!!acaoRoteiroPendente}
        onClose={() => {
          if (salvandoAcaoRoteiro) return;
          setAcaoRoteiroPendente(null);
        }}
        onConfirm={handleConfirmarAcaoRoteiro}
        title={acaoRoteiroPendente?.acao.label ?? "Confirmar etapa"}
        message={
          acaoRoteiroPendente
            ? `Contrato #${acaoRoteiroPendente.aluguel.id} (${acaoRoteiroPendente.aluguel.nomeCliente}): ${acaoRoteiroPendente.acao.descricao}`
            : ""
        }
        confirmText={acaoRoteiroPendente?.acao.label ?? "Confirmar"}
        cancelText="Voltar"
        isDestructive={false}
        isLoading={salvandoAcaoRoteiro}
      />
    </div>
  );
}
