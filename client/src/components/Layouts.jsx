import { useState } from "react";
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useSession } from "../Session.jsx";
import { Avatar, Spinner } from "./ui.jsx";

const Toast = () => {
  const { toast } = useSession();
  return (
    toast && (
      <div className={`anim-toast fixed bottom-5 left-1/2 z-[60] rounded-lg px-4 py-2 text-sm font-medium shadow-lg ${toast.type === "err" ? "bg-red-700" : "bg-emerald-700"}`}>
        {toast.msg}
      </div>
    )
  );
};

const Logo = ({ to = "/" }) => (
  <Link to={to} className="logo-shimmer text-xl font-extrabold tracking-tight">STREAMIFY</Link>
);

// Re-mounts on every route change so each page fades in.
const PageTransition = ({ children }) => {
  const { pathname } = useLocation();
  return <div key={pathname} className="page-enter">{children}</div>;
};

function Navbar() {
  const { user, profile, profiles, selectProfile, logout, isSubscribed } = useSession();
  const [open, setOpen] = useState(false);
  const [params] = useSearchParams();
  const { pathname } = useLocation();
  const nav = useNavigate();
  const cls = (active) => `nav-link ${active ? "active text-white" : "text-zinc-400 hover:text-white"}`;
  const link = ({ isActive }) => cls(isActive);
  const typeActive = (t) => pathname === "/browse" && params.get("type") === t;

  const search = (e) => {
    e.preventDefault();
    const q = new FormData(e.currentTarget).get("q").trim();
    nav(q ? `/browse?q=${encodeURIComponent(q)}` : "/browse");
  };

  return (
    <header className="anim-fade-down sticky top-0 z-40 border-b border-zinc-800 bg-zinc-950/85 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Logo />
        <nav className="order-3 flex w-full gap-5 text-sm sm:order-none sm:w-auto">
          <NavLink to="/" end className={link}>Home</NavLink>
          <Link to="/browse?type=movie" className={cls(typeActive("movie"))}>Movies</Link>
          <Link to="/browse?type=series" className={cls(typeActive("series"))}>Series</Link>
          {user && <NavLink to="/watchlist" className={link}>My List</NavLink>}
          <NavLink to="/plans" className={link}>Plans</NavLink>
        </nav>
        <form onSubmit={search} className="ml-auto" key={params.get("q") || ""}>
          <input name="q" defaultValue={params.get("q") || ""} placeholder="Search titles or cast…" className="input w-40 transition-all focus:w-56 sm:w-64 sm:focus:w-72" />
        </form>
        {user ? (
          <div className="relative">
            <button onClick={() => setOpen(!open)} className="flex items-center gap-2 transition active:scale-95" aria-label="Account menu">
              <Avatar profile={profile} size={34} />
              {profile?.isKids && <span className="rounded bg-sky-500 px-1.5 text-[10px] font-bold text-black">KIDS</span>}
            </button>
            {open && (
              <div className="card anim-pop absolute right-0 mt-2 w-56 origin-top-right p-2 text-sm shadow-xl" onClick={() => setOpen(false)}>
                {profiles.map((p) => (
                  <button key={p._id} onClick={() => { selectProfile(p._id); nav("/"); }} className={`flex w-full items-center gap-2 rounded px-2 py-1.5 hover:bg-zinc-800 ${p._id === profile?._id ? "bg-zinc-800" : ""}`}>
                    <Avatar profile={p} size={24} /> <span className="truncate">{p.name}</span>
                  </button>
                ))}
                <hr className="my-2 border-zinc-800" />
                <Link to="/profiles" className="block rounded px-2 py-1.5 hover:bg-zinc-800">Manage profiles</Link>
                <Link to="/history" className="block rounded px-2 py-1.5 hover:bg-zinc-800">Viewing history</Link>
                <Link to="/account" className="block rounded px-2 py-1.5 hover:bg-zinc-800">Account {isSubscribed ? "· Subscribed" : ""}</Link>
                {user.role === "admin" && <Link to="/admin" className="block rounded px-2 py-1.5 text-yellow-400 hover:bg-zinc-800">Admin dashboard</Link>}
                <button onClick={() => { const wasAdmin = user.role === "admin"; logout(); nav(wasAdmin ? "/admin/login" : "/login"); }} className="block w-full rounded px-2 py-1.5 text-left hover:bg-zinc-800">Log out</button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex gap-2">
            <Link to="/login" className="btn-ghost">Log in</Link>
            <Link to="/register" className="btn">Sign up</Link>
          </div>
        )}
      </div>
    </header>
  );
}

export function MainLayout() {
  const { user, profile, loading } = useSession();
  if (loading) return <Spinner className="py-40" />;
  if (user && !profile) return <Navigate to="/profiles" replace />; // pick "who's watching" first
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6"><PageTransition><Outlet /></PageTransition></main>
      <footer className="border-t border-zinc-800 py-6 text-center text-xs text-zinc-500">© {new Date().getFullYear()} Streamify · Sample data</footer>
      <Toast />
    </div>
  );
}

export function AdminLayout() {
  const { user, loading, logout } = useSession();
  const nav = useNavigate();
  const items = [["", "Dashboard"], ["releases", "New Releases"], ["content", "Movies & Series"], ["users", "Users"], ["subscriptions", "Subscriptions"], ["plans", "Plans"], ["payments", "Payments"], ["coupons", "Coupons"], ["reviews", "Reviews"]];
  if (loading) return <Spinner className="py-40" />;
  if (!user) return <Navigate to="/admin/login" replace />;
  if (user.role !== "admin") return <Navigate to="/" replace />;
  return (
    <div className="min-h-screen md:flex">
      <aside className="anim-slide-left border-b border-zinc-800 bg-zinc-900 p-4 md:sticky md:top-0 md:h-screen md:w-56 md:shrink-0 md:overflow-y-auto md:border-b-0 md:border-r">
        <Logo to="/admin" />
        <p className="mb-3 mt-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-yellow-500">
          <span className="h-1.5 w-1.5 rounded-full bg-yellow-500 anim-badge-glow" /> Admin console
        </p>
        <nav className="stagger flex flex-wrap gap-1 text-sm md:flex-col">
          {items.map(([to, label], i) => (
            <NavLink key={to} to={`/admin/${to}`} end={to === ""} style={{ "--i": i }} className={({ isActive }) => `rounded px-3 py-2 transition duration-200 ${isActive ? "bg-red-600 text-white shadow-md shadow-red-900/40" : "text-zinc-300 hover:translate-x-1 hover:bg-zinc-800"}`}>{label}</NavLink>
          ))}
          <Link to="/" style={{ "--i": items.length }} className="rounded px-3 py-2 text-zinc-400 transition hover:translate-x-1 hover:bg-zinc-800">← Back to site</Link>
          <button style={{ "--i": items.length + 1 }} onClick={() => { logout(); nav("/admin/login"); }} className="rounded px-3 py-2 text-left text-yellow-500 transition hover:translate-x-1 hover:bg-zinc-800">Log out</button>
        </nav>
        <p className="mt-4 hidden truncate text-xs text-zinc-500 md:block">{user.email}</p>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-6"><PageTransition><Outlet /></PageTransition></main>
      <Toast />
    </div>
  );
}

// Wrap routes that need a logged-in user.
export function RequireAuth() {
  const { user, loading } = useSession();
  if (loading) return <Spinner className="py-40" />;
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
