import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  NavLink,
  Link,
  useNavigate,
  useLocation,
  Navigate,
} from "react-router-dom";
import {
  LayoutDashboard,
  History,
  GitCompareArrows,
  Settings,
  Plus,
  FlaskConical,
  PanelLeft,
  HardDrive,
  Trash2,
  Cpu,
  X,
  LoaderCircle,
  Minus,
  Maximize2,
  Trophy,
} from "lucide-react";
import { motion } from "motion/react";
import { Dashboard, Records } from "./dashboard";
import { Form } from "./form";
import { Report, Compare } from "./report";
import { empty, type Problem } from "./model";
import { demo } from "./demo";
import { Context, type Audit } from "./common";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "./style.css";
import "./mac.css";
const pages = [
  ["/", "Dashboard", LayoutDashboard],
  ["/history", "Audit History", History],
  ["/compare", "Compare Audits", GitCompareArrows],
  ["/settings", "Settings", Settings],
] as const;
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
}
function App() {
  const [sidebar, setSidebar] = useState<"full" | "compact" | "closed">("full");
  const [expanded, setExpanded] = useState(false);
  const nav = useNavigate(),
    { pathname } = useLocation();
  const [history, save] = useState<Audit[]>(() => read("audits", [])),
    [settings, update] = useState(() =>
      read("prefs", { budget: 100, code: false, local: false }),
    );
  const [bundle, setBundle] = useState(false);
  const [ready, connect] = useState(false),
    [message, toast] = useState(""),
    [busy, wait] = useState(""),
    [open, toggle] = useState(false),
    [dialog, show] = useState("");
  const [draft, edit] = useState<{
    p: Problem;
    previous?: string;
    key: number;
  }>({ p: empty, key: 0 });
  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((r) => {
        connect(r.ai);
        setBundle(!!r.bundle);
      })
      .catch(() => toast("Audit service unavailable"));
  }, []);
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => toast(""), 4000);
      return () => clearTimeout(t);
    }
  }, [message]);
  useEffect(() => {
    toggle(false);
    show("");
    window.scrollTo(0, 0);
    document.querySelector(".shell")?.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    try {
      localStorage.setItem("prefs", JSON.stringify(settings));
    } catch {
      toast("Preferences could not be saved");
    }
  }, [settings]);
  useEffect(() => {
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        show("");
        toggle(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const online = ready && !settings.local;
  function load(p = empty, previous?: string) {
    toggle(false);
    window.scrollTo(0, 0);
    document.querySelector(".shell")?.scrollTo(0, 0);
    edit({ p, previous, key: Date.now() });
    nav("/new");
    show("");
  }
  function persist(list: Audit[], storeCode = settings.code) {
    save(list);
    try {
      localStorage.setItem(
        "audits",
        JSON.stringify(
          list.map((a) =>
            storeCode
              ? a
              : {
                  ...a,
                  omitted: a.omitted || !!a.p.code,
                  p: { ...a.p, code: "" },
                },
          ),
        ),
      );
    } catch {
      toast("Storage full. Latest changes are in memory only.");
    }
  }
  async function run(p: Problem, previous?: string, retry?: string) {
    show("");
    wait(
      online
        ? "Running local checks and requesting Gemini review"
        : "Running mathematical and rule-based checks",
    );
    try {
      const r = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problem: p,
          budget: settings.budget,
          ai: online,
        }),
        signal: AbortSignal.timeout(70000),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      if (online && !data.ai && !data.error) {
        connect(false);
        data.error =
          "Gemini is no longer configured. Local checks are preserved.";
      }
      const id = retry || crypto.randomUUID();
      persist([
        { ...data, id, p, previous, date: new Date().toISOString() },
        ...history.filter((a) => a.id !== id),
      ]);
      nav("/report/" + id);
    } catch (e: any) {
      toast(
        e.message?.startsWith("Problem") || e.message?.startsWith("Too many")
          ? e.message
          : "Audit failed. Check the service connection and try again.",
      );
    } finally {
      wait("");
    }
  }
  const title =
    pages.find((x) => x[0] === pathname)?.[1] ??
    (pathname === "/new" ? "New Audit" : "Audit Report");
  const mode = settings.local
    ? "Local analysis · AI disabled in Settings"
    : online
      ? "Gemini configured"
      : "Local Analysis Mode — AI review unavailable";
  return (
    <Context.Provider value={{ history, toast, load, run, online }}>
      <div className={`desktop ${sidebar} ${expanded ? "expanded" : ""}`}>
        {open && <div className="shade mobile" onClick={() => toggle(false)} />}
        <aside className={open ? "open" : ""}>
          <div className="traffic">
            <button
              title="Hide sidebar"
              aria-label="Hide sidebar"
              onClick={() => setSidebar("closed")}
            >
              <X />
            </button>
            <button
              title="Compact sidebar"
              aria-label="Compact sidebar"
              aria-pressed={sidebar === "compact"}
              onClick={() =>
                setSidebar(sidebar === "compact" ? "full" : "compact")
              }
            >
              <Minus />
            </button>
            <button
              title={expanded ? "Restore window" : "Expand window"}
              aria-label="Expand window"
              aria-pressed={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              <Maximize2 />
            </button>
          </div>
          <Link
            to="/"
            className="brand"
            aria-label="AlgoLens AI"
            onClick={() => toggle(false)}
          >
            <img alt="" width="41" src="/logo.svg" />
            AlgoLens <b>AI</b>
          </Link>
          <button
            title="New Audit"
            aria-label="New Audit"
            className="primary"
            onClick={() => load()}
          >
            <Plus />
            New Audit
          </button>
          <nav>
            {pages.map(([href, label, Icon]) => (
              <NavLink
                aria-label={label}
                title={label}
                key={href}
                to={href}
                onClick={() => toggle(false)}
              >
                <span className="navSymbol">
                  <Icon />
                </span>
                {label}
              </NavLink>
            ))}
          </nav>
          <footer>
            <div className="connection">
              <div className="flex items-center gap-2">
                <i className={online ? "ok" : ""} />
                {online ? "Gemini configured" : "Local analysis"}
              </div>
              <p>
                {online
                  ? "AI review enabled"
                  : settings.local
                    ? "AI disabled in Settings"
                    : "AI review unavailable"}
              </p>
            </div>
            <div className="edition">
              <Trophy /> HOLOCRON 2026
            </div>
          </footer>
        </aside>
        <div className="shell">
          <header>
            <button
              aria-label="Toggle sidebar"
              className="icon toggle"
              onClick={() =>
                window.matchMedia("(max-width:960px)").matches
                  ? toggle(true)
                  : setSidebar(sidebar === "full" ? "closed" : "full")
              }
            >
              <PanelLeft />
            </button>

            <b>{title}</b>
            <span className="grow" />
            <span className="mode" title={mode}>
              {online ? <Cpu /> : <HardDrive />}
              {online ? "Gemini" : "Local Mode"}
            </span>
            <button onClick={() => show("Load Demo")}>
              <FlaskConical />
              Load Demo
            </button>
            <Link className="icon" aria-label="Settings" to="/settings">
              <Settings />
            </Link>
          </header>
          <motion.main
            key={pathname}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route
                path="/new"
                element={
                  <>
                    <p className="notice">
                      {mode}
                      {online
                        ? " · Submission including code will be sent to Google."
                        : ""}
                    </p>
                    <Form
                      initial={draft.p}
                      previous={draft.previous}
                      key={draft.key}
                    />
                  </>
                }
              />
              <Route
                path="/history"
                element={
                  <>
                    <div className="heading row">
                      <h1>Audit history</h1>
                      <button
                        disabled={!history.length}
                        onClick={() => show("Clear history")}
                      >
                        <Trash2 />
                        Clear history
                      </button>
                    </div>
                    <Records all />
                  </>
                }
              />
              <Route path="/report/:id" element={<Report />} />
              <Route path="/compare" element={<Compare />} />
              <Route
                path="/settings"
                element={
                  <>
                    <h1 className="heading">Settings</h1>
                    <div className="panel pad stack">
                      <h2>{mode}</h2>
                      <p>
                        Configure GEMINI_API_KEY and GEMINI_MODEL in the server
                        environment and restart to enable AI. With AI enabled
                        the problem and code are shared with Google.
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          checked={settings.local}
                          onChange={(e) =>
                            update({ ...settings, local: e.target.checked })
                          }
                        />{" "}
                        Always use local checks only
                      </label>
                      <form
                        className="stack"
                        onSubmit={(e) => {
                          e.preventDefault();
                          update({
                            ...settings,
                            budget: Number(
                              new FormData(e.currentTarget).get("budget"),
                            ),
                          });
                          toast("Operation budget saved");
                        }}
                      >
                        <label>
                          Millions of operations per second
                          <input
                            type="number"
                            required
                            min={1}
                            max={10000}
                            name="budget"
                            defaultValue={settings.budget}
                          />
                        </label>
                        <button>Save budget</button>
                      </form>
                      <h2>Browser storage</h2>
                      <p>
                        Problem text and reports are stored in this browser.
                        Reference source is omitted by default. Reports may
                        contain excerpts.
                      </p>
                      <label>
                        <input
                          type="checkbox"
                          checked={settings.code}
                          onChange={(e) => {
                            update({ ...settings, code: e.target.checked });
                            if (!e.target.checked) persist(history, false);
                          }}
                        />{" "}
                        Save reference code with history
                      </label>
                      <button
                        disabled={!history.length}
                        onClick={() => show("Clear history")}
                      >
                        Clear history
                      </button>
                      {bundle && (
                        <a className="link" download href="/AlgoLens-AI.zip">
                          Download source &amp; documentation
                        </a>
                      )}
                    </div>
                  </>
                }
              />
              <Route path="*" element={<Navigate to="/" />} />
            </Routes>
          </motion.main>
        </div>
      </div>
      {(dialog || busy) && (
        <div className="shade" onClick={() => show("")}>
          <div
            className="panel pad stack modal"
            role="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            {busy ? (
              <>
                <h2>
                  <LoaderCircle className="animate-spin" />
                  {busy}
                </h2>
                <div className="h-20 rounded bg-slate-700 animate-pulse" />
              </>
            ) : (
              <>
                <div className="row">
                  <h2>{dialog}</h2>
                  <button
                    className="icon"
                    aria-label="Close"
                    onClick={() => show("")}
                  >
                    <X />
                  </button>
                </div>
                {dialog === "Load Demo" ? (
                  <>
                    <p>
                      Maximum Pair Sum · Open a version in the audit workspace.
                    </p>
                    <button onClick={() => load(demo())}>
                      Original · Flawed
                    </button>
                    <button
                      onClick={() =>
                        load(
                          demo(true),
                          history.find(
                            (a) =>
                              a.p.title === "Maximum Pair Sum" &&
                              a.p.rating === "1800",
                          )?.id,
                        )
                      }
                    >
                      Corrected version
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      Delete all saved audits from this browser? This cannot be
                      undone.
                    </p>
                    <button
                      onClick={() => {
                        localStorage.removeItem("audits");
                        save([]);
                        edit({ p: empty, key: Date.now() });
                        show("");
                        toast("History cleared");
                      }}
                    >
                      Delete all audits
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {message && (
        <div role="status" className="toast">
          {message}
        </div>
      )}
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
