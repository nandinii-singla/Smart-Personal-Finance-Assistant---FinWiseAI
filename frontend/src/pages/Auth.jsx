import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CircleDollarSign, LockKeyhole } from "lucide-react";
import api from "../services/api";
import { Button, ErrorMessage, Field } from "../components/ui";

export default function Auth({ mode }) {
  const registering = mode === "register";
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (key) => (event) => setForm((value) => ({ ...value, [key]: event.target.value }));
  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const { data } = await api.post(`/auth/${registering ? "register" : "login"}`, form);
      localStorage.setItem("finwise-token", data.access_token);
      localStorage.setItem("finwise-user", JSON.stringify(data.user));
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "We couldn't connect to FinWise. Check that the backend is running and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="grid min-h-screen bg-white md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-navy p-12 text-white md:flex lg:p-16">
        <Link to="/" className="flex items-center gap-2 text-lg font-bold"><CircleDollarSign className="text-[#62d4a3]" />FinWise <span className="text-[#62d4a3]">AI</span></Link>
        <div className="max-w-lg"><p className="text-xs font-bold uppercase tracking-[.18em] text-[#62d4a3]">Your next chapter</p><h1 className="mt-4 text-4xl font-bold leading-tight">Build a money routine that feels good.</h1><p className="mt-5 leading-7 text-white/65">Small, informed decisions add up. Get a clear view of your finances and a transparent guide for what comes next.</p></div>
        <p className="text-xs text-white/40">Smart Decisions. Better Savings. Financial Freedom.</p>
      </section>
      <section className="flex items-center justify-center px-5 py-12">
        <div className="w-full max-w-md">
          <Link to="/" className="mb-10 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-ink"><ArrowLeft size={16} /> Back home</Link>
          <div className="mb-8"><div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-mint"><LockKeyhole size={22} /></div><h2 className="text-3xl font-bold tracking-tight text-ink">{registering ? "Create your account" : "Welcome back"}</h2><p className="mt-2 text-sm text-slate-500">{registering ? "A clearer view of your money starts here." : "Sign in to pick up where you left off."}</p></div>
          <form onSubmit={submit} className="space-y-4">
            {registering && <Field label="Your name" autoComplete="name" value={form.name} onChange={update("name")} required maxLength={100} />}
            <Field label="Email address" type="email" autoComplete="email" value={form.email} onChange={update("email")} required />
            <Field label="Password" type="password" autoComplete={registering ? "new-password" : "current-password"} value={form.password} onChange={update("password")} required minLength={8} />
            <ErrorMessage>{error}</ErrorMessage>
            <Button disabled={busy} className="mt-2 w-full py-3">{busy ? "Please wait..." : registering ? "Create account" : "Log in"}</Button>
          </form>
          <p className="mt-6 text-center text-sm text-slate-500">{registering ? "Already have an account?" : "New to FinWise?"} <Link className="font-semibold text-mint hover:underline" to={registering ? "/login" : "/register"}>{registering ? "Log in" : "Create an account"}</Link></p>
        </div>
      </section>
    </main>
  );
}
