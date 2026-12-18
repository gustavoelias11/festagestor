import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  CalendarDays,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Users,
  X,
} from "lucide-react";
import { TOKEN_STORAGE_KEY } from "../../services/api";

const ITENS_MENU = [
  { to: "/dashboard", label: "Dashboard", Icone: LayoutDashboard },
  { to: "/alugueis", label: "Aluguéis", Icone: CalendarDays },
  { to: "/itens", label: "Itens", Icone: Package },
  { to: "/clientes", label: "Clientes", Icone: Users },
];

export function Sidebar() {
  const navigate = useNavigate();
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setMenuMobileAberto(false);
    navigate("/");
  };

  useEffect(() => {
    if (!menuMobileAberto) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setMenuMobileAberto(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuMobileAberto]);

  const renderizarLinks = (aoClicar) => (
    <nav className="px-3 space-y-1 flex-1">
      {ITENS_MENU.map(({ to, label, Icone }) => (
        <NavLink
          key={to}
          to={to}
          onClick={aoClicar}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
              isActive
                ? "bg-primary text-primary-foreground shadow-md shadow-primary/20"
                : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`
          }
        >
          <Icone className="w-5 h-5 shrink-0" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );

  const renderizarRodapeUsuario = () => (
    <div className="p-4 border-t border-border/60 mt-auto">
      <div className="flex items-center gap-3 px-3 py-2 bg-surface-muted/60 rounded-lg border border-border/60">
        <div className="w-8 h-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs uppercase shrink-0">
          A
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold truncate text-foreground">
            Administrador
          </p>
          <p className="text-xs text-muted-foreground truncate">admin</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="text-muted-foreground hover:text-danger transition-colors shrink-0 cursor-pointer p-1 rounded-md hover:bg-danger/10"
          title="Sair"
          aria-label="Sair da conta"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Barra superior exclusiva para Mobile (< md) */}
      <header className="md:hidden sticky top-0 z-30 flex items-center justify-between border-b border-border bg-surface px-4 h-16 shadow-xs shrink-0">
        <Link to="/dashboard" className="flex items-center">
          <img
            src="/festagestor-logo-transparent.png"
            alt="FestaGestor"
            className="h-10 w-auto object-contain"
          />
        </Link>
        <button
          type="button"
          aria-label="Abrir menu de navegação"
          aria-expanded={menuMobileAberto}
          onClick={() => setMenuMobileAberto(true)}
          className="inline-flex items-center justify-center rounded-lg border border-border bg-surface p-2 text-foreground hover:bg-accent transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>
      </header>

      {/* Drawer deslizante no Mobile */}
      {menuMobileAberto && (
        <div
          className="fixed inset-0 z-50 flex md:hidden bg-black/50 backdrop-blur-xs"
          onClick={() => setMenuMobileAberto(false)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
            className="w-72 max-w-[85vw] bg-surface h-full flex flex-col shadow-2xl border-r border-border"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-4 flex items-center justify-between border-b border-border/60 mb-2">
              <Link
                to="/dashboard"
                onClick={() => setMenuMobileAberto(false)}
                className="block"
              >
                <img
                  src="/festagestor-logo-transparent.png"
                  alt="FestaGestor"
                  className="h-11 w-auto object-contain"
                />
              </Link>
              <button
                type="button"
                aria-label="Fechar menu"
                onClick={() => setMenuMobileAberto(false)}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {renderizarLinks(() => setMenuMobileAberto(false))}
            {renderizarRodapeUsuario()}
          </aside>
        </div>
      )}

      {/* Sidebar fixa no Desktop (>= md) */}
      <aside className="hidden md:flex w-64 border-r border-border bg-surface h-screen flex-col shrink-0 sticky top-0 overflow-y-auto shadow-xs">
        <div className="p-6">
          <Link to="/dashboard" className="block">
            <img
              src="/festagestor-logo-transparent.png"
              alt="FestaGestor"
              className="h-14 w-full object-contain object-left"
            />
          </Link>
        </div>

        {renderizarLinks(undefined)}
        {renderizarRodapeUsuario()}
      </aside>
    </>
  );
}
