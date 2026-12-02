import { Link } from "react-router-dom";
import { ArrowRight, BarChart3, Check, ShieldCheck, Sparkles, Wallet } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen overflow-hidden bg-white">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-6 sm:px-8">
        <Link to="/" className="flex items-center gap-2.5 text-lg font-bold text-ink"><span className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-mint"><Wallet size={20} /></span>FinWise <span className="-ml-2 text-mint">AI</span></Link>
        <nav className="flex items-center gap-3"><Link to="/login" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">Log in</Link><Link to="/register" className="rounded-xl bg-navy px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1b385f]">Get started</Link></nav>
      </header>
      <main>
        <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-12 sm:px-8 md:grid-cols-[1.05fr_.95fr] md:pb-28 md:pt-20">
          <div className="absolute -left-48 top-0 h-[540px] w-[540px] rounded-full bg-emerald-50/70 blur-3xl" />
          <div className="relative">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-emerald-50/80 px-3.5 py-2 text-xs font-semibold text-emerald-800"><Sparkles size={14} /> Your personal financial co-pilot</div>
            <h1 className="max-w-2xl text-4xl font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-[62px]">Make every rupee work <span className="text-mint">smarter.</span></h1>
            <p className="mt-6 max-w-xl text-base leading-7 text-slate-500 sm:text-lg">Plan your monthly money, build savings with intention, and understand every recommendation with transparent fuzzy logic.</p>
            <div className="mt-8 flex flex-wrap gap-3"><Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-navy/10 transition hover:-translate-y-0.5 hover:bg-[#1b385f]">Create your free account <ArrowRight size={17} /></Link><a href="#how-it-works" className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-ink transition hover:bg-slate-50">See how it works</a></div>
            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-500"><span className="flex items-center gap-1.5"><Check size={14} className="text-mint" /> Private to your account</span><span className="flex items-center gap-1.5"><Check size={14} className="text-mint" /> No black-box AI</span></div>
          </div>
          <div className="relative">
            <div className="absolute -right-6 -top-10 h-40 w-40 rounded-full bg-[#e5f5ee] blur-2xl" />
            <div className="relative rounded-[26px] border border-slate-100 bg-white p-4 shadow-[0_30px_90px_rgba(17,34,62,.13)] sm:p-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><p className="text-xs text-slate-400">MONTHLY OVERVIEW</p><p className="mt-1 font-bold text-ink">Your money, in focus</p></div><span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">This month</span></div>
              <div className="grid grid-cols-2 gap-3 py-5"><div className="rounded-2xl bg-[#f7f9fc] p-4"><p className="text-xs text-slate-500">Balance remaining</p><p className="mt-2 text-lg font-bold text-ink">Your live balance</p><p className="mt-1 text-xs text-emerald-700">Updates from your records</p></div><div className="rounded-2xl bg-[#f7f9fc] p-4"><p className="text-xs text-slate-500">Financial health</p><p className="mt-2 text-lg font-bold text-ink">Ready to calculate</p><p className="mt-1 text-xs text-emerald-700">From your saved data</p></div></div>
              <div className="rounded-2xl border border-slate-100 p-4"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-mint"><Sparkles size={15} /></span><span className="text-sm font-semibold text-ink">A thoughtful nudge</span></div><span className="text-[10px] font-semibold uppercase tracking-wider text-mint">Fuzzy insight</span></div><p className="mt-3 text-sm leading-6 text-slate-500">Add your income, spending, essentials and savings goals to receive a recommendation based on your own financial picture.</p></div>
              <div className="mt-3 flex items-center gap-3 rounded-2xl bg-navy p-4 text-white"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><BarChart3 size={18} /></span><div className="flex-1"><p className="text-xs text-white/60">Savings goal progress</p><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full w-0 rounded-full bg-[#5bd2a0]" /></div></div><span className="text-xs font-semibold text-white/70">Personalized</span></div>
            </div>
          </div>
        </section>
        <section id="how-it-works" className="border-y border-slate-100 bg-[#f8fafc] py-16">
          <div className="mx-auto max-w-7xl px-5 sm:px-8"><div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[.17em] text-mint">Built for better choices</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-ink">Clarity, not complexity.</h2><p className="mt-3 leading-7 text-slate-500">FinWise brings your day-to-day money into one calm, useful picture.</p></div>
            <div className="mt-9 grid gap-4 md:grid-cols-3">
              {[["See the whole picture", "Income, spending, budgets and savings goals come together in a clear monthly view.", Wallet], ["Plan with confidence", "Set category budgets and get a daily spending guide that protects essentials first.", BarChart3], ["Understand the why", "Explore the input values, fuzzy memberships and activated rules behind each insight.", ShieldCheck]].map(([title, copy, Icon]) => <div key={title} className="rounded-2xl border border-slate-100 bg-white p-6"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><Icon size={20} /></span><h3 className="mt-5 font-bold text-ink">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{copy}</p></div>)}
            </div>
          </div>
        </section>
        <section className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-5 px-5 py-16 sm:px-8 md:flex-row md:items-center"><div><h2 className="text-2xl font-bold text-ink">A little more clarity starts today.</h2><p className="mt-2 text-sm text-slate-500">Create an account and make a plan that feels like yours.</p></div><Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white">Get started <ArrowRight size={16} /></Link></section>
      </main>
      <footer className="border-t border-slate-100 px-5 py-6 text-center text-xs text-slate-400">FinWise AI · Smart Decisions. Better Savings. Financial Freedom.</footer>
    </div>
  );
}
