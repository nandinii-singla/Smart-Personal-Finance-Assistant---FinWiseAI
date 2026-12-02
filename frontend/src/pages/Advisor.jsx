import { useState } from "react";
import { Activity, BrainCircuit, CircleHelp, ShieldAlert, Sparkles } from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import api from "../services/api";
import { currency } from "../components/format";
import { Button, Card, EmptyState, ErrorMessage, PageHeader } from "../components/ui";

function Score({ label, score, color }) {
  const safeScore = Number(score) || 0;
  return <div className="relative grid h-36 w-36 place-items-center"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={[{ value: safeScore }, { value: 100 - safeScore }]} dataKey="value" startAngle={90} endAngle={-270} innerRadius={54} outerRadius={66} stroke="none">{[0, 1].map((part) => <Cell key={part} fill={part === 0 ? color : "#eef2f6"} />)}</Pie></PieChart></ResponsiveContainer><div className="absolute text-center"><p className="text-3xl font-bold text-ink">{Math.round(safeScore)}</p><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">out of 100</p></div><span className="absolute -bottom-1 text-xs font-semibold text-slate-500">{label}</span></div>;
}

export default function Advisor() {
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setError("");
    try { const { data } = await api.post("/analyze"); setAnalysis(data); }
    catch (reason) { setError(reason.response?.data?.error || "Couldn't run the financial analysis."); }
    finally { setBusy(false); }
  };
  const out = analysis?.outputs;
  return <>
    <PageHeader eyebrow="FinWise AI advisor" title="A recommendation you can understand." description="Your actual financial data goes through a transparent fuzzy inference system — no machine-learning model and no mystery score." action={<Button onClick={run} disabled={busy}><Sparkles size={16} />{busy ? "Analyzing..." : analysis ? "Refresh analysis" : "Run my analysis"}</Button>} />
    <ErrorMessage>{error}</ErrorMessage>
    {!analysis ? <Card className="py-14"><EmptyState title="Ready when you are" description="Run an analysis to see your financial health, spending risk and explainable fuzzy rules." /></Card> : <>
      <div className="grid gap-5 lg:grid-cols-[1fr_1fr_1.2fr]">
        <Card className="flex flex-col items-center justify-center py-7"><Score label="Financial health" score={out.financial_health_score} color="#20a477" /><p className="mt-5 text-center text-xs text-slate-400">Fuzzy centroid score from 0 to 100</p></Card>
        <Card className="flex flex-col items-center justify-center py-7"><Score label="Spending risk" score={out.spending_risk_score} color={out.spending_risk_score >= 75 ? "#e45f6f" : out.spending_risk_score >= 50 ? "#e6a544" : "#20a477"} /><span className={`mt-5 rounded-full px-3 py-1 text-xs font-bold ${out.spending_risk_score >= 75 ? "bg-rose-50 text-rose-700" : out.spending_risk_score >= 50 ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{out.spending_risk_category} risk</span></Card>
        <Card className="flex flex-col justify-between bg-navy text-white"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">Your daily guide</p><p className="mt-2 text-3xl font-bold">{currency(out.daily_spending_limit.daily_limit)}</p><p className="mt-1 text-sm text-white/50">per day for discretionary spending</p></div><span className="rounded-xl bg-white/10 p-2 text-emerald-300"><Activity size={19} /></span></div><div className="mt-7 border-t border-white/10 pt-4 text-xs leading-5 text-white/60">After <span className="font-semibold text-white">{currency(analysis.inputs.unpaid_essential_expenses)}</span> in planned essentials and <span className="font-semibold text-white">{currency(analysis.inputs.remaining_savings_target)}</span> in remaining savings goals. Risk adjustment: {Math.round(out.daily_spending_limit.risk_adjustment * 100)}%.</div></Card>
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[.85fr_1.15fr]">
        <Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-mint"><Sparkles size={19} /></span><div><h2 className="font-bold text-ink">Your next steps</h2><p className="text-xs text-slate-400">Recommendations from this analysis</p></div></div><div className="space-y-3">{analysis.recommendations.map((text, index) => <div key={text} className="flex gap-3 rounded-xl bg-slate-50 p-3.5"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-mint">{index + 1}</span><p className="text-sm leading-6 text-slate-600">{text}</p></div>)}</div><div className="mt-4 flex items-center justify-between rounded-xl border border-slate-100 px-4 py-3"><span className="text-sm text-slate-500">Savings outlook</span><span className="text-sm font-bold text-ink">{out.savings_recommendation}</span></div></Card>
        <Card><div className="mb-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><BrainCircuit size={19} /></span><div><h2 className="font-bold text-ink">How AI reached this decision</h2><p className="text-xs text-slate-400">{out.method}</p></div></div>
          <div className="grid gap-3 sm:grid-cols-2">{Object.entries(analysis.inputs).slice(0, 9).map(([key, value]) => <div key={key} className="rounded-xl bg-slate-50 px-3.5 py-3"><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{key.replaceAll("_", " ")}</p><p className="mt-1 text-sm font-semibold text-ink">{key.includes("ratio") || key.includes("burden") || key.includes("pressure") ? `${value}%` : key === "days_remaining" ? `${value} days` : currency(value)}</p></div>)}</div>
          <div className="mt-5"><h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink"><CircleHelp size={16} className="text-mint" /> Fuzzy membership values</h3><div className="grid gap-3 sm:grid-cols-2">{Object.entries(out.memberships).map(([input, terms]) => <div key={input} className="rounded-xl border border-slate-100 p-3"><p className="mb-2 text-xs font-semibold capitalize text-slate-600">{input.replaceAll("_", " ")}</p>{Object.entries(terms).map(([term, value]) => <div key={term} className="mb-1.5 flex items-center gap-2 text-[10px] text-slate-400"><span className="w-16 capitalize">{term.replaceAll("_", " ")}</span><span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"><span className="block h-full rounded-full bg-mint" style={{ width: `${value * 100}%` }} /></span><span className="w-8 text-right font-medium text-slate-500">{value.toFixed(2)}</span></div>)}</div>)}</div></div>
          <div className="mt-5"><h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink"><ShieldAlert size={16} className="text-mint" /> Activated fuzzy rules <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">{out.activated_rules.length}</span></h3><div className="max-h-64 space-y-2 overflow-y-auto pr-1">{out.activated_rules.length ? out.activated_rules.map((rule, index) => <div key={`${rule.rule}-${index}`} className="flex items-start justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2.5 text-xs"><span className="leading-5 text-slate-600">IF {rule.rule} THEN risk is {rule.risk}, health is {rule.health.replaceAll("_", " ")}, savings outlook is {rule.savings_quality.replaceAll("_", " ")}</span><span className="shrink-0 rounded bg-white px-2 py-1 font-semibold text-mint">{rule.strength.toFixed(2)}</span></div>) : <EmptyState title="No active rules" description="Try changing your financial data." />}</div></div>
          <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-5 text-slate-400">Centroid defuzzification converts overlapping fuzzy output sets into numerical scores. Membership grades and rule strengths above show how this analysis was derived.</p>
        </Card>
      </div>
    </>}
  </>;
}
