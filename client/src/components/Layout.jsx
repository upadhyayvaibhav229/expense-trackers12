import { NavLink, Outlet } from "react-router-dom";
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
  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">Ledgerly</div>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}>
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
          <div className="brand">Ledgerly</div>
          <button className="btn btn-ghost" onClick={logout}>Log out</button>
        </header>
        <Outlet />
      </main>
    </div>
  );
}
