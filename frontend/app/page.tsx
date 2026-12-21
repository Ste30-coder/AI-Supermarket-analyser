"use client";

import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ComposedChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BadgeIndianRupee, BarChart3, Copy, Gauge, Layers3, Search, ShieldCheck, ShoppingBasket, Sparkles, Store, TrendingDown, Users, X } from "lucide-react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";
type Row = Record<string, string | number | boolean | null>;
type Overview = { overdue_regular_count:number; avg_floor1_penetration_pct:number; overall_median_basket:number; active_sku_dip_alerts:number; available_skus:Row[]; worst_sku_dips:Row[] };
const money = (v: unknown) => `₹${Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const num = (v: unknown, digits=1) => Number(v || 0).toFixed(digits);

function Card({ icon, label, value, note, tone="emerald" }:{icon:React.ReactNode;label:string;value:string|number;note:string;tone?:"emerald"|"amber"}) {
  return <div className="panel p-5"><div className="flex items-start justify-between"><div><p className="text-sm font-semibold text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p></div><span className={`rounded-xl p-2.5 ${tone === "amber" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>{icon}</span></div><p className="mt-3 text-xs text-slate-500">{note}</p></div>
}
function Modal({ children, close }:{children:React.ReactNode;close:()=>void}) { return <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/50 p-4" onMouseDown={close}><div className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-2xl bg-white p-6 shadow-2xl" onMouseDown={e=>e.stopPropagation()}><button onClick={close} className="float-right rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X size={20}/></button>{children}</div></div> }

function ProductName({ value }: { value: Row[string] }) {
  const original = String(value ?? "");
  const readable = original.toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase());
  return <details>
    <summary className="cursor-pointer font-semibold">{readable}</summary>
    <p className="mt-1 text-xs font-normal text-slate-500">Catalog name: {original}</p>
  </details>;
}

function NoCrossFloorPairs() {
  return <p className="border-t border-slate-100 bg-slate-50 p-5 text-sm leading-6 text-slate-700">
    The demo data only contains pairs from the same floor. Suggestions will appear here when the data includes products bought together across floors.
  </p>;
}

