import { useState, useMemo, useEffect, createContext, useContext } from "react";
import { Search, MapPin, Building2, ExternalLink, Filter, X, ChevronDown, Users, Mic, Rocket, Globe, ArrowRight, Tag, Briefcase, Lightbulb, Lock, DollarSign } from "lucide-react";
import INITIATIVES from "../data/initiatives.json";

export const InitiativesContext = createContext([]);
export const NavigateContext = createContext(null);


const PROVINCES = [...new Set(INITIATIVES.map(i => i.province).filter(Boolean))].sort((a, b) => {
  if (a === "Nationwide") return 1;
  if (b === "Nationwide") return -1;
  return a.localeCompare(b);
});

const getCity = (initiative) => initiative.city || "";

const CITIES = [...new Set(INITIATIVES.map(i => i.city).filter(Boolean))].sort((a, b) => {
  if (a === "The Netherlands") return 1;
  if (b === "The Netherlands") return -1;
  return a.localeCompare(b);
});
const ALL_INDUSTRIES = [...new Set(INITIATIVES.flatMap(i => i.industries).filter(Boolean))].sort();
// An initiative can legitimately be two things at once — Yes!Delft is both
// an accelerator and an incubator — so both types count for filters,
// counts and search.
export const typesOf = (i) => [i.type, i.secondaryType].filter(Boolean);
export const isType = (i, t) => typesOf(i).includes(t);

const TYPES = [...new Set(INITIATIVES.flatMap(typesOf))].sort();
const FORMATS = [...new Set(INITIATIVES.map(i => i.format).filter(Boolean))].sort();
const ACCESS_OPTIONS = ["Open to all", "Application required"];
const COST_OPTIONS = ["Free", "Paid"];

// ─── TYPE ICONS & COLORS ────────────────────────────────────────────────────
const TYPE_CONFIG = {
  "Accelerator":         { icon: Rocket,    color: "#f97316", bg: "#ffedd5" },
  "Incubator":           { icon: Lightbulb, color: "#8b5cf6", bg: "#ede9fe" },
  "Campus / Coworking":  { icon: Building2, color: "#06b6d4", bg: "#cffafe" },
  "Community / Network": { icon: Users,     color: "#3b82f6", bg: "#dbeafe" },
  "Support Program":     { icon: Briefcase, color: "#f59e0b", bg: "#fef3c7" },
  "Event":               { icon: Mic,       color: "#ef4444", bg: "#fee2e2" },
};

// ─── INDUSTRY TAGS (curated per initiative id) ───────────────────────────────
const INDUSTRY_TAGS = {
  1:   ["Circular Economy"],
  2:   ["HealthTech"],
  3:   ["Maritime"],
  4:   ["Mobility"],
  7:   ["Circular Economy"],
  8:   ["Social Impact"],
  9:   ["AgriTech"],
  11:  ["BioTech"],
  12:  ["BioTech", "HealthTech"],
  13:  ["Life Sciences"],
  14:  ["Space & Aerospace"],
  16:  ["Drones & UAV"],
  17:  ["Sustainability"],
  19:  ["Space & Aerospace"],
  21:  ["BioTech"],
  24:  ["Maritime"],
  27:  ["Sustainability"],
  29:  ["Quantum"],
  30:  ["Immersive Tech"],
  32:  ["Social Impact", "Sustainability"],
  36:  ["BioTech", "HealthTech"],
  37:  ["AgriTech"],
  38:  ["Maritime", "CleanTech"],
  40:  ["Maritime"],
  41:  ["Robotics"],
  42:  ["Life Sciences"],
  43:  ["Space & Aerospace"],
  49:  ["AgriTech"],
  50:  ["Cybersecurity"],
  52:  ["Maritime"],
  53:  ["HealthTech", "MedTech"],
  54:  ["AgriTech"],
  55:  ["Sustainability"],
  56:  ["Food & Nutrition"],
  57:  ["Quantum"],
  59:  ["Immersive Tech"],
  62:  ["Energy"],
  63:  ["Social Impact"],
  64:  ["Social Impact"],
  67:  ["AgriTech"],
  69:  ["AI"],
  70:  ["Cybersecurity"],
  73:  ["CleanTech"],
  74:  ["HealthTech"],
  75:  ["AgriTech"],
  76:  ["Space & Aerospace"],
  77:  ["Maritime"],
  78:  ["Maritime"],
  79:  ["MedTech"],
  80:  ["Energy"],
  85:  ["Drones & UAV"],
  89:  ["Cybersecurity"],
  90:  ["Space & Aerospace"],
  92:  ["Quantum"],
  93:  ["BioTech"],
  94:  ["Energy"],
  97:  ["BioTech"],
  98:  ["Food & Nutrition"],
  99:  ["Circular Economy"],
  100: ["Circular Economy"],
  101: ["Circular Economy"],
  102: ["Circular Economy"],
  106: ["Space & Aerospace"],
  112: ["Circular Economy"],
  114: ["Energy"],
  115: ["HealthTech"],
  117: ["Energy"],
  124: ["HealthTech"],
  141: ["AgriTech"],
  147: ["Space & Aerospace"],
  148: ["Space & Aerospace"],
  152: ["Robotics"],
  161: ["Energy"],
};

// ─── COMPONENTS ──────────────────────────────────────────────────────────────

