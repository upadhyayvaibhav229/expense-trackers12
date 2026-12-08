import { useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const NAV = [
  { to: "/", label: "Dashboard", icon: "◧", end: true },
  { to: "/transactions", label: "Transactions", icon: "⇅" },
  { to: "/analytics", label: "Analytics", icon: "◔" },
  { to: "/accounts", label: "Accounts", icon: "▤" },
  { to: "/budgets", label: "Budgets", icon: "◎" },
  { to: "/goals", label: "Goals", icon: "⚑" },
  { to: "/settings", label: "Settings", icon: "⚙" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef(null);
  const closeButton = useRef(null);

  // Close the slide-out menu after moving to another page
  useEffect(() => setMenuOpen(false), [pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const opener = menuButton.current;
    closeButton.current?.focus();
    const onKey = (e) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus();
    };
  }, [menuOpen]);

  return (
    <div className="shell">
      {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} />}
      <aside id="sidebar" className={menuOpen ? "side open" : "side"}>
        <div className="side-head">
          <div className="brand">Ledgerly</div>
          <button ref={closeButton} className="icon-btn side-close" onClick={() => setMenuOpen(false)} aria-label="Close menu">✕</button>
        </div>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} onClick={() => setMenuOpen(false)} className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
              <span className="nav-icon" aria-hidden="true">{n.icon}</span>
              <span>{n.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <span className="muted">{user?.name}</span>
          <button className="btn btn-ghost" onClick={logout}>Log out</button>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button
            ref={menuButton}
            className="icon-btn menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="sidebar"
          >
            ☰
          </button>
          <div className="brand">Ledgerly</div>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