export default function Dashboard() {
  const [tab,setTab]=useState(-1); const [overview,setOverview]=useState<Overview|null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState("");
  const [sku,setSku]=useState(""); const [series,setSeries]=useState<Row[]>([]); const [quick,setQuick]=useState<{trend:Row[];customers:Row[]}|null>(null); const [floor,setFloor]=useState<{trend:Row[];cross_floor_rules:Row[]}|null>(null); const [basket,setBasket]=useState<{combos:Row[];basket_percentiles:{p25:number;median:number;p75:number}}|null>(null);
  useEffect(()=>{Promise.all([fetch(`${API}/api/overview`).then(r=>r.json()),fetch(`${API}/api/quick-commerce`).then(r=>r.json()),fetch(`${API}/api/floor-booster`).then(r=>r.json()),fetch(`${API}/api/basket-expander`).then(r=>r.json())]).then(([o,q,f,b])=>{setOverview(o);setQuick(q);setFloor(f);setBasket(b);setSku(String(o.available_skus[0]?.StockCode||""));}).catch(()=>setError("Could not connect to the RetailPulse backend. Start FastAPI on port 8000." )).finally(()=>setLoading(false))},[]);
  useEffect(()=>{if(sku) fetch(`${API}/api/sku-series?stock_code=${encodeURIComponent(sku)}`).then(r=>r.json()).then(d=>setSeries(d.series))},[sku]);
  const tabs=["Customer Groups","Sales Alerts","Bring Back Customers","Upstairs Shopping","Grow Basket Sales"];
  return <main className="min-h-screen"><header className="border-b border-slate-200 bg-[#10251e] text-white"><div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-5 lg:px-8"><div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-400 p-2 text-emerald-950"><Activity size={24}/></div><div><h1 className="text-xl font-bold tracking-tight">RetailPulse AI</h1><p className="text-sm text-emerald-100/70">Supermarket Growth & Leakage Command Center</p></div></div><div className="flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-200"><span className="h-2 w-2 rounded-full bg-emerald-400"/>Demo data · Offline ML</div></div></header>
  <div className="mx-auto max-w-[1500px] px-5 py-6 lg:px-8"><nav className="mb-6 flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">{tabs.map((t,i)=><button key={t} onClick={()=>setTab(i-1)} className={`min-w-max rounded-lg px-4 py-2.5 text-sm font-semibold transition ${tab===i-1?"bg-emerald-700 text-white shadow":"text-slate-600 hover:bg-slate-100"}`}>{t}</button>)}</nav>
  {loading && <div className="panel p-12 text-center text-slate-500">Loading retail intelligence…</div>}{error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}
  {!loading&&!error&&overview&&quick&&floor&&basket&&<>{tab===-1&&<CustomerGroups/>}{tab===0&&<section className="panel mb-6 p-5"><h2 className="text-xl font-bold">Where to start</h2><p className="mt-1 text-sm text-slate-600">Use the demo results to choose an action to test in your store.</p><div className="mt-4 flex flex-wrap gap-3">{[["Review customers",1],["Check upstairs shopping",2],["Plan a checkout offer",3]].map(([label,index])=><button key={label} onClick={()=>setTab(Number(index))} className="rounded-lg bg-emerald-50 px-4 py-2 font-semibold text-emerald-800">{label}</button>)}</div></section>}{tab===0&&<OverviewTab data={overview} sku={sku} setSku={setSku} series={series}/>} {tab===1&&<QuickTab data={quick}/>} {tab===2&&<FloorTab data={floor}/>} {tab===3&&<BasketTab data={basket}/>}</>}
  </div></main>
}

function SalesDipDot({ cx, cy, payload }: { cx?: number; cy?: number; payload?: Row }) {
  const dip = payload?.dip_pct;
  if (typeof dip !== "number" || dip > -25 || cx == null || cy == null) return <g />;
  return <circle cx={cx} cy={cy} r={4} fill="#dc2626" />;
}

