import { IconLogout, IconMenu } from "./Icons";

export default function Navbar({
  title,
  subtitle,
  user,
  onOpenSidebar,
  onLogout,
}) {
  return (
    <header className="top-navbar">
      <div className="navbar-left">
        <button
          type="button"
          className="menu-toggle-btn"
          onClick={onOpenSidebar}
          aria-label="Open navigation menu"
        >
          <IconMenu />
        </button>
        <div>
          <h1 className="page-heading">{title}</h1>
          {subtitle && <p className="page-subheading">{subtitle}</p>}
        </div>
      </div>

      <div className="navbar-right">
        <div className="live-indicator" title="Python Davidson-Logistic Model Active">
          <span className="live-dot" />
          <span className="hide-mobile">Python AI Engine Live</span>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={onLogout}
          title={`Logged in as ${user?.username || "Analyst"}`}
        >
          <IconLogout />
          <span className="hide-mobile">Logout</span>
        </button>
      </div>
    </header>
  );
}
