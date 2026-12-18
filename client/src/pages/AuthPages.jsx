import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api, { errMsg } from "../api.js";
import { useSession } from "../Session.jsx";

// Client (viewer) sign in / sign up. Admins have their own page at /admin/login.
function AuthForm({ mode }) {
  const isLogin = mode === "login";
  const { user, login, selectProfile, loading } = useSession();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  if (!loading && user && !busy) return <Navigate to={user.role === "admin" ? "/admin" : "/"} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${isLogin ? "login" : "register"}`, form);
      const profiles = await login(data.token, data.user);
      if (profiles.length === 1) {
        selectProfile(profiles[0]._id);
        nav("/");
      } else nav("/profiles");
    } catch (err) {
      setError(errMsg(err));
      setShake((n) => n + 1);
      setBusy(false);
    }
  };

  return (
    <div className="auth-bg relative grid min-h-screen place-items-center overflow-hidden px-4">
      <div className="anim-float pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-red-600/25 blur-3xl" />
      <div className="anim-float-2 pointer-events-none absolute -right-20 bottom-0 h-80 w-80 rounded-full bg-blue-500/15 blur-3xl" />

      <form key={shake} onSubmit={submit} className={`glass card anim-fade-up relative w-full max-w-sm space-y-4 p-7 shadow-2xl ${shake ? "anim-shake" : ""}`}>
        <Link to="/" className="logo-shimmer block text-center text-3xl font-extrabold tracking-tight">STREAMIFY</Link>
        <div className="text-center">
          <h1 className="text-lg font-semibold">{isLogin ? "Welcome back" : "Create your account"}</h1>
          <p className="text-xs text-zinc-400">{isLogin ? "Sign in to keep watching" : "Start discovering movies & series"}</p>
        </div>
        {!isLogin && <input className="input" placeholder="Full name" value={form.name} onChange={set("name")} required minLength={2} />}
        <input className="input" type="email" placeholder="Email" value={form.email} onChange={set("email")} required autoComplete="email" />
        <input className="input" type="password" placeholder="Password (min 6 characters)" value={form.password} onChange={set("password")} required minLength={6} autoComplete={isLogin ? "current-password" : "new-password"} />
        {error && <p className="anim-fade-down rounded-md border border-red-900 bg-red-950/60 px-3 py-2 text-sm text-red-300">{error}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Please wait…" : isLogin ? "Log in" : "Sign up"}</button>
        <p className="text-center text-sm text-zinc-400">
          {isLogin ? <>New here? <Link to="/register" className="text-red-400 hover:underline">Create an account</Link></> : <>Already registered? <Link to="/login" className="text-red-400 hover:underline">Log in</Link></>}
        </p>
        <p className="border-t border-zinc-800 pt-3 text-center text-xs text-zinc-500">
          Staff member? <Link to="/admin/login" className="text-yellow-500 hover:underline">Admin portal →</Link>
        </p>
      </form>
    </div>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
