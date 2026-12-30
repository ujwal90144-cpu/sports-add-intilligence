import { useCallback, useEffect, useState } from "react";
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

  const refreshFavCount = useCallback(async () => {
    try {
      const data = await favoriteService.getFavorites();
      setResolvedFavCount(data.total ?? (data.favorites || []).length);
    } catch {
      // Ignore transient sidebar count fetch failures
    }
  }, []);

  useEffect(() => {
    if (typeof favoritesCount === "number") {
      setResolvedFavCount(favoritesCount);
      return undefined;
    }

    refreshFavCount();
    window.addEventListener("favorites:updated", refreshFavCount);
    return () => {
      window.removeEventListener("favorites:updated", refreshFavCount);
    };
  }, [favoritesCount, refreshFavCount]);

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
