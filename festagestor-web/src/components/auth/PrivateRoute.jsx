import { Navigate, Outlet } from "react-router-dom";
import { TOKEN_STORAGE_KEY, verificarTokenValido } from "../../services/api";

export function PrivateRoute() {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (!verificarTokenValido(token)) {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