function FilterDropdown({ icon: Icon, options, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ position: "relative" }}>
      <button
        onClick={() => setOpen(!open)}
        style={{
          display: "flex", alignItems: "center", gap: 8, padding: "10px 16px",
          background: value ? "#f0f4ff" : "white", border: value ? "2px solid #4f6df5" : "2px solid #e2e8f0",
          borderRadius: 12, cursor: "pointer", fontSize: 14, color: "#1e293b",
          fontWeight: value ? 600 : 400, minWidth: 150, justifyContent: "space-between",
          transition: "all 0.15s ease",
        }}
      >
        <span style={{ display: "flex", alignItems: "center", gap: 6, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          <Icon size={16} style={{ color: "#64748b", flexShrink: 0 }} />
          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{value || placeholder}</span>
        </span>
        <ChevronDown size={14} style={{ color: "#94a3b8", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </button>
      {open && (
        <>
          <div style={{ position: "fixed", inset: 0, zIndex: 40 }} onClick={() => setOpen(false)} />
          <div style={{
            position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 50,
            background: "white", border: "1px solid #e2e8f0", borderRadius: 12,
            boxShadow: "0 10px 40px rgba(0,0,0,0.12)", minWidth: 220, maxHeight: 320,
            overflowY: "auto", padding: 4,
          }}>
            {value && (
              <button onClick={() => { onChange(""); setOpen(false); }} style={{
                display: "flex", alignItems: "center", gap: 6, width: "100%", padding: "8px 12px",
                background: "none", border: "none", cursor: "pointer", fontSize: 13,
                color: "#ef4444", borderRadius: 8, fontWeight: 500,
              }}>
                <X size={14} /> Clear filter
              </button>
            )}
            {options.map(opt => (
              <button key={opt} onClick={() => { onChange(opt); setOpen(false); }} style={{
                display: "block", width: "100%", padding: "8px 12px", background: opt === value ? "#f0f4ff" : "none",
                border: "none", cursor: "pointer", fontSize: 13, color: "#1e293b", textAlign: "left",
                borderRadius: 8, fontWeight: opt === value ? 600 : 400,
              }}
                onMouseEnter={e => { if (opt !== value) e.target.style.background = "#f8fafc"; }}
                onMouseLeave={e => { if (opt !== value) e.target.style.background = "none"; }}
              >
                {opt}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ClaimEditModal({ initiative, onClose }) {
  const [form, setForm] = useState({
    kind: "edit",
    initiative_id: String(initiative.id),
    initiative_name: initiative.name || "",
    url: initiative.url || "",
    type: initiative.type || "",
    secondary_type: initiative.secondaryType || "",
    organization: initiative.organization || "",
    city: initiative.city || "",
    province: initiative.province || "",
    description: initiative.description || "",
    relationship: "",
    notes: "",
    submitter_name: "",
    submitter_email: "",
    website_url: "",
  });
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setState("sending"); setError("");
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setState("sent");
    } catch (err) {
      setError(err.message || "Something went wrong."); setState("error");
    }
  };

  const label = { display: "block", fontSize: 12.5, fontWeight: 600, color: "#334155", marginBottom: 5 };
  const input = {
    width: "100%", padding: "9px 11px", fontSize: 14, fontFamily: "inherit",
    color: "#0f172a", background: "#fff", border: "1px solid #d7dde6",
    borderRadius: 8, boxSizing: "border-box",
  };
  const field = { marginBottom: 14 };
  const row = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 };

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, background: "rgba(15,23,42,0.55)",
        display: "flex", alignItems: "flex-start", justifyContent: "center",
        padding: "40px 16px", zIndex: 1000, overflowY: "auto",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "white", borderRadius: 16, maxWidth: 560, width: "100%",
          padding: "28px 28px 32px", position: "relative",
          boxShadow: "0 20px 60px rgba(0,0,0,0.25)",
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            position: "absolute", top: 16, right: 16, background: "none",
            border: "none", cursor: "pointer", color: "#94a3b8", padding: 4, lineHeight: 0,
          }}
        >
          <X size={20} />
        </button>

        {state === "sent" ? (
          <div style={{ padding: "8px 0" }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0f172a", margin: "0 0 10px" }}>
              Thanks — that's in the queue
            </h2>
            <p style={{ fontSize: 14.5, color: "#475569", lineHeight: 1.7, margin: "0 0 20px" }}>
              We review corrections weekly and will update the listing for {initiative.name}.
            </p>
            <button onClick={onClose} style={{ ...input, width: "auto", cursor: "pointer", fontWeight: 600, background: "#f6f8fb" }}>
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={submit}>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0f172a", margin: "0 0 6px", paddingRight: 28 }}>
              Claim or correct this listing
            </h2>
            <p style={{ fontSize: 14, color: "#64748b", lineHeight: 1.6, margin: "0 0 20px" }}>
              Everything below is what we currently show for <strong>{initiative.name}</strong>.
              Change whatever is wrong or out of date.
            </p>

            <div style={field}>
              <label style={label} htmlFor="ce_name">Name</label>
              <input id="ce_name" style={input} value={form.initiative_name} onChange={set("initiative_name")} required maxLength={200} />
            </div>

            <div style={field}>
              <label style={label} htmlFor="ce_url">Website</label>
              <input id="ce_url" style={input} value={form.url} onChange={set("url")} maxLength={300} />
            </div>

            <div style={row}>
              <div style={field}>
                <label style={label} htmlFor="ce_type">Type</label>
                <select id="ce_type" style={input} value={form.type} onChange={set("type")}>
                  <option value="">—</option>
                  {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div style={field}>
                <label style={label} htmlFor="ce_type2">Also a…</label>
                <select id="ce_type2" style={input} value={form.secondary_type} onChange={set("secondary_type")}>
                  <option value="">Nothing else</option>
                  {TYPES.filter((t) => t !== form.type).map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>

            <div style={field}>
              <label style={label} htmlFor="ce_org">Run by</label>
              <input id="ce_org" style={input} value={form.organization} onChange={set("organization")} maxLength={200} />
            </div>

            <div style={row}>
              <div style={field}>
                <label style={label} htmlFor="ce_city">City</label>
                <input id="ce_city" style={input} value={form.city} onChange={set("city")} maxLength={100} />
              </div>
              <div style={field}>
                <label style={label} htmlFor="ce_prov">Province</label>
                <select id="ce_prov" style={input} value={form.province} onChange={set("province")}>
                  <option value="">—</option>
                  {PROVINCES.map((pr) => <option key={pr} value={pr}>{pr}</option>)}
                </select>
              </div>
            </div>

            <div style={field}>
              <label style={label} htmlFor="ce_desc">Description</label>
              <textarea id="ce_desc" style={{ ...input, minHeight: 80, resize: "vertical" }}
                        value={form.description} onChange={set("description")} maxLength={600}
                        placeholder="One or two sentences on what this offers founders." />
            </div>

            <div style={{ height: 1, background: "#e8ecf2", margin: "20px 0" }} />

            <div style={field}>
              <label style={label} htmlFor="ce_rel">Your connection to it</label>
              <select id="ce_rel" style={input} value={form.relationship} onChange={set("relationship")} required>
                <option value="">Choose one…</option>
                <option value="I run or work for this initiative">I run or work for this initiative</option>
                <option value="I have taken part in it">I have taken part in it</option>
                <option value="I just spotted something wrong">I just spotted something wrong</option>
              </select>
            </div>

            <div style={row}>
              <div style={field}>
                <label style={label} htmlFor="ce_sname">Your name *</label>
                <input id="ce_sname" style={input} value={form.submitter_name} onChange={set("submitter_name")} required maxLength={120} />
              </div>
              <div style={field}>
                <label style={label} htmlFor="ce_semail">Your email *</label>
                <input id="ce_semail" style={input} type="email" value={form.submitter_email} onChange={set("submitter_email")} required maxLength={200} />
              </div>
            </div>

            <div style={{ position: "absolute", left: "-9999px" }} aria-hidden="true">
              <label htmlFor="ce_hp">Leave this blank</label>
              <input id="ce_hp" tabIndex={-1} autoComplete="off" value={form.website_url} onChange={set("website_url")} />
            </div>

            {error && <p style={{ fontSize: 13.5, color: "#b42318", margin: "0 0 14px" }}>{error}</p>}

            <button type="submit" disabled={state === "sending"}
              style={{
                padding: "11px 24px", fontSize: 15, fontWeight: 600, fontFamily: "inherit",
                color: "#fff", background: state === "sending" ? "#94a3b8" : "#4f6df5",
                border: "none", borderRadius: 10,
                cursor: state === "sending" ? "default" : "pointer",
              }}>
              {state === "sending" ? "Sending…" : "Send correction"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function InitiativeCard({ initiative }) {
  const config = TYPE_CONFIG[initiative.type] || { icon: Globe, color: "#64748b", bg: "#f1f5f9" };
  const TypeIcon = config.icon;
  const accessColor = initiative.access === "Open to all" ? "#10b981" : "#f59e0b";
  const accessBg = initiative.access === "Open to all" ? "#d1fae5" : "#fef3c7";
  const industryTags = INDUSTRY_TAGS[initiative.id] || initiative.industries || [];
  const [editing, setEditing] = useState(false);
  const navigate = useContext(NavigateContext);

  const inner = (
    <div style={{
      background: "white", borderRadius: 16, padding: 0, overflow: "hidden",
      border: "1px solid #e8ecf2", height: "100%",
      boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
      transition: "all 0.2s ease", cursor: initiative.url ? "pointer" : "default",
      display: "flex", flexDirection: "column",
    }}
      onMouseEnter={e => { if (initiative.url) { e.currentTarget.style.boxShadow = "0 8px 30px rgba(0,0,0,0.08)"; e.currentTarget.style.transform = "translateY(-2px)"; } }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.04)"; e.currentTarget.style.transform = "none"; }}
    >
      <div style={{ padding: "20px 24px 16px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 12, gap: 8 }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 5, padding: "4px 10px",
              background: config.bg, color: config.color, borderRadius: 20,
              fontSize: 12, fontWeight: 600, letterSpacing: "0.01em",
            }}>
              <TypeIcon size={13} /> {initiative.type}
            </span>
            {initiative.secondaryType && (
              <span style={{
                display: "inline-flex", alignItems: "center", padding: "4px 8px",
                background: "#f1f5f9", color: "#64748b", borderRadius: 20,
                fontSize: 11, fontWeight: 500,
              }}>
                {initiative.secondaryType}
              </span>
            )}
          </div>
          <span style={{
            fontSize: 11, color: accessColor, background: accessBg, padding: "3px 8px",
            borderRadius: 6, fontWeight: 600, whiteSpace: "nowrap", flexShrink: 0,
          }}>
            {initiative.access === "Open to all" ? "✓ Open to all" : "Application required"}
          </span>
        </div>
        <h3 style={{ fontSize: 17, fontWeight: 700, color: "#0f172a", margin: "0 0 4px", lineHeight: 1.3 }}>
          {initiative.name}
        </h3>
        {initiative.organization && (
          <p style={{ fontSize: 12.5, color: "#94a3b8", margin: "0 0 4px", fontWeight: 500 }}>
            {initiative.organization}
          </p>
        )}
        {getCity(initiative) && (
          <p style={{ fontSize: 12, color: "#94a3b8", margin: "0 0 8px", display: "flex", alignItems: "center", gap: 3 }}>
            <MapPin size={11} style={{ flexShrink: 0 }} /> {getCity(initiative)}
          </p>
        )}
        {industryTags.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 8 }}>
            {industryTags.map(tag => (
              <span key={tag} style={{
                fontSize: 11, fontWeight: 500, padding: "2px 8px",
                background: "#f1f5f9", color: "#475569", borderRadius: 6,
              }}>{tag}</span>
            ))}
          </div>
        )}
        {(initiative.description || initiative.notes) ? (
          <p style={{ fontSize: 13.5, color: "#475569", lineHeight: 1.6, margin: 0, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
            {initiative.description || initiative.notes}
          </p>
        ) : null}
      </div>
      <div style={{ padding: "0 24px 16px", marginTop: "auto" }}>
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          paddingTop: 12, borderTop: "1px solid #f1f5f9",
        }}>
          {initiative.type === "Community / Network" && (
            <span style={{ fontSize: 13, fontWeight: 600, color: initiative.cost === "Free" ? "#10b981" : "#64748b" }}>
              {initiative.cost}
            </span>
          )}
          {initiative.url && <ExternalLink size={14} style={{ color: "#94a3b8" }} />}
        </div>
        <button
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setEditing(true); }}
          style={{
            marginTop: 10, background: "none", border: "none", padding: 0,
            fontSize: 12, fontFamily: "inherit", color: "#94a3b8",
            cursor: "pointer", textDecoration: "underline", textUnderlineOffset: 2,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "#4f6df5")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "#94a3b8")}
        >
          Claim or correct this listing
        </button>
      </div>
    </div>
  );

  const modal = editing ? <ClaimEditModal initiative={initiative} onClose={() => setEditing(false)} /> : null;
  const href = `/initiative/${slugify(initiative.name)}`;

  return (
    <>
      <a
        href={href}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
          e.preventDefault();
          if (navigate) navigate("initiative", null, initiative);
        }}
        style={{ textDecoration: "none", color: "inherit", display: "block", height: "100%" }}
      >
        {inner}
      </a>
      {modal}
    </>
  );
}

function StatCard({ label, value, icon: Icon, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "white", borderRadius: 14, padding: "20px 24px", border: "1px solid #e8ecf2",
        display: "flex", alignItems: "center", gap: 16,
        cursor: onClick ? "pointer" : "default",
        transition: "all 0.15s ease",
      }}
      onMouseEnter={e => { if (onClick) { e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)"; e.currentTarget.style.borderColor = "#4f6df5"; } }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.borderColor = "#e8ecf2"; }}
    >
      <div style={{
        width: 44, height: 44, borderRadius: 12, background: "#f0f4ff",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}>
        <Icon size={20} style={{ color: "#4f6df5" }} />
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "#0f172a" }}>{value}</div>
        <div style={{ fontSize: 13, color: "#64748b" }}>{label}</div>
      </div>
    </div>
  );
}

export const slugify = (name) =>
  (name || "")
    .toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function InitiativeDetailPage({ initiative, onNavigate }) {
  const config = TYPE_CONFIG[initiative.type] || { icon: Globe, color: "#64748b", bg: "#f1f5f9" };
  const TypeIcon = config.icon;
  const [editing, setEditing] = useState(false);
  const all = useContext(InitiativesContext);

  const related = all
    .filter((i) => i.id !== initiative.id && (i.city === initiative.city || typesOf(i).some((t) => isType(initiative, t))))
    .slice(0, 3);

  const facts = [
    ["Type", initiative.secondaryType ? `${initiative.type} · ${initiative.secondaryType}` : initiative.type],
    ["Run by", initiative.organization],
    ["Where", [initiative.city, initiative.province].filter(Boolean).join(", ")],
    ["Access", initiative.access],
    ["Cost", initiative.cost],
    ["Format", initiative.format],
    ["Runs", initiative.frequency],
  ].filter(([, v]) => v);

  return (
    <div style={{ maxWidth: 760, margin: "0 auto", padding: "32px 24px 80px" }}>
      <button
        onClick={() => onNavigate("directory")}
        style={{
          background: "none", border: "none", padding: 0, marginBottom: 24,
          fontSize: 14, fontFamily: "inherit", color: "#64748b", cursor: "pointer",
          display: "inline-flex", alignItems: "center", gap: 6,
        }}
      >
        ← Back to the directory
      </button>

      <span style={{
        display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px",
        background: config.bg, color: config.color, borderRadius: 20,
        fontSize: 12.5, fontWeight: 600, marginBottom: 14,
      }}>
        <TypeIcon size={14} /> {initiative.type}
      </span>

      <h1 style={{ fontSize: "clamp(26px, 4vw, 34px)", fontWeight: 800, color: "#0f172a", margin: "0 0 8px", lineHeight: 1.2 }}>
        {initiative.name}
      </h1>
      {initiative.organization && (
        <p style={{ fontSize: 15, color: "#94a3b8", margin: "0 0 20px" }}>{initiative.organization}</p>
      )}

      {initiative.description && (
        <p style={{ fontSize: 17, color: "#334155", lineHeight: 1.75, margin: "0 0 28px" }}>
          {initiative.description}
        </p>
      )}

      {initiative.url && (
        <a href={initiative.url} target="_blank" rel="noopener noreferrer"
           style={{
             display: "inline-flex", alignItems: "center", gap: 8, padding: "12px 24px",
             background: "#4f6df5", color: "white", borderRadius: 10,
             fontSize: 15, fontWeight: 600, textDecoration: "none", marginBottom: 32,
           }}>
          Visit website <ExternalLink size={16} />
        </a>
      )}

      <div style={{ background: "white", border: "1px solid #e8ecf2", borderRadius: 14, overflow: "hidden", marginBottom: 32 }}>
        {facts.map(([k, v], i) => (
          <div key={k} style={{
            display: "grid", gridTemplateColumns: "140px 1fr", gap: 16,
            padding: "13px 20px", fontSize: 14.5,
            borderTop: i === 0 ? "none" : "1px solid #f1f5f9",
          }}>
            <span style={{ color: "#94a3b8", fontWeight: 500 }}>{k}</span>
            <span style={{ color: "#0f172a" }}>{v}</span>
          </div>
        ))}
      </div>

      {initiative.industries && initiative.industries.length > 0 && (
        <div style={{ marginBottom: 32 }}>
          <h2 style={{ fontSize: 14, fontWeight: 600, color: "#64748b", margin: "0 0 10px" }}>Focus areas</h2>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {initiative.industries.map((t) => (
              <span key={t} style={{
                fontSize: 13, fontWeight: 500, padding: "4px 11px",
                background: "#f1f5f9", color: "#475569", borderRadius: 7,
              }}>{t}</span>
            ))}
          </div>
        </div>
      )}

      <div style={{ borderTop: "1px solid #e8ecf2", paddingTop: 20, marginBottom: 36 }}>
        <p style={{ fontSize: 14, color: "#64748b", margin: "0 0 10px", lineHeight: 1.6 }}>
          Is something here wrong or out of date?
        </p>
        <button
          onClick={() => setEditing(true)}
          style={{
            padding: "9px 18px", background: "#f6f8fb", border: "1px solid #e2e8f0",
            borderRadius: 9, fontSize: 14, fontFamily: "inherit", fontWeight: 600,
            color: "#334155", cursor: "pointer",
          }}
        >
          Claim or correct this listing
        </button>
      </div>

      {related.length > 0 && (
        <div>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: "#0f172a", margin: "0 0 14px" }}>Related initiatives</h2>
          <div style={{ display: "grid", gap: 10 }}>
            {related.map((r) => (
              <button
                key={r.id}
                onClick={() => onNavigate("initiative", null, r)}
                style={{
                  textAlign: "left", background: "white", border: "1px solid #e8ecf2",
                  borderRadius: 11, padding: "14px 18px", cursor: "pointer", fontFamily: "inherit",
                }}
              >
                <div style={{ fontSize: 15, fontWeight: 600, color: "#0f172a" }}>{r.name}</div>
                <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 2 }}>
                  {[r.type, r.city].filter(Boolean).join(" · ")}
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {editing && <ClaimEditModal initiative={initiative} onClose={() => setEditing(false)} />}
    </div>
  );
}

// ─── PAGES ───────────────────────────────────────────────────────────────────

function HomePage({ onNavigate }) {
  const initiatives = useContext(InitiativesContext);
  return (
    <div>
      <div style={{
        background: "linear-gradient(135deg, #1e293b 0%, #334155 50%, #1e3a5f 100%)",
        padding: "80px 24px 60px", textAlign: "center", position: "relative", overflow: "hidden",
      }}>
        <div style={{ position: "absolute", top: -100, right: -100, width: 400, height: 400, borderRadius: "50%", background: "rgba(79,109,245,0.08)" }} />
        <div style={{ position: "absolute", bottom: -80, left: -80, width: 300, height: 300, borderRadius: "50%", background: "rgba(245,158,11,0.06)" }} />
        <div style={{ position: "relative", maxWidth: 700, margin: "0 auto" }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 14px",
            background: "rgba(79,109,245,0.15)", borderRadius: 20, marginBottom: 20,
            fontSize: 13, color: "#93b4fd", fontWeight: 500,
          }}>
            <span style={{ fontSize: 10 }}>🇳🇱</span> The Netherlands Founder Ecosystem
          </div>
          <h1 style={{
            fontSize: "clamp(32px, 5vw, 48px)", fontWeight: 800, color: "white",
            margin: "0 0 16px", lineHeight: 1.15, letterSpacing: "-0.02em",
          }}>
            Find your founder<br />community
          </h1>
          <p style={{
            fontSize: 18, color: "#94a3b8", margin: "0 0 32px", lineHeight: 1.6, maxWidth: 520, marginLeft: "auto", marginRight: "auto",
          }}>
            Discover {initiatives.length} accelerators, incubators, campuses, communities, programs, and events across the Netherlands.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "center" }}>
            <button
              onClick={() => onNavigate("directory")}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "14px 32px", background: "#4f6df5", color: "white",
                border: "none", borderRadius: 12, fontSize: 16, fontWeight: 600,
                cursor: "pointer", transition: "all 0.15s ease",
              }}
              onMouseEnter={e => e.currentTarget.style.background = "#3b5de7"}
              onMouseLeave={e => e.currentTarget.style.background = "#4f6df5"}
            >
              Browse all initiatives <ArrowRight size={18} />
            </button>
            <button
              onClick={() => onNavigate("submit")}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                padding: "14px 28px", background: "transparent", color: "#cbd5e1",
                border: "1px solid rgba(203,213,225,0.35)", borderRadius: 12,
                fontSize: 16, fontWeight: 600, cursor: "pointer", transition: "all 0.15s ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.07)"; e.currentTarget.style.color = "white"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#cbd5e1"; }}
            >
              Add an initiative
            </button>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: "-30px auto 0", padding: "0 24px", position: "relative", zIndex: 10 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
          <StatCard label="Initiatives" value={initiatives.length} icon={Rocket} onClick={() => onNavigate("directory")} />
          <StatCard label="Locations" value={initiatives.filter(i => isType(i, "Campus / Coworking")).length} icon={Building2} onClick={() => onNavigate("directory", { type: "Campus / Coworking" })} />
          <StatCard label="Events" value={initiatives.filter(i => isType(i, "Event")).length} icon={Mic} onClick={() => onNavigate("directory", { type: "Event" })} />
          <StatCard label="Communities" value={initiatives.filter(i => isType(i, "Community / Network")).length} icon={Users} onClick={() => onNavigate("directory", { type: "Community / Network" })} />
        </div>
      </div>

      <div style={{ maxWidth: 960, margin: "48px auto", padding: "0 24px" }}>
        <h2 style={{ fontSize: 24, fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>Browse by type</h2>
        <p style={{ fontSize: 15, color: "#64748b", marginBottom: 24 }}>Find the right format for how you like to connect.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
          {Object.entries(TYPE_CONFIG).map(([type, cfg]) => {
            const Icon = cfg.icon;
            const count = initiatives.filter(i => isType(i, type)).length;
            if (count === 0) return null;
            return (
              <button
                key={type}
                onClick={() => onNavigate("directory", { type })}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  padding: "20px 12px", background: "white", border: "1px solid #e8ecf2",
                  borderRadius: 14, cursor: "pointer", transition: "all 0.15s ease",
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = cfg.color; e.currentTarget.style.transform = "translateY(-2px)"; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = "#e8ecf2"; e.currentTarget.style.transform = "none"; }}
              >
                <div style={{
                  width: 40, height: 40, borderRadius: 10, background: cfg.bg,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  <Icon size={18} style={{ color: cfg.color }} />
                </div>
                <span style={{ fontSize: 13, fontWeight: 600, color: "#0f172a", textAlign: "center" }}>{type}</span>
                <span style={{ fontSize: 12, color: "#94a3b8" }}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {PROVINCES.length > 0 && (
        <div style={{ maxWidth: 960, margin: "48px auto 64px", padding: "0 24px" }}>
          <h2 style={{ fontSize: 24, fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>By province</h2>
          <p style={{ fontSize: 15, color: "#64748b", marginBottom: 24 }}>See what's happening near you.</p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {PROVINCES.map(p => {
              const count = initiatives.filter(i => i.province === p).length;
              return (
                <button
                  key={p}
                  onClick={() => onNavigate("directory", { province: p })}
                  style={{
                    padding: "8px 16px", background: "white", border: "1px solid #e2e8f0",
                    borderRadius: 10, cursor: "pointer", fontSize: 13.5, color: "#334155",
                    fontWeight: 500, display: "flex", alignItems: "center", gap: 6,
                    transition: "all 0.15s ease",
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = "#f0f4ff"; e.currentTarget.style.borderColor = "#4f6df5"; }}
                  onMouseLeave={e => { e.currentTarget.style.background = "white"; e.currentTarget.style.borderColor = "#e2e8f0"; }}
                >
                  {p === "Nationwide" ? `🇳🇱 ${p}` : p}
                  <span style={{
                    background: "#f1f5f9", padding: "1px 7px", borderRadius: 10,
                    fontSize: 11, fontWeight: 600, color: "#64748b",
                  }}>{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div style={{ maxWidth: 960, margin: "0 auto 72px", padding: "0 24px" }}>
        <div style={{
          background: "linear-gradient(135deg, #f0f4ff 0%, #eef2ff 100%)",
          border: "1px solid #dbe3fe", borderRadius: 18,
          padding: "36px 32px", textAlign: "center",
        }}>
          <h2 style={{ fontSize: 22, fontWeight: 700, color: "#0f172a", margin: "0 0 10px" }}>
            We're just getting started
          </h2>
          <p style={{
            fontSize: 15.5, color: "#475569", lineHeight: 1.7,
            margin: "0 auto 24px", maxWidth: 560,
          }}>
            This directory is nowhere near complete. Coverage is strongest around Zuid-Holland
            and thin everywhere else, and new initiatives appear faster than any one person can
            track them. If you run one, or know one that's missing, add it — that's how this
            becomes a map founders can actually rely on.
          </p>
          <button
            onClick={() => onNavigate("submit")}
            style={{
              display: "inline-flex", alignItems: "center", gap: 8,
              padding: "13px 30px", background: "#4f6df5", color: "white",
              border: "none", borderRadius: 12, fontSize: 15.5, fontWeight: 600,
              cursor: "pointer", transition: "all 0.15s ease",
            }}
            onMouseEnter={e => e.currentTarget.style.background = "#3b5de7"}
            onMouseLeave={e => e.currentTarget.style.background = "#4f6df5"}
          >
            Add an initiative <ArrowRight size={17} />
          </button>
          <p style={{ fontSize: 13, color: "#94a3b8", margin: "16px 0 0" }}>
            Takes a minute. We review submissions weekly.
          </p>
        </div>
      </div>
    </div>
  );
}

function DirectoryPage({ initialFilters }) {
  const initiatives = useContext(InitiativesContext);
  const [search, setSearch] = useState("");
  const [province, setProvince] = useState(initialFilters?.province || "");
  const [city, setCity] = useState(initialFilters?.city || "");
  const [industry, setIndustry] = useState(initialFilters?.industry || "");
  const [type, setType] = useState(initialFilters?.type || "");
  const [format, setFormat] = useState(initialFilters?.format || "");
  const [access, setAccess] = useState(initialFilters?.access || "");
  const [cost, setCost] = useState(initialFilters?.cost || "");

  const filteredCities = useMemo(() => CITIES, []);

  const filtered = useMemo(() => {
    return initiatives.filter(i => {
      if (search) {
        const s = search.toLowerCase();
        if (
          !i.name.toLowerCase().includes(s) &&
          !i.organization.toLowerCase().includes(s) &&
          !i.notes.toLowerCase().includes(s) &&
          !typesOf(i).some(t => t.toLowerCase().includes(s)) &&
          !(i.city && i.city.toLowerCase().includes(s))
        ) return false;
      }
      if (province && i.province !== province) return false;
      if (city && getCity(i) !== city) return false;
      if (industry && !i.industries.includes(industry)) return false;
      if (type && !isType(i, type)) return false;
      if (format && i.format !== format) return false;
      if (access && i.access !== access) return false;
      if (cost && i.cost !== cost) return false;
      return true;
    });
  }, [search, province, city, industry, type, format, access, cost]);

  const activeFilters = [province, city, industry, type, format, access, cost].filter(Boolean).length;
  const clearAll = () => { setProvince(""); setCity(""); setIndustry(""); setType(""); setFormat(""); setAccess(""); setCost(""); setSearch(""); };

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "32px 24px 64px" }}>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "#0f172a", margin: "0 0 4px" }}>Directory</h1>
        <p style={{ fontSize: 15, color: "#64748b", margin: "0 0 20px" }}>
          {filtered.length} initiative{filtered.length !== 1 ? "s" : ""} found
          {activeFilters > 0 && <span> — <button onClick={clearAll} style={{ color: "#4f6df5", background: "none", border: "none", cursor: "pointer", fontWeight: 600, fontSize: 14 }}>Clear all filters</button></span>}
        </p>
        <div style={{
          display: "flex", alignItems: "center", gap: 10, padding: "10px 16px",
          background: "white", border: "2px solid #e2e8f0", borderRadius: 14,
          maxWidth: 500, transition: "border-color 0.15s",
        }}>
          <Search size={18} style={{ color: "#94a3b8" }} />
          <input
            type="text" placeholder="Search by name or organization..."
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ border: "none", outline: "none", width: "100%", fontSize: 14, color: "#1e293b", background: "transparent" }}
          />
          {search && <button onClick={() => setSearch("")} style={{ background: "none", border: "none", cursor: "pointer", padding: 2 }}><X size={16} style={{ color: "#94a3b8" }} /></button>}
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 32, alignItems: "center" }}>
        <Filter size={16} style={{ color: "#94a3b8" }} />
        <FilterDropdown icon={Users} options={TYPES} value={type} onChange={setType} placeholder="Type" />
        <FilterDropdown icon={Lock} options={ACCESS_OPTIONS} value={access} onChange={setAccess} placeholder="Access" />
        <FilterDropdown icon={DollarSign} options={COST_OPTIONS} value={cost} onChange={setCost} placeholder="Cost" />
        {PROVINCES.length > 0 && <FilterDropdown icon={MapPin} options={PROVINCES} value={province} onChange={setProvince} placeholder="Province" />}
        <FilterDropdown icon={MapPin} options={filteredCities} value={city} onChange={setCity} placeholder="Location" />
        {ALL_INDUSTRIES.length > 0 && <FilterDropdown icon={Tag} options={ALL_INDUSTRIES} value={industry} onChange={setIndustry} placeholder="Industry" />}
        {FORMATS.length > 0 && <FilterDropdown icon={Globe} options={FORMATS} value={format} onChange={setFormat} placeholder="Format" />}
      </div>

      {filtered.length > 0 ? (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 20 }}>
          {filtered.map(i => <InitiativeCard key={i.id} initiative={i} />)}
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "80px 24px" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
          <h3 style={{ fontSize: 20, fontWeight: 600, color: "#334155", margin: "0 0 8px" }}>No initiatives found</h3>
          <p style={{ fontSize: 15, color: "#64748b", margin: "0 0 20px" }}>Try adjusting your filters or search terms.</p>
          <button onClick={clearAll} style={{
            padding: "10px 24px", background: "#4f6df5", color: "white",
            border: "none", borderRadius: 10, fontSize: 14, fontWeight: 600, cursor: "pointer",
          }}>
            Clear all filters
          </button>
        </div>
      )}
    </div>
  );
}

