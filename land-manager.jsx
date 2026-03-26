import { useState, useEffect, useRef } from "react";

const COLORS = {
  available: "#22c55e",
  reserved: "#f59e0b",
  sold: "#ef4444",
  partial: "#8b5cf6",
};

const STATUS_LABELS = {
  available: "متاح",
  reserved: "محجوز",
  sold: "مباع",
  partial: "مدفوع جزئياً",
};

function generateId() {
  return Math.random().toString(36).substr(2, 9);
}

function formatCurrency(n) {
  return Number(n || 0).toLocaleString("ar-EG") + " جنيه";
}

// ====== STORAGE ======
const STORAGE_KEY = "land_manager_v1";
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {}
  return { plots: [], customers: [], reservations: [] };
}
function saveData(data) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// ====== MAIN APP ======
export default function App() {
  const [data, setData] = useState(loadData);
  const [tab, setTab] = useState("dashboard");
  const [modal, setModal] = useState(null);

  useEffect(() => saveData(data), [data]);

  const update = (key, val) =>
    setData((d) => ({ ...d, [key]: val }));

  const ctx = { data, update, setModal, modal };

  return (
    <div dir="rtl" style={styles.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;900&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { font-family: 'Cairo', sans-serif; }
        ::-webkit-scrollbar { width: 6px; }
        ::-webkit-scrollbar-track { background: #1a1a2e; }
        ::-webkit-scrollbar-thumb { background: #f59e0b; border-radius: 3px; }
        input, select, textarea { font-family: 'Cairo', sans-serif; }
        .card-hover:hover { transform: translateY(-3px); box-shadow: 0 8px 30px rgba(245,158,11,0.2); }
        .btn-press:active { transform: scale(0.97); }
        @keyframes fadeIn { from { opacity:0; transform: translateY(10px); } to { opacity:1; transform: translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.6;} }
        .animate-in { animation: fadeIn 0.3s ease; }
        .badge { display:inline-flex; align-items:center; padding: 2px 10px; border-radius:20px; font-size:12px; font-weight:700; }
      `}</style>

      <Sidebar tab={tab} setTab={setTab} data={data} />
      <main style={styles.main}>
        <Header tab={tab} setModal={setModal} />
        {tab === "dashboard" && <Dashboard ctx={ctx} />}
        {tab === "plots" && <PlotsPage ctx={ctx} />}
        {tab === "customers" && <CustomersPage ctx={ctx} />}
        {tab === "reservations" && <ReservationsPage ctx={ctx} />}
        {tab === "payments" && <PaymentsPage ctx={ctx} />}
      </main>

      {modal && <Modal ctx={ctx} />}
    </div>
  );
}

// ====== SIDEBAR ======
function Sidebar({ tab, setTab, data }) {
  const stats = {
    plots: data.plots.length,
    customers: data.customers.length,
    reservations: data.reservations.length,
  };
  const navItems = [
    { id: "dashboard", icon: "🏠", label: "لوحة التحكم" },
    { id: "plots", icon: "🌾", label: "الفدادين", count: stats.plots },
    { id: "customers", icon: "👥", label: "العملاء", count: stats.customers },
    { id: "reservations", icon: "📋", label: "الحجوزات", count: stats.reservations },
    { id: "payments", icon: "💰", label: "المدفوعات" },
  ];
  return (
    <aside style={styles.sidebar}>
      <div style={styles.sidebarLogo}>
        <div style={styles.logoIcon}>🌾</div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 900, color: "#f59e0b" }}>إدارة الأراضي</div>
          <div style={{ fontSize: 11, color: "#64748b" }}>نظام الفدادين المتكامل</div>
        </div>
      </div>
      <nav style={{ padding: "12px 0" }}>
        {navItems.map((n) => (
          <button
            key={n.id}
            onClick={() => setTab(n.id)}
            style={{ ...styles.navItem, ...(tab === n.id ? styles.navActive : {}) }}
            className="btn-press"
          >
            <span style={{ fontSize: 20 }}>{n.icon}</span>
            <span style={{ flex: 1, textAlign: "right" }}>{n.label}</span>
            {n.count !== undefined && (
              <span style={styles.navBadge}>{n.count}</span>
            )}
          </button>
        ))}
      </nav>
      <div style={styles.sidebarFooter}>
        <div style={{ fontSize: 11, color: "#475569", textAlign: "center" }}>
          ● البيانات محفوظة محلياً
        </div>
      </div>
    </aside>
  );
}

// ====== HEADER ======
const PAGE_INFO = {
  dashboard: { title: "لوحة التحكم", sub: "نظرة عامة على جميع الفدادين والحجوزات" },
  plots: { title: "الفدادين والقطع", sub: "إدارة الأراضي والتقسيمات" },
  customers: { title: "العملاء", sub: "قاعدة بيانات العملاء" },
  reservations: { title: "الحجوزات", sub: "إدارة حجوزات القطع الأرضية" },
  payments: { title: "المدفوعات", sub: "متابعة الأقساط والمدفوعات" },
};
const ADD_MODALS = {
  plots: "addPlot",
  customers: "addCustomer",
  reservations: "addReservation",
};
function Header({ tab, setModal }) {
  const info = PAGE_INFO[tab];
  return (
    <div style={styles.header}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 900, color: "#f1f5f9" }}>{info.title}</h1>
        <p style={{ fontSize: 13, color: "#64748b", marginTop: 2 }}>{info.sub}</p>
      </div>
      {ADD_MODALS[tab] && (
        <button
          onClick={() => setModal({ type: ADD_MODALS[tab] })}
          style={styles.btnPrimary}
          className="btn-press"
        >
          + إضافة جديد
        </button>
      )}
    </div>
  );
}

// ====== DASHBOARD ======
function Dashboard({ ctx }) {
  const { data } = ctx;
  const totalPlots = data.plots.reduce((s, p) => s + (p.subdivisions?.length || 1), 0);
  const availCount = data.plots.reduce((s, p) => {
    if (!p.subdivisions?.length) return s + (getPlotStatus(p, data) === "available" ? 1 : 0);
    return s + p.subdivisions.filter((sub) => getSubStatus(sub, data) === "available").length;
  }, 0);
  const reservCount = data.reservations.length;
  const totalPaid = data.reservations.reduce((s, r) => s + (r.paidAmount || 0), 0);
  const totalDue = data.reservations.reduce((s, r) => s + (r.totalPrice || 0), 0);

  const cards = [
    { label: "إجمالي القطع", value: totalPlots, icon: "🌾", color: "#22c55e", bg: "#052e16" },
    { label: "قطع متاحة", value: availCount, icon: "✅", color: "#3b82f6", bg: "#0c1a3a" },
    { label: "حجوزات نشطة", value: reservCount, icon: "📋", color: "#f59e0b", bg: "#2d1a00" },
    { label: "إجمالي المحصل", value: formatCurrency(totalPaid), icon: "💰", color: "#a855f7", bg: "#1a0a2e", small: true },
  ];

  const recentReservations = [...data.reservations].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);

  return (
    <div className="animate-in">
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 24 }}>
        {cards.map((c) => (
          <div key={c.label} style={{ ...styles.card, background: c.bg, borderColor: c.color + "40" }} className="card-hover">
            <div style={{ fontSize: 32 }}>{c.icon}</div>
            <div style={{ color: c.color, fontSize: c.small ? 16 : 28, fontWeight: 900, marginTop: 8 }}>{c.value}</div>
            <div style={{ color: "#94a3b8", fontSize: 13, marginTop: 4 }}>{c.label}</div>
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>📊 حالة القطع</h3>
          <PlotStatusChart data={data} />
        </div>
        <div style={styles.card}>
          <h3 style={styles.cardTitle}>⏰ آخر الحجوزات</h3>
          {recentReservations.length === 0 ? (
            <div style={styles.empty}>لا توجد حجوزات بعد</div>
          ) : (
            recentReservations.map((r) => {
              const cust = data.customers.find((c) => c.id === r.customerId);
              const pct = r.totalPrice ? Math.round((r.paidAmount / r.totalPrice) * 100) : 0;
              return (
                <div key={r.id} style={styles.listRow}>
                  <div>
                    <div style={{ fontWeight: 700, color: "#f1f5f9", fontSize: 14 }}>{cust?.name || "—"}</div>
                    <div style={{ color: "#64748b", fontSize: 12 }}>{r.plotName} {r.subName ? `/ ${r.subName}` : ""}</div>
                  </div>
                  <div style={{ textAlign: "left" }}>
                    <div style={{ color: "#f59e0b", fontWeight: 700, fontSize: 13 }}>{pct}%</div>
                    <ProgressBar pct={pct} />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div style={{ ...styles.card, marginTop: 16 }}>
        <h3 style={styles.cardTitle}>🗺️ خريطة الفدادين</h3>
        <PlotMap data={data} />
      </div>
    </div>
  );
}

function PlotStatusChart({ data }) {
  const statuses = { available: 0, reserved: 0, sold: 0, partial: 0 };
  data.plots.forEach((p) => {
    if (p.subdivisions?.length) {
      p.subdivisions.forEach((s) => statuses[getSubStatus(s, data)]++);
    } else {
      statuses[getPlotStatus(p, data)]++;
    }
  });
  const total = Object.values(statuses).reduce((a, b) => a + b, 0) || 1;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 12 }}>
      {Object.entries(statuses).map(([k, v]) => (
        <div key={k} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 12, height: 12, borderRadius: "50%", background: COLORS[k] }} />
          <div style={{ color: "#94a3b8", fontSize: 13, width: 100 }}>{STATUS_LABELS[k]}</div>
          <div style={{ flex: 1, background: "#1e293b", borderRadius: 4, height: 8 }}>
            <div style={{ width: `${(v / total) * 100}%`, background: COLORS[k], height: "100%", borderRadius: 4, transition: "width 0.5s" }} />
          </div>
          <div style={{ color: "#f1f5f9", fontWeight: 700, fontSize: 13, width: 24, textAlign: "left" }}>{v}</div>
        </div>
      ))}
    </div>
  );
}

function PlotMap({ data }) {
  if (!data.plots.length) return <div style={styles.empty}>لم تتم إضافة فدادين بعد</div>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 12 }}>
      {data.plots.map((plot) => {
        if (plot.subdivisions?.length) {
          return (
            <div key={plot.id} style={styles.mapBlock}>
              <div style={styles.mapBlockTitle}>{plot.name}</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {plot.subdivisions.map((sub) => {
                  const st = getSubStatus(sub, data);
                  return (
                    <div key={sub.id} style={{ ...styles.mapSub, background: COLORS[st] + "33", borderColor: COLORS[st], color: COLORS[st] }} title={sub.name + " - " + STATUS_LABELS[st]}>
                      {sub.name}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        }
        const st = getPlotStatus(plot, data);
        return (
          <div key={plot.id} style={{ ...styles.mapSingle, background: COLORS[st] + "22", borderColor: COLORS[st] }}>
            <div style={{ color: COLORS[st], fontWeight: 700 }}>{plot.name}</div>
            <div style={{ fontSize: 11, color: COLORS[st] }}>{STATUS_LABELS[st]}</div>
            <div style={{ fontSize: 11, color: "#64748b" }}>{plot.area} فدان</div>
          </div>
        );
      })}
    </div>
  );
}

// ====== PLOTS PAGE ======
function PlotsPage({ ctx }) {
  const { data, setModal } = ctx;
  return (
    <div className="animate-in">
      {data.plots.length === 0 ? (
        <div style={styles.emptyPage}>
          <div style={{ fontSize: 64 }}>🌾</div>
          <div style={{ color: "#94a3b8", fontSize: 18, marginTop: 12 }}>لم تتم إضافة فدادين بعد</div>
          <button onClick={() => setModal({ type: "addPlot" })} style={{ ...styles.btnPrimary, marginTop: 16 }}>+ أضف فدان جديد</button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
          {data.plots.map((plot) => <PlotCard key={plot.id} plot={plot} ctx={ctx} />)}
        </div>
      )}
    </div>
  );
}

function PlotCard({ plot, ctx }) {
  const { data, setModal } = ctx;
  const [expanded, setExpanded] = useState(false);
  const hasSubdivisions = plot.subdivisions?.length > 0;

  const deletePlot = () => {
    if (!confirm(`هل تريد حذف "${plot.name}"؟`)) return;
    ctx.update("plots", data.plots.filter((p) => p.id !== plot.id));
  };

  return (
    <div style={styles.plotCard} className="card-hover">
      <div style={styles.plotCardHeader}>
        <div>
          <div style={{ fontWeight: 900, fontSize: 18, color: "#f1f5f9" }}>{plot.name}</div>
          <div style={{ color: "#64748b", fontSize: 13 }}>📐 {plot.area} فدان</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => setModal({ type: "addSubdivision", plotId: plot.id })} style={styles.btnSm} title="تقسيم">✂️</button>
          <button onClick={() => setModal({ type: "editPlot", plot })} style={styles.btnSm} title="تعديل">✏️</button>
          <button onClick={deletePlot} style={{ ...styles.btnSm, color: "#ef4444" }} title="حذف">🗑️</button>
        </div>
      </div>

      {plot.location && <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>📍 {plot.location}</div>}

      {hasSubdivisions ? (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <span style={{ color: "#64748b", fontSize: 13 }}>{plot.subdivisions.length} قطعة</span>
            <button onClick={() => setExpanded(!expanded)} style={styles.btnXs}>{expanded ? "▲ إخفاء" : "▼ عرض القطع"}</button>
          </div>
          {expanded && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {plot.subdivisions.map((sub) => <SubCard key={sub.id} sub={sub} plot={plot} ctx={ctx} />)}
            </div>
          )}
          <SubSummaryBar plot={plot} data={data} />
        </>
      ) : (
        <PlotStatusBadge status={getPlotStatus(plot, data)} />
      )}
    </div>
  );
}

function SubSummaryBar({ plot, data }) {
  const statuses = plot.subdivisions.map((s) => getSubStatus(s, data));
  const counts = { available: 0, reserved: 0, sold: 0, partial: 0 };
  statuses.forEach((s) => counts[s]++);
  const total = plot.subdivisions.length;
  return (
    <div style={{ marginTop: 10 }}>
      <div style={{ height: 8, borderRadius: 4, overflow: "hidden", display: "flex" }}>
        {Object.entries(counts).map(([k, v]) => v > 0 && (
          <div key={k} style={{ width: `${(v / total) * 100}%`, background: COLORS[k] }} title={STATUS_LABELS[k] + ": " + v} />
        ))}
      </div>
      <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
        {Object.entries(counts).map(([k, v]) => v > 0 && (
          <span key={k} style={{ fontSize: 11, color: COLORS[k] }}>{STATUS_LABELS[k]}: {v}</span>
        ))}
      </div>
    </div>
  );
}

function SubCard({ sub, plot, ctx }) {
  const { data, setModal } = ctx;
  const st = getSubStatus(sub, data);
  const resv = data.reservations.find((r) => r.subId === sub.id);
  const cust = resv ? data.customers.find((c) => c.id === resv.customerId) : null;

  const deleteSub = () => {
    if (!confirm(`حذف "${sub.name}"؟`)) return;
    const updated = data.plots.map((p) =>
      p.id === plot.id ? { ...p, subdivisions: p.subdivisions.filter((s) => s.id !== sub.id) } : p
    );
    ctx.update("plots", updated);
  };

  return (
    <div style={{ ...styles.subCard, borderColor: COLORS[st] + "60" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <span style={{ fontWeight: 700, color: "#f1f5f9" }}>{sub.name}</span>
          <span style={{ color: "#64748b", fontSize: 12, marginRight: 8 }}>{sub.area} فدان</span>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <PlotStatusBadge status={st} small />
          {st === "available" && (
            <button onClick={() => setModal({ type: "addReservation", plotId: plot.id, subId: sub.id, subName: sub.name, plotName: plot.name })} style={{ ...styles.btnXs, color: "#22c55e" }}>📋 احجز</button>
          )}
          <button onClick={deleteSub} style={{ ...styles.btnXs, color: "#ef4444" }}>🗑️</button>
        </div>
      </div>
      {cust && (
        <div style={{ marginTop: 6, fontSize: 12, color: "#94a3b8" }}>
          👤 {cust.name} — {cust.phone}
          {resv && <span style={{ color: "#f59e0b", marginRight: 8 }}>💰 {formatCurrency(resv.paidAmount)} / {formatCurrency(resv.totalPrice)}</span>}
        </div>
      )}
      {sub.price && <div style={{ fontSize: 12, color: "#a855f7", marginTop: 4 }}>💎 {formatCurrency(sub.price)}</div>}
    </div>
  );
}

// ====== CUSTOMERS PAGE ======
function CustomersPage({ ctx }) {
  const { data, setModal } = ctx;
  const [search, setSearch] = useState("");
  const filtered = data.customers.filter(
    (c) => c.name.includes(search) || c.phone.includes(search)
  );

  return (
    <div className="animate-in">
      <div style={{ marginBottom: 16 }}>
        <input
          placeholder="🔍 بحث بالاسم أو التليفون..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={styles.searchInput}
        />
      </div>
      {filtered.length === 0 ? (
        <div style={styles.emptyPage}>
          <div style={{ fontSize: 64 }}>👥</div>
          <div style={{ color: "#94a3b8", fontSize: 18, marginTop: 12 }}>لا يوجد عملاء</div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16 }}>
          {filtered.map((c) => <CustomerCard key={c.id} customer={c} ctx={ctx} />)}
        </div>
      )}
    </div>
  );
}

function CustomerCard({ customer, ctx }) {
  const { data, setModal } = ctx;
  const reservations = data.reservations.filter((r) => r.customerId === customer.id);
  const totalPaid = reservations.reduce((s, r) => s + (r.paidAmount || 0), 0);
  const totalDue = reservations.reduce((s, r) => s + (r.totalPrice || 0), 0);

  const deleteCustomer = () => {
    if (!confirm(`حذف "${customer.name}"؟`)) return;
    ctx.update("customers", data.customers.filter((c) => c.id !== customer.id));
  };

  return (
    <div style={styles.customerCard} className="card-hover">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={styles.avatar}>{customer.name[0]}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setModal({ type: "editCustomer", customer })} style={styles.btnSm}>✏️</button>
          <button onClick={deleteCustomer} style={{ ...styles.btnSm, color: "#ef4444" }}>🗑️</button>
        </div>
      </div>
      <div style={{ fontWeight: 900, fontSize: 18, color: "#f1f5f9", marginTop: 10 }}>{customer.name}</div>
      <div style={{ color: "#64748b", fontSize: 14, marginTop: 4 }}>📞 {customer.phone}</div>
      {customer.nationalId && <div style={{ color: "#64748b", fontSize: 12, marginTop: 2 }}>🪪 {customer.nationalId}</div>}
      {customer.address && <div style={{ color: "#64748b", fontSize: 12, marginTop: 2 }}>📍 {customer.address}</div>}
      <div style={{ marginTop: 12, padding: "10px 0", borderTop: "1px solid #1e293b" }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span style={{ color: "#64748b", fontSize: 13 }}>الحجوزات:</span>
          <span style={{ color: "#f59e0b", fontWeight: 700 }}>{reservations.length}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}>
          <span style={{ color: "#64748b", fontSize: 13 }}>المدفوع:</span>
          <span style={{ color: "#22c55e", fontWeight: 700, fontSize: 13 }}>{formatCurrency(totalPaid)}</span>
        </div>
        {totalDue > 0 && (
          <div style={{ marginTop: 6 }}>
            <ProgressBar pct={Math.round((totalPaid / totalDue) * 100)} />
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
              {Math.round((totalPaid / totalDue) * 100)}% من {formatCurrency(totalDue)}
            </div>
          </div>
        )}
      </div>
      {reservations.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {reservations.map((r) => (
            <div key={r.id} style={{ fontSize: 12, color: "#94a3b8", background: "#1e293b", borderRadius: 6, padding: "4px 8px" }}>
              🌾 {r.plotName} {r.subName ? `/ ${r.subName}` : ""}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ====== RESERVATIONS PAGE ======
function ReservationsPage({ ctx }) {
  const { data, setModal } = ctx;
  const [filter, setFilter] = useState("all");

  const filtered = data.reservations.filter((r) => {
    if (filter === "all") return true;
    return r.paymentType === filter;
  });

  return (
    <div className="animate-in">
      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {[["all", "الكل"], ["cash", "كاش"], ["installment", "تقسيط"], ["advance", "مقدم"]].map(([v, l]) => (
          <button key={v} onClick={() => setFilter(v)} style={{ ...styles.filterBtn, ...(filter === v ? styles.filterBtnActive : {}) }}>{l}</button>
        ))}
      </div>
      {filtered.length === 0 ? (
        <div style={styles.emptyPage}>
          <div style={{ fontSize: 64 }}>📋</div>
          <div style={{ color: "#94a3b8", fontSize: 18, marginTop: 12 }}>لا توجد حجوزات</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {filtered.map((r) => <ReservationCard key={r.id} reservation={r} ctx={ctx} />)}
        </div>
      )}
    </div>
  );
}

function ReservationCard({ reservation: r, ctx }) {
  const { data, setModal } = ctx;
  const cust = data.customers.find((c) => c.id === r.customerId);
  const pct = r.totalPrice ? Math.round((r.paidAmount / r.totalPrice) * 100) : 0;
  const remaining = (r.totalPrice || 0) - (r.paidAmount || 0);

  const payTypeColors = { cash: "#22c55e", installment: "#8b5cf6", advance: "#f59e0b" };
  const payTypeLabels = { cash: "💵 كاش", installment: "📅 تقسيط", advance: "💳 مقدم + أقساط" };

  const deleteRes = () => {
    if (!confirm("حذف هذا الحجز؟")) return;
    ctx.update("reservations", data.reservations.filter((x) => x.id !== r.id));
  };

  return (
    <div style={{ ...styles.resCard, borderColor: payTypeColors[r.paymentType] + "50" }} className="card-hover">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
        <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
          <div style={{ ...styles.avatar, background: payTypeColors[r.paymentType] + "33", color: payTypeColors[r.paymentType], fontSize: 18 }}>
            {cust?.name?.[0] || "؟"}
          </div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 17, color: "#f1f5f9" }}>{cust?.name || "عميل محذوف"}</div>
            <div style={{ color: "#64748b", fontSize: 13 }}>📞 {cust?.phone}</div>
            <div style={{ color: "#94a3b8", fontSize: 12, marginTop: 2 }}>
              🌾 {r.plotName} {r.subName ? `/ ${r.subName}` : ""}
            </div>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
          <span style={{ ...styles.badge, background: payTypeColors[r.paymentType] + "33", color: payTypeColors[r.paymentType] }}>
            {payTypeLabels[r.paymentType]}
          </span>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={() => setModal({ type: "addPayment", reservation: r })} style={{ ...styles.btnXs, color: "#22c55e" }}>+ دفعة</button>
            <button onClick={() => setModal({ type: "editReservation", reservation: r })} style={styles.btnXs}>✏️</button>
            <button onClick={deleteRes} style={{ ...styles.btnXs, color: "#ef4444" }}>🗑️</button>
          </div>
        </div>
      </div>

      <div style={{ marginTop: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
          <span style={{ color: "#64748b", fontSize: 13 }}>التقدم في السداد</span>
          <span style={{ color: pct === 100 ? "#22c55e" : "#f59e0b", fontWeight: 700 }}>{pct}%</span>
        </div>
        <ProgressBar pct={pct} color={pct === 100 ? "#22c55e" : undefined} />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10, marginTop: 14 }}>
        <InfoBox label="إجمالي السعر" value={formatCurrency(r.totalPrice)} color="#f1f5f9" />
        <InfoBox label="المدفوع" value={formatCurrency(r.paidAmount)} color="#22c55e" />
        <InfoBox label="المتبقي" value={formatCurrency(remaining)} color={remaining > 0 ? "#ef4444" : "#22c55e"} />
      </div>

      {r.paymentType === "installment" && r.installments?.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <div style={{ color: "#64748b", fontSize: 12, marginBottom: 6 }}>📅 جدول الأقساط</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {r.installments.map((inst, i) => (
              <div key={i} style={{ display: "flex", justifyContent: "space-between", padding: "5px 10px", background: inst.paid ? "#052e16" : "#1e293b", borderRadius: 6, fontSize: 13 }}>
                <span style={{ color: inst.paid ? "#22c55e" : "#94a3b8" }}>{inst.paid ? "✅" : "⏳"} قسط {i + 1} — {inst.dueDate}</span>
                <span style={{ color: inst.paid ? "#22c55e" : "#f1f5f9", fontWeight: 700 }}>{formatCurrency(inst.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {r.notes && <div style={{ marginTop: 10, padding: "8px 12px", background: "#1e293b", borderRadius: 8, color: "#94a3b8", fontSize: 13 }}>📝 {r.notes}</div>}
      <div style={{ marginTop: 8, color: "#475569", fontSize: 11 }}>تاريخ الحجز: {r.date}</div>
    </div>
  );
}

// ====== PAYMENTS PAGE ======
function PaymentsPage({ ctx }) {
  const { data } = ctx;
  const all = data.reservations.flatMap((r) => {
    const cust = data.customers.find((c) => c.id === r.customerId);
    return (r.paymentHistory || []).map((p) => ({ ...p, reservation: r, customer: cust }));
  }).sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalThisMonth = all.filter((p) => {
    const d = new Date(p.date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).reduce((s, p) => s + p.amount, 0);

  return (
    <div className="animate-in">
      <div style={{ ...styles.card, marginBottom: 16, background: "#1a0a2e", borderColor: "#a855f750" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ color: "#64748b", fontSize: 13 }}>المحصل هذا الشهر</div>
            <div style={{ color: "#a855f7", fontWeight: 900, fontSize: 24, marginTop: 4 }}>{formatCurrency(totalThisMonth)}</div>
          </div>
          <div style={{ fontSize: 40 }}>💰</div>
        </div>
      </div>
      {all.length === 0 ? (
        <div style={styles.emptyPage}>
          <div style={{ fontSize: 64 }}>💸</div>
          <div style={{ color: "#94a3b8", fontSize: 18, marginTop: 12 }}>لا توجد مدفوعات</div>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {all.map((p, i) => (
            <div key={i} style={{ ...styles.paymentRow, borderColor: "#22c55e40" }}>
              <div style={styles.avatar}>{p.customer?.name?.[0] || "؟"}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: "#f1f5f9" }}>{p.customer?.name}</div>
                <div style={{ color: "#64748b", fontSize: 12 }}>{p.reservation.plotName} {p.reservation.subName ? `/ ${p.reservation.subName}` : ""}</div>
                <div style={{ color: "#475569", fontSize: 11 }}>{p.date} — {p.note || "دفعة"}</div>
              </div>
              <div style={{ color: "#22c55e", fontWeight: 900, fontSize: 18 }}>+{formatCurrency(p.amount)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ====== MODAL ======
function Modal({ ctx }) {
  const { modal, setModal, data, update } = ctx;
  const closeModal = () => setModal(null);

  const renderContent = () => {
    switch (modal.type) {
      case "addPlot": return <PlotForm ctx={ctx} onClose={closeModal} />;
      case "editPlot": return <PlotForm ctx={ctx} onClose={closeModal} plot={modal.plot} />;
      case "addSubdivision": return <SubdivisionForm ctx={ctx} onClose={closeModal} plotId={modal.plotId} />;
      case "addCustomer": return <CustomerForm ctx={ctx} onClose={closeModal} />;
      case "editCustomer": return <CustomerForm ctx={ctx} onClose={closeModal} customer={modal.customer} />;
      case "addReservation": return <ReservationForm ctx={ctx} onClose={closeModal} defaults={modal} />;
      case "editReservation": return <ReservationForm ctx={ctx} onClose={closeModal} reservation={modal.reservation} />;
      case "addPayment": return <PaymentForm ctx={ctx} onClose={closeModal} reservation={modal.reservation} />;
      default: return null;
    }
  };

  return (
    <div style={styles.overlay} onClick={(e) => e.target === e.currentTarget && closeModal()}>
      <div style={styles.modalBox} className="animate-in">
        <button onClick={closeModal} style={styles.modalClose}>✕</button>
        {renderContent()}
      </div>
    </div>
  );
}

// ====== FORMS ======
function PlotForm({ ctx, onClose, plot }) {
  const [form, setForm] = useState({ name: plot?.name || "", area: plot?.area || "", location: plot?.location || "", pricePerFeddan: plot?.pricePerFeddan || "", notes: plot?.notes || "" });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name || !form.area) return alert("الاسم والمساحة مطلوبان");
    if (plot) {
      ctx.update("plots", ctx.data.plots.map((p) => p.id === plot.id ? { ...p, ...form } : p));
    } else {
      ctx.update("plots", [...ctx.data.plots, { id: generateId(), ...form, subdivisions: [] }]);
    }
    onClose();
  };

  return (
    <div>
      <h2 style={styles.modalTitle}>{plot ? "✏️ تعديل الفدان" : "🌾 إضافة فدان جديد"}</h2>
      <FormGrid>
        <FormField label="اسم الفدان *" value={form.name} onChange={(v) => set("name", v)} placeholder="مثال: فدان الشمال" />
        <FormField label="المساحة (فدان) *" value={form.area} onChange={(v) => set("area", v)} type="number" placeholder="مثال: 5" />
        <FormField label="الموقع" value={form.location} onChange={(v) => set("location", v)} placeholder="مثال: مركز أبو حمص" />
        <FormField label="سعر الفدان" value={form.pricePerFeddan} onChange={(v) => set("pricePerFeddan", v)} type="number" placeholder="بالجنيه" />
      </FormGrid>
      <FormField label="ملاحظات" value={form.notes} onChange={(v) => set("notes", v)} textarea />
      <div style={styles.modalActions}>
        <button onClick={save} style={styles.btnPrimary} className="btn-press">💾 حفظ</button>
        <button onClick={onClose} style={styles.btnSecondary} className="btn-press">إلغاء</button>
      </div>
    </div>
  );
}

function SubdivisionForm({ ctx, onClose, plotId }) {
  const [subs, setSubs] = useState([{ name: "", area: "", price: "" }]);
  const addRow = () => setSubs([...subs, { name: "", area: "", price: "" }]);
  const updateRow = (i, k, v) => setSubs(subs.map((s, j) => j === i ? { ...s, [k]: v } : s));
  const removeRow = (i) => setSubs(subs.filter((_, j) => j !== i));

  const save = () => {
    if (subs.some((s) => !s.name || !s.area)) return alert("الاسم والمساحة مطلوبان لكل قطعة");
    const updated = ctx.data.plots.map((p) =>
      p.id === plotId
        ? { ...p, subdivisions: [...(p.subdivisions || []), ...subs.map((s) => ({ id: generateId(), ...s }))] }
        : p
    );
    ctx.update("plots", updated);
    onClose();
  };

  return (
    <div>
      <h2 style={styles.modalTitle}>✂️ تقسيم الفدان</h2>
      {subs.map((s, i) => (
        <div key={i} style={{ ...styles.subRow, marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ color: "#f59e0b", fontWeight: 700 }}>قطعة {i + 1}</span>
            {subs.length > 1 && <button onClick={() => removeRow(i)} style={{ color: "#ef4444", background: "none", border: "none", cursor: "pointer", fontSize: 14 }}>✕ حذف</button>}
          </div>
          <FormGrid cols={3}>
            <FormField label="اسم القطعة *" value={s.name} onChange={(v) => updateRow(i, "name", v)} placeholder="مثال: قطعة أ" />
            <FormField label="المساحة (فدان) *" value={s.area} onChange={(v) => updateRow(i, "area", v)} type="number" />
            <FormField label="السعر" value={s.price} onChange={(v) => updateRow(i, "price", v)} type="number" />
          </FormGrid>
        </div>
      ))}
      <button onClick={addRow} style={{ ...styles.btnSecondary, width: "100%", marginBottom: 16 }}>+ إضافة قطعة أخرى</button>
      <div style={styles.modalActions}>
        <button onClick={save} style={styles.btnPrimary} className="btn-press">💾 حفظ التقسيم</button>
        <button onClick={onClose} style={styles.btnSecondary} className="btn-press">إلغاء</button>
      </div>
    </div>
  );
}

function CustomerForm({ ctx, onClose, customer }) {
  const [form, setForm] = useState({ name: customer?.name || "", phone: customer?.phone || "", nationalId: customer?.nationalId || "", address: customer?.address || "", notes: customer?.notes || "" });
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const save = () => {
    if (!form.name || !form.phone) return alert("الاسم والتليفون مطلوبان");
    if (customer) {
      ctx.update("customers", ctx.data.customers.map((c) => c.id === customer.id ? { ...c, ...form } : c));
    } else {
      ctx.update("customers", [...ctx.data.customers, { id: generateId(), ...form }]);
    }
    onClose();
  };

  return (
    <div>
      <h2 style={styles.modalTitle}>{customer ? "✏️ تعديل بيانات العميل" : "👤 إضافة عميل جديد"}</h2>
      <FormGrid>
        <FormField label="الاسم الكامل *" value={form.name} onChange={(v) => set("name", v)} placeholder="اسم العميل" />
        <FormField label="رقم التليفون *" value={form.phone} onChange={(v) => set("phone", v)} placeholder="01xxxxxxxxx" type="tel" />
        <FormField label="رقم الهوية" value={form.nationalId} onChange={(v) => set("nationalId", v)} placeholder="الرقم القومي" />
        <FormField label="العنوان" value={form.address} onChange={(v) => set("address", v)} placeholder="العنوان التفصيلي" />
      </FormGrid>
      <FormField label="ملاحظات" value={form.notes} onChange={(v) => set("notes", v)} textarea />
      <div style={styles.modalActions}>
        <button onClick={save} style={styles.btnPrimary} className="btn-press">💾 حفظ</button>
        <button onClick={onClose} style={styles.btnSecondary} className="btn-press">إلغاء</button>
      </div>
    </div>
  );
}

function ReservationForm({ ctx, onClose, reservation, defaults }) {
  const { data } = ctx;
  const isEdit = !!reservation;

  const getAvailablePlots = () => {
    const opts = [];
    data.plots.forEach((p) => {
      if (!p.subdivisions?.length) {
        if (getPlotStatus(p, data) === "available" || (isEdit && reservation.plotId === p.id && !reservation.subId))
          opts.push({ value: p.id + "|", label: `🌾 ${p.name} (${p.area} فدان)`, plotId: p.id, subId: null, plotName: p.name, subName: null, price: p.pricePerFeddan });
      } else {
        p.subdivisions.forEach((s) => {
          if (getSubStatus(s, data) === "available" || (isEdit && reservation.subId === s.id))
            opts.push({ value: p.id + "|" + s.id, label: `🌾 ${p.name} / ✂️ ${s.name} (${s.area} ف)`, plotId: p.id, subId: s.id, plotName: p.name, subName: s.name, price: s.price });
        });
      }
    });
    return opts;
  };

  const plotOpts = getAvailablePlots();
  const defaultPlotVal = defaults ? defaults.plotId + "|" + (defaults.subId || "") : (isEdit ? reservation.plotId + "|" + (reservation.subId || "") : "");

  const [form, setForm] = useState({
    plotVal: defaultPlotVal,
    customerId: reservation?.customerId || "",
    paymentType: reservation?.paymentType || "cash",
    totalPrice: reservation?.totalPrice || "",
    paidAmount: reservation?.paidAmount || "",
    advanceAmount: reservation?.advanceAmount || "",
    installmentCount: reservation?.installmentCount || 12,
    installmentAmount: reservation?.installmentAmount || "",
    startDate: reservation?.startDate || new Date().toISOString().split("T")[0],
    notes: reservation?.notes || "",
    date: reservation?.date || new Date().toISOString().split("T")[0],
  });
  const [newCustomerMode, setNewCustomerMode] = useState(false);
  const [newCust, setNewCust] = useState({ name: "", phone: "" });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const installmentAmount = form.totalPrice && form.installmentCount
    ? Math.ceil(((form.totalPrice - (form.advanceAmount || 0)) / form.installmentCount))
    : 0;

  const buildInstallments = () => {
    const arr = [];
    const start = new Date(form.startDate);
    for (let i = 0; i < Number(form.installmentCount); i++) {
      const d = new Date(start);
      d.setMonth(d.getMonth() + i + 1);
      arr.push({ amount: installmentAmount, dueDate: d.toISOString().split("T")[0], paid: false });
    }
    return arr;
  };

  const save = () => {
    let customerId = form.customerId;
    if (newCustomerMode) {
      if (!newCust.name || !newCust.phone) return alert("اسم وتليفون العميل مطلوبان");
      const nc = { id: generateId(), ...newCust };
      ctx.update("customers", [...data.customers, nc]);
      customerId = nc.id;
    }
    if (!customerId) return alert("اختر عميل أو أضف عميل جديد");
    if (!form.plotVal) return alert("اختر القطعة");
    if (!form.totalPrice) return alert("أدخل السعر الإجمالي");

    const sel = plotOpts.find((o) => o.value === form.plotVal) || {};
    const paid = form.paymentType === "cash" ? Number(form.totalPrice) :
      form.paymentType === "advance" ? Number(form.advanceAmount || 0) :
        Number(form.paidAmount || 0);

    const installments = form.paymentType === "installment" || form.paymentType === "advance"
      ? buildInstallments() : [];

    const newRes = {
      id: reservation?.id || generateId(),
      customerId,
      plotId: sel.plotId,
      subId: sel.subId || null,
      plotName: sel.plotName || "",
      subName: sel.subName || null,
      paymentType: form.paymentType,
      totalPrice: Number(form.totalPrice),
      paidAmount: paid,
      advanceAmount: Number(form.advanceAmount || 0),
      installmentCount: Number(form.installmentCount),
      installmentAmount,
      installments,
      startDate: form.startDate,
      notes: form.notes,
      date: form.date,
      paymentHistory: reservation?.paymentHistory || (paid > 0 ? [{ amount: paid, date: form.date, note: form.paymentType === "cash" ? "دفع كامل" : "مقدم" }] : []),
    };

    if (isEdit) {
      ctx.update("reservations", data.reservations.map((r) => r.id === reservation.id ? newRes : r));
    } else {
      ctx.update("reservations", [...data.reservations, newRes]);
    }
    onClose();
  };

  return (
    <div>
      <h2 style={styles.modalTitle}>{isEdit ? "✏️ تعديل الحجز" : "📋 حجز جديد"}</h2>

      <div style={{ marginBottom: 16 }}>
        <label style={styles.label}>القطعة الأرضية</label>
        <select value={form.plotVal} onChange={(e) => set("plotVal", e.target.value)} style={styles.input}>
          <option value="">— اختر القطعة —</option>
          {plotOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </div>

      <div style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <label style={styles.label}>العميل</label>
          <button onClick={() => setNewCustomerMode(!newCustomerMode)} style={{ ...styles.btnXs, color: newCustomerMode ? "#ef4444" : "#22c55e" }}>
            {newCustomerMode ? "✕ إلغاء" : "+ عميل جديد"}
          </button>
        </div>
        {newCustomerMode ? (
          <FormGrid>
            <FormField label="الاسم" value={newCust.name} onChange={(v) => setNewCust((n) => ({ ...n, name: v }))} />
            <FormField label="التليفون" value={newCust.phone} onChange={(v) => setNewCust((n) => ({ ...n, phone: v }))} type="tel" />
          </FormGrid>
        ) : (
          <select value={form.customerId} onChange={(e) => set("customerId", e.target.value)} style={styles.input}>
            <option value="">— اختر العميل —</option>
            {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name} — {c.phone}</option>)}
          </select>
        )}
      </div>

      <FormGrid>
        <FormField label="تاريخ الحجز" value={form.date} onChange={(v) => set("date", v)} type="date" />
        <FormField label="السعر الإجمالي (جنيه)" value={form.totalPrice} onChange={(v) => set("totalPrice", v)} type="number" />
      </FormGrid>

      <div style={{ marginBottom: 16 }}>
        <label style={styles.label}>طريقة الدفع</label>
        <div style={{ display: "flex", gap: 8 }}>
          {[["cash", "💵 كاش", "#22c55e"], ["installment", "📅 تقسيط", "#8b5cf6"], ["advance", "💳 مقدم + أقساط", "#f59e0b"]].map(([v, l, c]) => (
            <button key={v} onClick={() => set("paymentType", v)} style={{ ...styles.payBtn, ...(form.paymentType === v ? { background: c + "33", borderColor: c, color: c } : {}) }}>
              {l}
            </button>
          ))}
        </div>
      </div>

      {form.paymentType === "advance" && (
        <FormGrid>
          <FormField label="المقدم (جنيه)" value={form.advanceAmount} onChange={(v) => set("advanceAmount", v)} type="number" />
          <FormField label="عدد الأقساط" value={form.installmentCount} onChange={(v) => set("installmentCount", v)} type="number" />
          <FormField label="تاريخ بداية الأقساط" value={form.startDate} onChange={(v) => set("startDate", v)} type="date" />
        </FormGrid>
      )}
      {form.paymentType === "installment" && (
        <FormGrid>
          <FormField label="عدد الأقساط" value={form.installmentCount} onChange={(v) => set("installmentCount", v)} type="number" />
          <FormField label="تاريخ أول قسط" value={form.startDate} onChange={(v) => set("startDate", v)} type="date" />
        </FormGrid>
      )}

      {(form.paymentType === "installment" || form.paymentType === "advance") && form.totalPrice && (
        <div style={{ padding: "10px 14px", background: "#1e293b", borderRadius: 8, marginBottom: 16, display: "flex", gap: 16 }}>
          <div><span style={{ color: "#64748b", fontSize: 12 }}>قيمة كل قسط</span><div style={{ color: "#8b5cf6", fontWeight: 900 }}>{formatCurrency(installmentAmount)}</div></div>
          <div><span style={{ color: "#64748b", fontSize: 12 }}>عدد الأقساط</span><div style={{ color: "#f59e0b", fontWeight: 900 }}>{form.installmentCount}</div></div>
          {form.paymentType === "advance" && <div><span style={{ color: "#64748b", fontSize: 12 }}>المقدم</span><div style={{ color: "#22c55e", fontWeight: 900 }}>{formatCurrency(form.advanceAmount)}</div></div>}
        </div>
      )}

      <FormField label="ملاحظات" value={form.notes} onChange={(v) => set("notes", v)} textarea />

      <div style={styles.modalActions}>
        <button onClick={save} style={styles.btnPrimary} className="btn-press">💾 {isEdit ? "تحديث" : "تأكيد الحجز"}</button>
        <button onClick={onClose} style={styles.btnSecondary} className="btn-press">إلغاء</button>
      </div>
    </div>
  );
}

function PaymentForm({ ctx, onClose, reservation }) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [instIndex, setInstIndex] = useState(null);

  const save = () => {
    if (!amount) return alert("أدخل المبلغ");
    const updated = ctx.data.reservations.map((r) => {
      if (r.id !== reservation.id) return r;
      const newHistory = [...(r.paymentHistory || []), { amount: Number(amount), date, note }];
      const newPaid = r.paidAmount + Number(amount);
      let newInst = r.installments;
      if (instIndex !== null && newInst) {
        newInst = newInst.map((inst, i) => i === instIndex ? { ...inst, paid: true } : inst);
      }
      return { ...r, paidAmount: newPaid, paymentHistory: newHistory, installments: newInst };
    });
    ctx.update("reservations", updated);
    onClose();
  };

  const unpaidInst = reservation.installments?.filter((i) => !i.paid) || [];

  return (
    <div>
      <h2 style={styles.modalTitle}>💰 إضافة دفعة</h2>
      <div style={{ padding: "12px 14px", background: "#1e293b", borderRadius: 8, marginBottom: 16 }}>
        <div style={{ color: "#64748b", fontSize: 13 }}>المتبقي: <span style={{ color: "#ef4444", fontWeight: 700 }}>{formatCurrency(reservation.totalPrice - reservation.paidAmount)}</span></div>
      </div>
      <FormField label="المبلغ (جنيه)" value={amount} onChange={setAmount} type="number" />
      <FormField label="تاريخ الدفع" value={date} onChange={setDate} type="date" />
      <FormField label="ملاحظة" value={note} onChange={setNote} placeholder="مثال: قسط شهر يناير" />
      {unpaidInst.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <label style={styles.label}>تحديد القسط (اختياري)</label>
          <select value={instIndex ?? ""} onChange={(e) => setInstIndex(e.target.value !== "" ? Number(e.target.value) : null)} style={styles.input}>
            <option value="">— لا يخص قسط معين —</option>
            {reservation.installments.map((inst, i) => !inst.paid && (
              <option key={i} value={i}>قسط {i + 1} — {inst.dueDate} — {formatCurrency(inst.amount)}</option>
            ))}
          </select>
        </div>
      )}
      <div style={styles.modalActions}>
        <button onClick={save} style={styles.btnPrimary} className="btn-press">💾 تسجيل الدفعة</button>
        <button onClick={onClose} style={styles.btnSecondary} className="btn-press">إلغاء</button>
      </div>
    </div>
  );
}

// ====== HELPERS ======
function getPlotStatus(plot, data) {
  const res = data.reservations.find((r) => r.plotId === plot.id && !r.subId);
  if (!res) return "available";
  if (res.paidAmount >= res.totalPrice) return "sold";
  if (res.paidAmount > 0) return "partial";
  return "reserved";
}

function getSubStatus(sub, data) {
  const res = data.reservations.find((r) => r.subId === sub.id);
  if (!res) return "available";
  if (res.paidAmount >= res.totalPrice) return "sold";
  if (res.paidAmount > 0) return "partial";
  return "reserved";
}

function PlotStatusBadge({ status, small }) {
  return (
    <span style={{ ...styles.badge, background: COLORS[status] + "22", color: COLORS[status], fontSize: small ? 11 : 13 }}>
      ● {STATUS_LABELS[status]}
    </span>
  );
}

function ProgressBar({ pct, color = "#f59e0b" }) {
  return (
    <div style={{ height: 6, background: "#1e293b", borderRadius: 3, overflow: "hidden" }}>
      <div style={{ width: `${Math.min(pct, 100)}%`, background: color, height: "100%", borderRadius: 3, transition: "width 0.3s" }} />
    </div>
  );
}

function InfoBox({ label, value, color }) {
  return (
    <div style={{ background: "#0f172a", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
      <div style={{ color: "#64748b", fontSize: 11 }}>{label}</div>
      <div style={{ color, fontWeight: 700, fontSize: 13, marginTop: 2 }}>{value}</div>
    </div>
  );
}

function FormGrid({ children, cols = 2 }) {
  return <div style={{ display: "grid", gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 12, marginBottom: 12 }}>{children}</div>;
}

function FormField({ label, value, onChange, type = "text", placeholder, textarea }) {
  return (
    <div>
      {label && <label style={styles.label}>{label}</label>}
      {textarea
        ? <textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={{ ...styles.input, height: 80, resize: "vertical" }} />
        : <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} style={styles.input} />
      }
    </div>
  );
}

// ====== STYLES ======
const styles = {
  root: { display: "flex", minHeight: "100vh", background: "#0a0f1a", fontFamily: "'Cairo', sans-serif", color: "#f1f5f9" },
  sidebar: { width: 240, background: "#0d1321", borderLeft: "1px solid #1e293b", display: "flex", flexDirection: "column", position: "sticky", top: 0, height: "100vh" },
  sidebarLogo: { display: "flex", gap: 12, alignItems: "center", padding: "20px 16px", borderBottom: "1px solid #1e293b" },
  logoIcon: { fontSize: 32, background: "#f59e0b22", borderRadius: 10, width: 48, height: 48, display: "flex", alignItems: "center", justifyContent: "center" },
  navItem: { display: "flex", alignItems: "center", gap: 10, width: "100%", padding: "12px 16px", background: "none", border: "none", cursor: "pointer", color: "#64748b", fontSize: 14, fontWeight: 600, transition: "all 0.2s", fontFamily: "'Cairo', sans-serif", textAlign: "right" },
  navActive: { background: "#f59e0b15", color: "#f59e0b", borderRight: "3px solid #f59e0b" },
  navBadge: { background: "#1e293b", color: "#94a3b8", fontSize: 11, padding: "2px 7px", borderRadius: 10, fontWeight: 700 },
  sidebarFooter: { marginTop: "auto", padding: "16px", borderTop: "1px solid #1e293b" },
  main: { flex: 1, padding: 24, overflowY: "auto", maxHeight: "100vh" },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 },
  card: { background: "#0d1321", border: "1px solid #1e293b", borderRadius: 16, padding: 20, transition: "all 0.2s" },
  cardTitle: { fontSize: 15, fontWeight: 700, color: "#94a3b8", marginBottom: 4 },
  plotCard: { background: "#0d1321", border: "1px solid #1e293b", borderRadius: 16, padding: 18, transition: "all 0.2s" },
  plotCardHeader: { display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 },
  customerCard: { background: "#0d1321", border: "1px solid #1e293b", borderRadius: 16, padding: 18, transition: "all 0.2s" },
  resCard: { background: "#0d1321", border: "1px solid #1e293b", borderRadius: 16, padding: 18, transition: "all 0.2s" },
  paymentRow: { display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", background: "#0d1321", borderRadius: 12, border: "1px solid #1e293b" },
  subCard: { background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 10, padding: 12 },
  subRow: { background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 10, padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: "50%", background: "#f59e0b33", color: "#f59e0b", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 900, flexShrink: 0 },
  mapBlock: { background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 10, padding: 12 },
  mapBlockTitle: { color: "#94a3b8", fontSize: 12, fontWeight: 700, marginBottom: 8 },
  mapSub: { border: "1px solid", borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 700 },
  mapSingle: { border: "1px solid", borderRadius: 10, padding: "12px 16px", minWidth: 120, textAlign: "center" },
  listRow: { display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", borderBottom: "1px solid #1e293b" },
  empty: { color: "#475569", fontSize: 13, textAlign: "center", padding: "20px 0" },
  emptyPage: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "80px 0" },
  btnPrimary: { background: "linear-gradient(135deg,#f59e0b,#d97706)", color: "#0a0f1a", fontWeight: 900, fontSize: 14, padding: "10px 20px", borderRadius: 10, border: "none", cursor: "pointer", fontFamily: "'Cairo', sans-serif" },
  btnSecondary: { background: "#1e293b", color: "#94a3b8", fontWeight: 700, fontSize: 14, padding: "10px 20px", borderRadius: 10, border: "1px solid #334155", cursor: "pointer", fontFamily: "'Cairo', sans-serif" },
  btnSm: { background: "#1e293b", border: "1px solid #334155", color: "#94a3b8", borderRadius: 8, cursor: "pointer", fontSize: 14, padding: "5px 8px" },
  btnXs: { background: "none", border: "1px solid #334155", color: "#64748b", borderRadius: 6, cursor: "pointer", fontSize: 12, padding: "3px 8px", fontFamily: "'Cairo', sans-serif" },
  filterBtn: { background: "#1e293b", border: "1px solid #334155", color: "#64748b", borderRadius: 8, cursor: "pointer", fontSize: 13, padding: "7px 14px", fontFamily: "'Cairo', sans-serif", fontWeight: 600 },
  filterBtnActive: { background: "#f59e0b22", borderColor: "#f59e0b", color: "#f59e0b" },
  payBtn: { flex: 1, background: "#1e293b", border: "1px solid #334155", color: "#64748b", borderRadius: 8, cursor: "pointer", fontSize: 13, padding: "8px 4px", fontFamily: "'Cairo', sans-serif", fontWeight: 700, transition: "all 0.2s" },
  searchInput: { width: "100%", background: "#0d1321", border: "1px solid #1e293b", borderRadius: 10, color: "#f1f5f9", padding: "10px 16px", fontSize: 14, outline: "none", fontFamily: "'Cairo', sans-serif" },
  overlay: { position: "fixed", inset: 0, background: "#00000088", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, backdropFilter: "blur(4px)" },
  modalBox: { background: "#0d1321", border: "1px solid #1e293b", borderRadius: 20, padding: 28, width: "min(94vw, 560px)", maxHeight: "88vh", overflowY: "auto", position: "relative" },
  modalTitle: { fontSize: 20, fontWeight: 900, color: "#f59e0b", marginBottom: 20 },
  modalClose: { position: "absolute", top: 16, left: 16, background: "#1e293b", border: "none", color: "#64748b", width: 30, height: 30, borderRadius: "50%", cursor: "pointer", fontSize: 14 },
  modalActions: { display: "flex", gap: 10, marginTop: 20 },
  label: { display: "block", color: "#64748b", fontSize: 12, fontWeight: 700, marginBottom: 5 },
  input: { width: "100%", background: "#0a0f1a", border: "1px solid #1e293b", borderRadius: 8, color: "#f1f5f9", padding: "9px 12px", fontSize: 14, outline: "none", fontFamily: "'Cairo', sans-serif" },
};
