import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { favoriteService } from "../services/favoriteService";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";

export default function DashboardLayout({
  title,
  subtitle,
  favoritesCount,
  children,
}) {
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [resolvedFavCount, setResolvedFavCount] = useState(favoritesCount ?? 0);
  const navigate = useNavigate();

  useEffect(() => {
    if (typeof favoritesCount === "number") {
      setResolvedFavCount(favoritesCount);
      return;
    }

    let cancelled = false;
    favoriteService
      .getFavorites()
      .then((data) => {
        if (!cancelled) {
          setResolvedFavCount(data.total ?? (data.favorites || []).length);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [favoritesCount]);

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <Sidebar
        user={user}
        favoritesCount={resolvedFavCount}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onLogout={handleLogout}
      />

      <div className="main-area">
        <Navbar
          title={title}
          subtitle={subtitle}
          user={user}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={handleLogout}
        />
        <main className="content-container">{children}</main>
      </div>
    </div>
  );
}
