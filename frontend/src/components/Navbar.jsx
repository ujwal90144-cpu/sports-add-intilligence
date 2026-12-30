import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFilters } from "../context/FilterContext";
import {
  IconBell,
  IconChevronDown,
  IconLogout,
  IconMenu,
  IconSearch,
  IconSparkles,
  IconStar,
  IconUser,
} from "./Icons";

const SPORT_OPTIONS = ["All", "Football", "Basketball", "Cricket", "Ice Hockey"];

export default function Navbar({
  title,
  subtitle,
  user,
  onOpenSidebar,
  onLogout,
}) {
  const { search, setSearch, sport, setSport } = useFilters();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  function handleSearchChange(value) {
    setSearch(value);
  }

  function handleSearchKeyDown(e) {
    if (e.key === "Enter" && !["/matches", "/predictions", "/dashboard", "/analytics"].includes(location.pathname)) {
      navigate("/matches");
    }
  }

  function handleSportChange(value) {
    setSport(value);
    if (!["/matches", "/predictions", "/dashboard", "/analytics"].includes(location.pathname)) {
      navigate("/matches");
    }
  }

  const initials = (user?.username || "A").slice(0, 2).toUpperCase();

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
        <div className="navbar-title-block">
          <h1 className="page-heading">{title}</h1>
          {subtitle && <p className="page-subheading">{subtitle}</p>}
        </div>
      </div>

      <div className="navbar-controls">
        <div className="navbar-search-wrap">
          <span className="navbar-search-icon">
            <IconSearch />
          </span>
          <input
            type="search"
            className="navbar-search-input"
            placeholder="Search matches, teams, leagues..."
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            aria-label="Search matches"
          />
        </div>

        <select
          className="navbar-sport-select"
          value={sport}
          onChange={(e) => handleSportChange(e.target.value)}
          aria-label="Filter by sport"
        >
          {SPORT_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {option === "All" ? "All Sports" : option}
            </option>
          ))}
        </select>

        <div className="navbar-dropdown-anchor" ref={notifRef}>
          <button
            type="button"
            className="icon-btn"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="View model notifications"
          >
            <IconBell />
            <span className="notif-badge-dot" />
          </button>

          {notifOpen && (
            <div className="dropdown-panel" role="menu">
              <div className="dropdown-header">Live Model Feed</div>
              <div className="notif-item">
                <span className="live-dot" style={{ marginTop: 5, flexShrink: 0 }} />
                <div>
                  <strong>Python AI Service Active</strong>
                  <p>Davidson-Logistic model computing live 3-way odds.</p>
                </div>
              </div>
              <div className="notif-item">
                <span className="notif-dot-blue" />
                <div>
                  <strong>PostgreSQL Cache Synced</strong>
                  <p>Ratings & historical win diffs hashed per match.</p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="navbar-dropdown-anchor" ref={profileRef}>
          <button
            type="button"
            className="profile-trigger"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-expanded={profileOpen}
            aria-label="User profile menu"
          >
            <span className="user-avatar" style={{ width: 30, height: 30, fontSize: "0.75rem" }}>
              {initials}
            </span>
            <span className="profile-trigger-name hide-mobile">
              {user?.username || "Analyst"}
            </span>
            <IconChevronDown />
          </button>

          {profileOpen && (
            <div className="dropdown-panel" role="menu">
              <div className="dropdown-user-header">
                <strong>{user?.username || "Analyst"}</strong>
                <span>{user?.email}</span>
              </div>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/profile");
                }}
              >
                <IconUser />
                <span>Profile Settings</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/favorites");
                }}
              >
                <IconStar />
                <span>Saved Favorites</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                onClick={() => {
                  setProfileOpen(false);
                  navigate("/assistant");
                }}
              >
                <IconSparkles />
                <span>AI Assistant</span>
              </button>
              <div className="dropdown-divider" />
              <button
                type="button"
                className="dropdown-item danger"
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
              >
                <IconLogout />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
