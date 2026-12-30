import { NavLink } from "react-router-dom";
import brandLogo from "../assets/brandLogo.svg";
import {
  IconAnalytics,
  IconDashboard,
  IconLogout,
  IconMatches,
  IconPredictions,
  IconSparkles,
  IconStar,
  IconUser,
} from "./Icons";

export default function Sidebar({
  user,
  favoritesCount = 0,
  isOpen = false,
  onClose,
  onLogout,
}) {
  const mainNavItems = [
    { to: "/dashboard", label: "Dashboard", icon: <IconDashboard /> },
    { to: "/matches", label: "Matches", icon: <IconMatches /> },
    { to: "/predictions", label: "AI Predictions", icon: <IconPredictions /> },
    {
      to: "/favorites",
      label: "Favorites",
      icon: <IconStar />,
      badge: favoritesCount > 0 ? favoritesCount : null,
    },
    { to: "/assistant", label: "AI Assistant", icon: <IconSparkles /> },
    { to: "/analytics", label: "Analytics", icon: <IconAnalytics /> },
  ];

  const accountNavItems = [
    { to: "/profile", label: "Profile", icon: <IconUser /> },
  ];

  const initials = (user?.username || "U").slice(0, 2).toUpperCase();

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? "open" : ""}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <img src={brandLogo} alt="Oddspulse AI" className="brand-mark" />
          <div>
            <div className="brand-title">Oddspulse AI</div>
            <div className="brand-subtitle">Odds Intelligence</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary navigation">
          <div className="nav-section-label">Intelligence</div>
          {mainNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-link-inner">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge !== undefined && item.badge !== null && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </NavLink>
          ))}

          <div className="nav-section-label" style={{ marginTop: 10 }}>
            Account
          </div>
          {accountNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) =>
                `nav-link ${isActive ? "active" : ""}`
              }
            >
              <span className="nav-link-inner">
                {item.icon}
                <span>{item.label}</span>
              </span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{initials}</div>
            <div className="user-meta">
              <div className="user-name">{user?.username || "Analyst"}</div>
              <div className="user-role">{user?.email || "Authenticated"}</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            onClick={onLogout}
            style={{ width: "100%" }}
          >
            <IconLogout />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