function OverviewTab({data,sku,setSku,series}:{data:Overview;sku:string;setSku:(s:string)=>void;series:Row[]}) { return <div className="space-y-6"><section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Card icon={<Users size={21}/>} label="Regulars overdue for a visit" value={data.overdue_regular_count} note="Customers to consider contacting" tone="amber"/><Card icon={<Layers3 size={21}/>} label="Bills with upstairs items" value={`${data.avg_floor1_penetration_pct}%`} note="Share of daily bills reaching floor 1"/><Card icon={<BadgeIndianRupee size={21}/>} label="Median Basket Value" value={money(data.overall_median_basket)} note="Average of daily median basket values"/><Card icon={<TrendingDown size={21}/>} label="Product sales dips" value={data.active_sku_dip_alerts} note="Sales at least 25% below their usual level" tone="amber"/></section>
  <section className="panel p-5"><div className="mb-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Demand intelligence</p><h2 className="mt-1 text-xl font-bold text-slate-900">Compare sales with expected demand</h2></div><label className="text-sm font-semibold text-slate-600">Product<select value={sku} onChange={e=>setSku(e.target.value)} className="ml-3 max-w-xs rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal">{data.available_skus.map(r=><option key={String(r.StockCode)} value={String(r.StockCode)}>{String(r.product_name).toLowerCase().replace(/\b[a-z]/g, letter => letter.toUpperCase())} · {r.StockCode}</option>)}</select></label></div><div className="h-[360px]"><ResponsiveContainer><ComposedChart data={series} margin={{left:0,right:15}}><CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb"/><XAxis dataKey="Date" minTickGap={40} tick={{fontSize:12}}/><YAxis tick={{fontSize:12}}/><Tooltip/><Line type="monotone" dataKey="actual_qty" name="Actual quantity" stroke="#0f766e" strokeWidth={2} dot={SalesDipDot}/><Line type="monotone" dataKey="ai_forecast_qty" name="AI forecast" stroke="#d97706" strokeWidth={2} dot={false}/><Line type="monotone" dataKey="rolling_30" name="30-day baseline" stroke="#64748b" strokeDasharray="5 4" dot={false}/></ComposedChart></ResponsiveContainer></div><div className="mt-3 flex flex-wrap gap-5 text-xs text-slate-600"><span className="text-emerald-700">━ Actual quantity</span><span className="text-amber-600">━ AI forecast</span><span className="text-slate-500">┄ 30-day baseline</span><span className="text-red-600">● Critical dip</span></div></section>
  <section className="panel overflow-hidden"><div className="p-5"><h2 className="text-lg font-bold">Products to check first</h2><p className="text-sm text-slate-500">Ten deepest demand shortfalls that need merchandising review.</p></div><div className="table-scroll"><table><thead><tr><th>Product</th><th>Date</th><th>Actual</th><th>Forecast</th><th>30D Baseline</th><th>Dip</th><th>Action</th></tr></thead><tbody>{data.worst_sku_dips.map((r,i)=><tr key={i}><td><ProductName value={r.product_name}/><div className="text-xs text-slate-400">SKU {r.StockCode}</div></td><td>{r.Date}</td><td>{num(r.actual_qty,0)}</td><td>{num(r.ai_forecast_qty,0)}</td><td>{num(r.rolling_30,0)}</td><td><span className="rounded-full bg-red-50 px-2 py-1 font-bold text-red-700">{num(r.dip_pct)}%</span></td><td className="font-semibold text-emerald-700">Audit shelf & stock</td></tr>)}</tbody></table></div></section></div> }

const overdueGroups = ["1–7 days late", "8–30 days late", "31+ days late", "No overdue days shown"] as const;
type OverdueGroup = typeof overdueGroups[number];

function daysPastUsual(row: Row) {
  if (row.recency_days == null || row.avg_visit_gap_days == null) return null;
  const difference = Number(row.recency_days) - Number(row.avg_visit_gap_days);
  return Number.isFinite(difference) ? Math.max(0, Math.round(difference)) : null;
}

function overdueGroup(days: number | null): OverdueGroup {
  if (!days) return overdueGroups[3];
  if (days <= 7) return overdueGroups[0];
  if (days <= 30) return overdueGroups[1];
  return overdueGroups[2];
}

type CustomerGroup = {
  id: number; label: string; action: string; count: number;
  recency: number; frequency: number; spend: number;
};

