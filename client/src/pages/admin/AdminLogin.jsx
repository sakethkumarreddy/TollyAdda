import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api, { errMsg } from "../../api.js";
import { useSession } from "../../Session.jsx";

// Separate sign-in page for administrators only. The server refuses non-admin accounts here.
export default function AdminLogin() {
  const { user, login, loading } = useSession();
  const nav = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!loading && user?.role === "admin" && !busy) return <Navigate to="/admin" replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post("/auth/admin/login", form);
      await login(data.token, data.user);
      nav("/admin");
    } catch (err) {
      setError(errMsg(err));
      setShake((n) => n + 1);
      setBusy(false);
    }
  };

  return (
    <div className="admin-bg relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div className="admin-grid pointer-events-none absolute inset-0" />
      <div className="admin-scan pointer-events-none" />

      <form key={shake} onSubmit={submit} className={`glass anim-fade-up relative w-full max-w-sm space-y-4 rounded-xl border border-yellow-600/30 p-7 shadow-2xl shadow-yellow-900/10 ${shake ? "anim-shake" : ""}`}>
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full border border-yellow-500/50 bg-yellow-500/10 text-2xl anim-ring" aria-hidden>🛡️</div>
        <div className="text-center">
          <p className="logo-shimmer text-2xl font-extrabold tracking-tight">STREAMIFY</p>
          <h1 className="mt-1 text-sm font-semibold uppercase tracking-[0.25em] text-yellow-500">Admin portal</h1>
          <p className="mt-1 text-xs text-zinc-400">Authorised staff only. Manage the catalogue and publish new releases.</p>
        </div>
        <input className="input focus:border-yellow-500!" type="email" placeholder="Admin email" value={form.email} onChange={set("email")} required autoComplete="username" />
        <div className="relative">
          <input className="input pr-14 focus:border-yellow-500!" type={show ? "text" : "password"} placeholder="Password" value={form.password} onChange={set("password")} required autoComplete="current-password" />
          <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-2 px-1 text-xs text-zinc-400 hover:text-white">{show ? "Hide" : "Show"}</button>
        </div>
        {error && <p className="anim-fade-down rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300">{error}</p>}
        <button className="inline-flex w-full items-center justify-center rounded-md bg-yellow-500 px-4 py-2 text-sm font-bold text-black transition duration-200 hover:-translate-y-px hover:bg-yellow-400 hover:shadow-lg hover:shadow-yellow-900/40 active:scale-95 disabled:opacity-50" disabled={busy}>
          {busy ? "Verifying…" : "Sign in to admin"}
        </button>
        <p className="border-t border-zinc-800 pt-3 text-center text-xs text-zinc-500">
          Not an admin? <Link to="/login" className="text-red-400 hover:underline">Go to viewer login</Link>
        </p>
      </form>
    </div>
  );
}
