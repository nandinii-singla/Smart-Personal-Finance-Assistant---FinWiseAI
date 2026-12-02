import { lazy, Suspense, useState } from "react";
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate } from "react-router-dom";
import { Activity, ArrowUpRight, BarChart3, Bot, ChevronRight, CircleDollarSign, LayoutDashboard, LogOut, Menu, Settings, Sparkles, Target, Wallet, X } from "lucide-react";
import api from "./services/api";
const Landing = lazy(() => import("./pages/Landing"));
const Auth = lazy(() => import("./pages/Auth"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Expenses = lazy(() => import("./pages/Expenses"));
const Budgets = lazy(() => import("./pages/Budgets"));
const Savings = lazy(() => import("./pages/Savings"));
const Advisor = lazy(() => import("./pages/Advisor"));
const History = lazy(() => import("./pages/History"));
const SettingsPage = lazy(() => import("./pages/Settings"));

function PageFallback() {
  return <div className="grid min-h-[50vh] place-items-center text-sm text-slate-400">Loading FinWise...</div>;
}

const links = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/expenses", label: "Expenses", icon: Wallet },
  { to: "/budgets", label: "Budget planner", icon: BarChart3 },
  { to: "/savings", label: "Savings goals", icon: Target },
  { to: "/advisor", label: "AI advisor", icon: Bot },
  { to: "/history", label: "Analysis history", icon: Activity },
];

function Protected({ children }) {
  return localStorage.getItem("finwise-token") ? children : <Navigate to="/login" replace />;
}

function AppLayout() {
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("finwise-user") || "null"); } catch { return null; }
  });

  const logout = async () => {
    localStorage.removeItem("finwise-token");
    localStorage.removeItem("finwise-user");
    navigate("/");
  };
  const Sidebar = () => (
    <div className="flex h-full flex-col">
      <NavLink to="/dashboard" className="mb-9 flex items-center gap-3 px-2">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><CircleDollarSign size={23} /></span>
        <span><span className="block text-lg font-bold tracking-tight text-ink">FinWise <span className="text-mint">AI</span></span><span className="text-[10px] font-semibold uppercase tracking-[0.15em] text-slate-400">Financial clarity</span></span>
      </NavLink>
      <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Workspace</p>
      <nav className="space-y-1">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={() => setMobileOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? "bg-[#edf7f3] text-[#16835f]" : "text-slate-500 hover:bg-slate-50 hover:text-ink"}`}>
            <Icon size={18} strokeWidth={1.9} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto">
        <NavLink to="/settings" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500 hover:bg-slate-50"><Settings size={18} />Settings</NavLink>
        <div className="mt-4 flex items-center gap-3 border-t border-slate-100 px-2 pt-5">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-[#e8eef8] text-xs font-bold text-navy">{user?.name?.slice(0, 1)?.toUpperCase() || "F"}</div>
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-ink">{user?.name || "Your account"}</p><p className="truncate text-xs text-slate-400">{user?.email || "FinWise member"}</p></div>
          <button onClick={logout} title="Log out" className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-rose-600"><LogOut size={17} /></button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[250px] border-r border-slate-100 bg-white px-5 py-7 lg:block"><Sidebar /></aside>
      {mobileOpen && <div className="fixed inset-0 z-40 bg-navy/30 lg:hidden" onClick={() => setMobileOpen(false)}><div className="h-full w-[290px] bg-white px-5 py-6 shadow-xl" onClick={(event) => event.stopPropagation()}><div className="mb-4 flex justify-end"><button onClick={() => setMobileOpen(false)} className="rounded-lg p-2 text-slate-500"><X size={20} /></button></div><Sidebar /></div></div>}
      <main className="min-h-screen lg:ml-[250px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-100 bg-white/90 px-4 backdrop-blur sm:px-8">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-ink lg:hidden"><Menu size={21} /></button>
          <div className="hidden text-sm text-slate-500 sm:block">Smart Decisions. Better Savings. Financial Freedom.</div>
          <div className="ml-auto flex items-center gap-3"><span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700"><Sparkles size={14} /> Fuzzy-powered insights</span><NavLink to="/settings" className="grid h-9 w-9 place-items-center rounded-full bg-[#e8eef8] text-sm font-bold text-navy">{user?.name?.slice(0, 1)?.toUpperCase() || "F"}</NavLink></div>
        </header>
        <div className="mx-auto max-w-[1440px] px-4 py-7 sm:px-8 sm:py-9"><Outlet context={{ user, setUser }} /></div>
      </main>
    </div>
  );
}

function NotFound() {
  return <div className="mx-auto max-w-lg py-24 text-center"><p className="text-6xl font-bold text-navy">404</p><p className="mt-3 text-slate-500">This page is not part of your financial plan.</p><NavLink className="mt-6 inline-flex items-center gap-2 font-semibold text-mint" to="/dashboard">Back to overview <ChevronRight size={17} /></NavLink><ArrowUpRight className="hidden" /></div>;
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}><Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Auth mode="login" />} />
      <Route path="/register" element={<Auth mode="register" />} />
      <Route element={<Protected><AppLayout /></Protected>}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/expenses" element={<Expenses />} />
        <Route path="/budgets" element={<Budgets />} />
        <Route path="/savings" element={<Savings />} />
        <Route path="/advisor" element={<Advisor />} />
        <Route path="/history" element={<History />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes></Suspense>
  );
}