function CustomerGroups() {
  const [groups, setGroups] = useState<CustomerGroup[] | null>(null);
  const [groupId, setGroupId] = useState<number | null>(null);
  const [offset, setOffset] = useState(0);
  const [result, setResult] = useState<{ customers: Row[]; total: number } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const path = groupId === null ? "" : `/${groupId}/customers?offset=${offset}`;
        const response = await fetch(`${API}/api/customer-groups${path}`, { signal: controller.signal });
        if (!response.ok) throw new Error("Customer data unavailable");
        const payload = await response.json();
        if (controller.signal.aborted) return;
        if (groupId === null) setGroups(payload.groups);
        else setResult(payload);
      } catch {
        if (!controller.signal.aborted) setError("Couldn’t load customer groups. Check the backend connection and refresh.");
      }
    }
    void load();
    return () => controller.abort();
  }, [groupId, offset]);

  function select(group: number, page = 0) {
    if (group === groupId && page === offset && !error) return;
    setError("");
    setResult(null);
    setGroupId(group);
    setOffset(page);
  }

  return <div className="space-y-6">
    <section className="panel p-6">
      <p className="text-sm font-semibold text-emerald-700">Phase 1 dataset</p>
      <h2 className="mt-1 text-2xl font-bold">Customer Groups</h2>
      <p className="mt-2 text-slate-600">See who shops in similar ways based on their last visit, purchase count, and total spending.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {groups?.map(group => <article key={group.id} className={`rounded-xl border p-5 ${groupId === group.id ? "border-emerald-600 bg-emerald-50" : "border-slate-200"}`}>
          <h3 className="text-lg font-bold">{group.label}</h3>
          <p className="mt-1 text-sm text-slate-600">Group {group.id} · {group.count.toLocaleString()} customers</p>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-sm">
            <div><dt>Last visit</dt><dd className="font-bold">{group.recency} days ago</dd></div>
            <div><dt>Purchases</dt><dd className="font-bold">{group.frequency}</dd></div>
            <div><dt>Total spend</dt><dd className="font-bold">{money(group.spend)}</dd></div>
          </dl>
          <p className="mt-1 text-xs text-slate-500">Typical values within the group (medians)</p>
          <p className="mt-4 text-sm">{group.action}</p>
          <button type="button" aria-pressed={groupId === group.id} className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white" onClick={() => select(group.id)}>
            View customers<span className="sr-only"> in group {group.id}</span>
          </button>
        </article>)}
      </div>
      {!error && groups === null && <p>Loading customer groups…</p>}
      {groups?.length === 0 && <p>No reliable groups were found in the available data.</p>}
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </section>
    {!result && groupId !== null && !error && <p role="status">Loading group members…</p>}
    {result && groupId !== null && <>
      <div className="flex flex-wrap items-center gap-3" aria-label="Customer group pagination">
        <p aria-live="polite">Group {groupId} · Showing {offset + 1}–{offset + result.customers.length} of {result.total.toLocaleString()}</p>
        <button className="rounded border px-3 py-2 disabled:opacity-50" disabled={!offset} onClick={() => select(groupId, offset - 20)}>Previous</button>
        <button className="rounded border px-3 py-2 disabled:opacity-50" disabled={offset + 20 >= result.total} onClick={() => select(groupId, offset + 20)}>Next</button>
      </div>
      <QuickTab key={`${groupId}-${offset}`} data={result} groupMembers />
    </>}
  </div>;
}