function AboutPage({ onNavigate }) {
  return (
    <div style={{ maxWidth: 680, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontSize: 32, fontWeight: 700, color: "#0f172a", marginBottom: 8 }}>About Founders Lift</h1>
      <p style={{ fontSize: 16, color: "#475569", lineHeight: 1.7, marginBottom: 24 }}>
        The Dutch startup ecosystem is thriving, but finding the right community, event, or program can be overwhelming. Founders Lift brings together every founder initiative in the Netherlands into one searchable directory.
      </p>
      <h2 style={{ fontSize: 22, fontWeight: 600, color: "#0f172a", marginBottom: 8 }}>What we include</h2>
      <p style={{ fontSize: 15, color: "#475569", lineHeight: 1.7, marginBottom: 24 }}>
        We list accelerators, incubators, campuses, communities, support programs, and events — from Groningen to Maastricht and everywhere in between. Whether you're a first-time founder or a serial entrepreneur, there's something here for you.
      </p>
      <h2 style={{ fontSize: 22, fontWeight: 600, color: "#0f172a", marginBottom: 8 }}>How the data works</h2>
      <p style={{ fontSize: 15, color: "#475569", lineHeight: 1.7, marginBottom: 24 }}>
        All initiatives are manually curated and verified against organization websites. Data is sourced from the official regional startup ecosystem databases across the Netherlands.
      </p>
      <h2 style={{ fontSize: 22, fontWeight: 600, color: "#0f172a", marginBottom: 8 }}>Submit an initiative</h2>
      <p style={{ fontSize: 15, color: "#475569", lineHeight: 1.7, marginBottom: 32 }}>
        Know of a founder initiative that should be on this list? We review every submission and add approved initiatives weekly.
      </p>
      <button
        onClick={() => onNavigate("submit")}
        style={{
          display: "inline-flex", alignItems: "center", gap: 8,
          padding: "14px 28px", background: "#4f6df5", color: "white",
          border: "none", borderRadius: 12, fontSize: 15, fontWeight: 600, cursor: "pointer",
        }}
      >
        Submit an initiative <ArrowRight size={16} />
      </button>
    </div>
  );
}

