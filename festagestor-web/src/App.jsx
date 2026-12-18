import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage/LoginPage';
import DashboardPage from './pages/DashboardPage/DashboardPage';
import ItensPage from './pages/ItensPage/ItensPage';
import ClientesPage from './pages/ClientesPage/ClientesPage';
import AlugueisPage from './pages/AlugueisPage/AlugueisPage';
import NovoAluguelPage from './pages/AlugueisPage/NovoAluguelPage';
import DetalheAluguelPage from './pages/AlugueisPage/DetalheAluguelPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Rota inicial carrega o Login */}
        <Route path="/" element={<LoginPage />} />
        
        {/* Rota privada do sistema */}
        <Route path="/dashboard" element={<DashboardPage />} />

        <Route path='/itens' element={<ItensPage />} />

        <Route path='/clientes' element={<ClientesPage />} />

        <Route path='/alugueis' element={<AlugueisPage />} />
        <Route path='/alugueis/novo' element={<NovoAluguelPage />} />
        <Route path='/alugueis/:id' element={<DetalheAluguelPage />} />
        
        {/* Qualquer outra URL digitada redireciona para a raiz */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </BrowserRouter>
  );
}