function QuickTab({ data, groupMembers = false }: { data: { customers: Row[] }; groupMembers?: boolean }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"monetary" | "recency_days">("monetary");
  const [group, setGroup] = useState<OverdueGroup | null>(null);
  const [selected, setSelected] = useState<Row | null>(null);

  const customers = data.customers.map(row => {
    const days = daysPastUsual(row);
    return { row, days, group: overdueGroup(days) };
  });
  const bars = overdueGroups.map(label => ({
    label,
    count: customers.filter(customer => customer.group === label).length,
  })).filter(bar => bar.label !== overdueGroups[3] || bar.count > 0);
  const rows = customers
    .filter(customer => (!group || customer.group === group) && String(customer.row["Customer ID"]).includes(search.trim()))
    .sort((a, b) => Number(b.row[sort]) - Number(a.row[sort]));
  const message = selected
    ? `Hi! We miss seeing you at our store. As one of our valued ${Number(selected.monetary) > 50000 ? "premium" : "regular"} shoppers, enjoy priority local delivery on your next order. It has been ${selected.recency_days} days since your last visit (your usual visit gap is ${num(selected.avg_visit_gap_days, 0)} days). Reply YES and we’ll help build your usual basket.`
    : "";

  return <div className="space-y-6">
    {!groupMembers && <section className="panel p-5 sm:p-6">
      <h2 className="text-xl font-bold">How overdue are my regular customers?</h2>
      <p className="mt-2 text-sm text-slate-600">
        Up to 50 flagged regulars, ranked by past spending. For example, 11 days since the last visit minus a usual 5-day gap means about 6 days late.
      </p>
      <div className="mt-5 space-y-2">
        {bars.map(({ label, count }) => <button
          key={label}
          type="button"
          aria-pressed={group === label}
          onClick={() => setGroup(group === label ? null : label)}
          className={`grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 rounded-lg border px-3 py-3 text-left text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700 sm:grid-cols-[11rem_minmax(0,1fr)_3rem] ${group === label ? "border-emerald-600 bg-emerald-50" : "border-slate-200 hover:bg-slate-50"}`}
        >
          <span className="font-semibold">{label}</span>
          <span aria-hidden="true" className="col-span-2 row-start-2 h-3 overflow-hidden rounded-full bg-slate-100 sm:col-span-1 sm:col-start-2 sm:row-start-1">
            <span className="block h-full rounded-full bg-emerald-700" style={{ width: `${customers.length ? count / customers.length * 100 : 0}%` }} />
          </span>
          <span className="col-start-2 row-start-1 text-right font-bold tabular-nums sm:col-start-3">{count}<span className="sr-only"> customers</span></span>
        </button>)}
      </div>
      <p className="mt-3 text-sm text-slate-600">Select a bar to filter the customer list below.</p>
    </section>}

    <section className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-lg font-bold">{groupMembers ? "Customers in this group" : "Regular customers to review"}</h2>
          <p className="text-sm text-slate-600" aria-live="polite">{rows.length} of {customers.length} customers{group ? ` · ${group}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {group && <button className="rounded-lg border px-3 py-2 text-sm font-semibold" onClick={() => setGroup(null)}>Clear group filter</button>}
          <label className="flex items-center rounded-lg border bg-white px-3">
            <Search size={16} className="text-slate-400" />
            <input aria-label={groupMembers ? "Search this page by customer ID" : "Search customer ID"} value={search} onChange={e => setSearch(e.target.value)} placeholder={groupMembers ? "Search this page" : "Search customer ID"} className="w-40 px-2 py-2" />
          </label>
          <select aria-label="Sort customers" value={sort} onChange={e => setSort(e.target.value as typeof sort)} className="rounded-lg border px-3 py-2">
            <option value="monetary">Sort: Highest spend</option>
            <option value="recency_days">Sort: Longest since last visit</option>
          </select>
        </div>
      </div>
      {rows.length ? <div className="table-scroll"><table>
        <thead><tr><th>Customer</th><th>Spend</th><th>Visits</th><th>Usual visit gap</th><th>Days since last visit</th><th>Days past usual</th><th>Estimated chance of return</th><th>Action</th></tr></thead>
        <tbody>{rows.map(({ row, days }) => <tr key={String(row["Customer ID"])}>
          <td className="font-bold">#{row["Customer ID"]}</td>
          <td>{money(row.monetary)}</td><td>{row.frequency}</td>
          <td>{row.avg_visit_gap_days == null ? "Unavailable" : `${num(row.avg_visit_gap_days)} days`}</td>
          <td>{row.recency_days ?? "Unavailable"}</td>
          <td className="font-semibold">{days ?? "Unavailable"}</td>
          <td>{row.return_probability == null ? "Unavailable" : `${num(Number(row.return_probability) * 100)}%`}</td>
          <td>{(!groupMembers || (days ?? 0) > 0) && <button onClick={() => setSelected(row)} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Generate WhatsApp Offer</button>}</td>
        </tr>)}</tbody>
      </table></div> : <p className="border-t p-5 text-sm text-slate-600">No customers match these filters.</p>}
    </section>
    {selected&&<Modal close={()=>setSelected(null)}><div className="pr-8"><span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">LOCAL DELIVERY WIN-BACK</span><h3 className="mt-4 text-xl font-bold">WhatsApp offer preview</h3><p className="mt-1 text-sm text-slate-500">Personalized from spend tier and visit gap—no external AI.</p><div className="mt-5 rounded-2xl bg-[#e6f6e9] p-4 text-sm leading-6 text-slate-800">{message}</div><button onClick={()=>navigator.clipboard.writeText(message)} className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 font-bold text-white"><Copy size={17}/>Copy message</button></div></Modal>}
  </div>;
}

function FloorTab({data}:{data:{trend:Row[];cross_floor_rules:Row[]}}) { const [rule,setRule]=useState<Row|null>(null); const target=70; return <div className="space-y-6"><section className="panel p-5"><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Store movement</p><h2 className="mt-1 text-xl font-bold">Daily share of bills with upstairs items</h2><div className="mt-4 h-[330px]"><ResponsiveContainer><AreaChart data={data.trend}><defs><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#059669" stopOpacity={.3}/><stop offset="95%" stopColor="#059669" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3"/><XAxis dataKey="Date" minTickGap={40}/><YAxis unit="%"/><Tooltip/><ReferenceLine y={target} stroke="#d97706" strokeDasharray="5 4" label="70% target"/><Area dataKey="floor1_penetration_pct" stroke="#059669" fill="url(#floor)" strokeWidth={2}/></AreaChart></ResponsiveContainer></div></section><section className="panel overflow-hidden"><div className="p-5"><h2 className="text-lg font-bold">Product pairs that bring shoppers upstairs</h2><p className="text-sm text-slate-500">Use past purchases to find products you can recommend upstairs.</p></div>{data.cross_floor_rules.length === 0 ? <NoCrossFloorPairs/> : <div className="table-scroll"><table><thead><tr><th>Ground-floor trigger</th><th>1st-floor add-on</th><th>Also bought the second item</th><th>Lift</th><th></th></tr></thead><tbody>{data.cross_floor_rules.map((r,i)=><tr key={i}><td><ProductName value={r.trigger_item}/>{Boolean(r.is_synthetic_demo) && <span className="text-xs font-semibold text-amber-800">Synthetic demo pair</span>}</td><td className="text-emerald-700"><ProductName value={r.recommended_addon}/></td><td>{num(r.confidence_pct)}%</td><td><span className="rounded-full bg-amber-50 px-2 py-1 font-bold text-amber-700">{num(r.lift_score)}×</span></td><td><button onClick={()=>setRule(r)} className="rounded-lg border border-emerald-700 px-3 py-2 text-xs font-bold text-emerald-700">Preview Counter Voucher</button></td></tr>)}</tbody></table></div>}</section>{rule&&<Modal close={()=>setRule(null)}><div className="mx-auto mt-5 max-w-sm"><div className="receipt border border-dashed border-slate-400 p-6 text-center"><p className="text-xl font-bold">RETAILPULSE MARKET</p><p className="text-xs">GROUND FLOOR BILLING REWARD</p>{Boolean(rule.is_synthetic_demo) && <p className="mt-2 text-xs font-bold">DEMO VOUCHER</p>}<div className="my-4 border-t border-dashed border-slate-500"/><p className="text-sm">YOU PICKED</p><p className="my-1 font-bold">{rule.trigger_item}</p><p className="my-4 text-2xl">+ SAVE UPSTAIRS +</p><p className="text-sm">Visit the 1st Floor for</p><p className="my-2 text-lg font-bold">{rule.recommended_addon}</p><p className="mt-4 text-sm">Special combo opportunity</p><p className="font-bold">Also bought the second item {num(rule.confidence_pct)}% · Lift {num(rule.lift_score)}×</p><div className="my-4 border-t border-dashed border-slate-500"/><p className="text-xs">Show this voucher at 1st-floor checkout</p><p className="mt-3 text-2xl tracking-widest">|||| ||| ||||||</p></div></div></Modal>}</div> }

function BasketTab({data}:{data:{combos:Row[];basket_percentiles:{p25:number;median:number;p75:number}}}) { const [cross,setCross]=useState(false); const [showAll,setShowAll]=useState(false); const [uplift,setUplift]=useState(15); const median=data.basket_percentiles.median; const threshold=median*(1+uplift/100); const impact=threshold-median; const rows=data.combos.filter(r=>!cross||r.is_cross_floor_pull===true||String(r.is_cross_floor_pull).toLowerCase()==="true"||String(r.is_cross_floor_pull)==="1"); return <div className="space-y-6"><section className="panel grid gap-6 p-6 lg:grid-cols-[1.1fr_.9fr]"><div><p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Checkout offer calculator</p><h2 className="mt-1 text-2xl font-bold">Choose a spending target for an offer</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">Try an offer that starts above a typical demo bill. Adjust the slider to see the suggested minimum spend.</p><label className="mt-6 block text-sm font-bold">Increase over typical bill: <span className="text-emerald-700">{uplift}%</span><input type="range" min="5" max="30" value={uplift} onChange={e=>setUplift(Number(e.target.value))} className="mt-3 block w-full accent-emerald-700"/></label></div><div className="grid grid-cols-2 gap-3"><div className="rounded-xl bg-slate-100 p-4"><p className="text-xs font-bold uppercase text-slate-500">Typical bill</p><p className="mt-2 text-2xl font-bold">{money(median)}</p></div><div className="rounded-xl bg-emerald-700 p-4 text-white"><p className="text-xs font-bold uppercase text-emerald-100">Suggested minimum spend</p><p className="mt-2 text-2xl font-bold">{money(threshold)}</p></div><div className="col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-4"><p className="text-xs font-bold uppercase text-amber-700">Estimated extra sales if the bill reaches the target</p><p className="mt-1 text-xl font-bold text-amber-900">+{money(impact)} per bill</p></div></div></section><section className="panel overflow-hidden"><div className="flex flex-wrap items-center justify-between gap-3 p-5"><div><h2 className="text-lg font-bold">Products Customers Buy Together</h2><p className="text-sm text-slate-500">Start with these suggested pairs for a shared display.</p></div><div className="rounded-lg bg-slate-100 p-1"><button onClick={()=>setCross(false)} className={`rounded-md px-3 py-2 text-xs font-bold ${!cross?"bg-white shadow":"text-slate-500"}`}>All product pairs</button><button onClick={()=>setCross(true)} className={`rounded-md px-3 py-2 text-xs font-bold ${cross?"bg-white shadow":"text-slate-500"}`}>Different floors only</button></div></div>{rows.length === 0 ? <NoCrossFloorPairs/> : <div className="table-scroll"><table><thead><tr><th>Products</th><th>Floor placement</th><th>Bought together</th><th>Also bought the second item</th><th>Lift</th><th>Display suggestion</th></tr></thead><tbody>{(showAll ? rows : rows.slice(0, 5)).map((r,i)=><tr key={i}><td><ProductName value={r.trigger_item}/>{Boolean(r.is_synthetic_demo) && <span className="text-xs font-semibold text-amber-800">Synthetic demo pair</span>}<div className="my-1 text-slate-400">pairs with</div><div className="text-emerald-700"><ProductName value={r.recommended_addon}/></div></td><td><span className="rounded bg-slate-100 px-2 py-1 text-xs">{r.trigger_floor}</span><div className="my-1 text-xs text-slate-400">to</div><span className="rounded bg-emerald-50 px-2 py-1 text-xs text-emerald-700">{r.addon_floor}</span></td><td>{r.co_purchase_count}</td><td>{num(r.confidence_pct)}%</td><td className="font-bold text-amber-700">{num(r.lift_score)}×</td><td><span className="rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white">{Number(r.lift_score)>=10?"Display at aisle end":"Use a shelf sign"}</span></td></tr>)}</tbody></table></div>}
  {rows.length > 5 && <button onClick={() => setShowAll(!showAll)} className="m-5 rounded-lg bg-emerald-50 px-4 py-2 font-semibold text-emerald-800" aria-expanded={showAll}>
    {showAll ? "Show first 5 pairs" : `Show all ${rows.length} pairs`}
  </button>}
  </section></div> }