function SubmitPage() {
  const EMPTY = {
    initiative_name: "", url: "", type: "", secondary_type: "",
    organization: "", city: "", province: "", notes: "",
    submitter_name: "", submitter_email: "", website_url: "",
  };
  const [form, setForm] = useState(EMPTY);
  const [state, setState] = useState("idle"); // idle | sending | sent | error
  const [error, setError] = useState("");

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      setState("sent");
      setForm(EMPTY);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setState("error");
    }
  };

  const label = { display: "block", fontSize: 13, fontWeight: 600, color: "#334155", marginBottom: 6 };
  const input = {
    width: "100%", padding: "10px 12px", fontSize: 14, fontFamily: "inherit",
    color: "#0f172a", background: "#fff", border: "1px solid #d7dde6",
    borderRadius: 8, boxSizing: "border-box",
  };
  const field = { marginBottom: 18 };
  const row = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 };

  if (state === "sent") {
    return (
      <div style={{ maxWidth: 700, margin: "0 auto", padding: "48px 24px 80px" }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, color: "#0f172a", marginBottom: 12 }}>Thanks — got it</h1>
        <p style={{ fontSize: 15, color: "#475569", lineHeight: 1.7, marginBottom: 24 }}>
          Your submission is in the queue. We review new initiatives weekly, and it will appear
          in the directory once it has been checked.
        </p>
        <button
          onClick={() => setState("idle")}
          style={{ ...input, width: "auto", cursor: "pointer", fontWeight: 600, background: "#f6f8fb" }}
        >
          Submit another
        </button>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 700, margin: "0 auto", padding: "48px 24px 80px" }}>
      <h1 style={{ fontSize: 28, fontWeight: 700, color: "#0f172a", marginBottom: 4 }}>Submit an initiative</h1>
      <p style={{ fontSize: 15, color: "#475569", lineHeight: 1.7, marginBottom: 32 }}>
        Know of a founder initiative that should be in the directory? Tell us about it below.
        We review submissions weekly.
      </p>

      <form onSubmit={submit}>
        <div style={field}>
          <label style={label} htmlFor="initiative_name">Name of the initiative *</label>
          <input id="initiative_name" style={input} value={form.initiative_name}
                 onChange={set("initiative_name")} required maxLength={200} />
        </div>

        <div style={field}>
          <label style={label} htmlFor="url">Website *</label>
          <input id="url" style={input} type="url" placeholder="https://" value={form.url}
                 onChange={set("url")} required maxLength={300} />
        </div>

        <div style={row}>
          <div style={field}>
            <label style={label} htmlFor="type">Type *</label>
            <select id="type" style={input} value={form.type} onChange={set("type")} required>
              <option value="">Choose one…</option>
              {TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div style={field}>
            <label style={label} htmlFor="secondary_type">Also a…</label>
            <select id="secondary_type" style={input} value={form.secondary_type} onChange={set("secondary_type")}>
              <option value="">Nothing else</option>
              {TYPES.filter((t) => t !== form.type).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div style={row}>
          <div style={field}>
            <label style={label} htmlFor="organization">Run by</label>
            <input id="organization" style={input} value={form.organization}
                   onChange={set("organization")} maxLength={200} />
          </div>
          <div />
        </div>

        <div style={row}>
          <div style={field}>
            <label style={label} htmlFor="city">City</label>
            <input id="city" style={input} value={form.city} onChange={set("city")} maxLength={100} />
          </div>
          <div style={field}>
            <label style={label} htmlFor="province">Province</label>
            <select id="province" style={input} value={form.province} onChange={set("province")}>
              <option value="">Choose one…</option>
              {PROVINCES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>

        <div style={field}>
          <label style={label} htmlFor="notes">What does it offer founders?</label>
          <textarea id="notes" style={{ ...input, minHeight: 90, resize: "vertical" }}
                    value={form.notes} onChange={set("notes")} maxLength={1000} />
        </div>

        <div style={{ height: 1, background: "#e8ecf2", margin: "28px 0" }} />

        <div style={row}>
          <div style={field}>
            <label style={label} htmlFor="submitter_name">Your name *</label>
            <input id="submitter_name" style={input} value={form.submitter_name}
                   onChange={set("submitter_name")} required maxLength={120} />
          </div>
          <div style={field}>
            <label style={label} htmlFor="submitter_email">Your email *</label>
            <input id="submitter_email" style={input} type="email" value={form.submitter_email}
                   onChange={set("submitter_email")} required maxLength={200} />
          </div>
        </div>

        {/* Honeypot — hidden from people, catches bots. */}
        <div style={{ position: "absolute", left: "-9999px" }} aria-hidden="true">
          <label htmlFor="website_url">Leave this blank</label>
          <input id="website_url" tabIndex={-1} autoComplete="off"
                 value={form.website_url} onChange={set("website_url")} />
        </div>

        {error && (
          <p style={{ fontSize: 14, color: "#b42318", marginBottom: 16 }}>{error}</p>
        )}

        <button type="submit" disabled={state === "sending"}
                style={{
                  padding: "12px 24px", fontSize: 15, fontWeight: 600, fontFamily: "inherit",
                  color: "#fff", background: state === "sending" ? "#94a3b8" : "#4f6df5",
                  border: "none", borderRadius: 8,
                  cursor: state === "sending" ? "default" : "pointer",
                }}>
          {state === "sending" ? "Sending…" : "Submit initiative"}
        </button>
      </form>
    </div>
  );
}

// ─── MAIN APP ────────────────────────────────────────────────────────────────

const PATHS = { home: "/", directory: "/directory", about: "/about", submit: "/submit" };

function routeFromPath(pathname) {
  const path = (pathname || "/").replace(/\/+$/, "") || "/";
  const match = path.match(/^\/initiative\/(.+)$/);
  if (match) {
    const found = INITIATIVES.find((i) => slugify(i.name) === match[1]);
    if (found) return { page: "initiative", initiative: found };
    return { page: "directory", initiative: null };
  }
  const entry = Object.entries(PATHS).find(([, v]) => v === path);
  return { page: entry ? entry[0] : "home", initiative: null };
}

export default function App() {
  const initial = typeof window !== "undefined"
    ? routeFromPath(window.location.pathname)
    : { page: "home", initiative: null };

  const [page, setPage] = useState(initial.page);
  const [current, setCurrent] = useState(initial.initiative);
  const [directoryFilters, setDirectoryFilters] = useState({});
  const initiatives = INITIATIVES;

  const pathFor = (p, initiative) =>
    p === "initiative" && initiative ? `/initiative/${slugify(initiative.name)}` : PATHS[p] || "/";

  // Keep the document head in step with the route, so a shared link and the
  // browser tab say what the page is rather than always the site name.
  useEffect(() => {
    const site = "Founders Lift";
    const titles = {
      home: `${site} — Find Your Founder Community in the Netherlands`,
      directory: `Directory — ${site}`,
      about: `About — ${site}`,
      submit: `Submit an initiative — ${site}`,
    };
    document.title = page === "initiative" && current
      ? `${current.name} — ${site}`
      : titles[page] || titles.home;

    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) canonical.setAttribute("href", `https://founderslift.nl${pathFor(page, current)}`);
  }, [page, current]);

  useEffect(() => {
    const onPop = () => {
      const r = routeFromPath(window.location.pathname);
      setPage(r.page);
      setCurrent(r.initiative);
      setDirectoryFilters({});
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = (p, filters, initiative) => {
    setPage(p);
    setCurrent(initiative || null);
    if (filters) setDirectoryFilters(filters);
    else setDirectoryFilters({});
    const next = pathFor(p, initiative);
    if (window.location.pathname !== next) window.history.pushState({}, "", next);
    window.scrollTo(0, 0);
  };

  const navLinkStyle = (active) => ({
    background: "none", border: "none", cursor: "pointer",
    fontSize: 14, fontWeight: active ? 600 : 400,
    color: active ? "#4f6df5" : "#64748b",
    padding: "8px 4px",
    borderBottom: active ? "2px solid #4f6df5" : "2px solid transparent",
    transition: "all 0.15s",
  });

  return (
    <InitiativesContext.Provider value={initiatives}>
    <NavigateContext.Provider value={navigate}>
    <div style={{ minHeight: "100vh", background: "#f8fafc", fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      <nav style={{
        background: "white", borderBottom: "1px solid #e8ecf2", padding: "0 24px",
        position: "sticky", top: 0, zIndex: 100,
      }}>
        <div style={{
          maxWidth: 1080, margin: "0 auto", display: "flex", alignItems: "center",
          justifyContent: "space-between", height: 56,
        }}>
          <button onClick={() => navigate("home")} style={{
            background: "none", border: "none", cursor: "pointer",
            fontSize: 17, fontWeight: 700, color: "#0f172a", letterSpacing: "-0.01em",
            display: "flex", alignItems: "center", gap: 6,
          }}>
            <span style={{ fontSize: 13 }}>🇳🇱</span> Founders Lift Founders
          </button>
          <div style={{ display: "flex", gap: 24 }}>
            <button onClick={() => navigate("home")} style={navLinkStyle(page === "home")}>Home</button>
            <button onClick={() => navigate("directory")} style={navLinkStyle(page === "directory")}>Directory</button>
            <button onClick={() => navigate("about")} style={navLinkStyle(page === "about")}>About</button>
            <button onClick={() => navigate("submit")} style={navLinkStyle(page === "submit")}>Submit</button>
          </div>
        </div>
      </nav>

      {page === "initiative" && current && <InitiativeDetailPage initiative={current} onNavigate={navigate} />}
      {page === "home" && <HomePage onNavigate={navigate} />}
      {page === "directory" && <DirectoryPage key={JSON.stringify(directoryFilters)} initialFilters={directoryFilters} />}
      {page === "about" && <AboutPage onNavigate={navigate} />}
      {page === "submit" && <SubmitPage />}

      <footer style={{ background: "#1e293b", padding: "40px 24px", textAlign: "center" }}>
        <p style={{ fontSize: 14, color: "#94a3b8", margin: "0 0 8px" }}>
          Founders Lift — Connecting Dutch founders
        </p>
        <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>
          {initiatives.length} initiatives and counting. Data sourced from public ecosystem databases and organization websites.
        </p>
      </footer>
    </div>
    </NavigateContext.Provider>
    </InitiativesContext.Provider>
  );
}
