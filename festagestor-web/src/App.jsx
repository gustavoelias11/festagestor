import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { PrivateRoute } from "./components/auth/PrivateRoute";
import LoginPage from "./pages/LoginPage/LoginPage";
import DashboardPage from "./pages/DashboardPage/DashboardPage";
import ItensPage from "./pages/ItensPage/ItensPage";
import ClientesPage from "./pages/ClientesPage/ClientesPage";
import AlugueisPage from "./pages/AlugueisPage/AlugueisPage";
import NovoAluguelPage from "./pages/AlugueisPage/NovoAluguelPage";
import DetalheAluguelPage from "./pages/AlugueisPage/DetalheAluguelPage";

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota pública: Login */}
        <Route path="/" element={<LoginPage />} />

        {/* Rotas privadas protegidas por JWT */}
        <Route element={<PrivateRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/itens" element={<ItensPage />} />
          <Route path="/clientes" element={<ClientesPage />} />
          <Route path="/alugueis" element={<AlugueisPage />} />
          <Route path="/alugueis/novo" element={<NovoAluguelPage />} />
          <Route path="/alugueis/:id" element={<DetalheAluguelPage />} />
        </Route>

        {/* Qualquer outra URL redireciona para a raiz */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
