import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Eye,
  EyeOff,
  ArrowRight,
  Mail,
  LockKeyhole,
  User,
  LayoutDashboard,
  ChartNoAxesCombined,
  History,
  ChevronDown,
  LogOut,
} from "lucide-react";
import { api } from "./api";
import Dashboard from "./Dashboard";
import "@fontsource-variable/dm-sans";
import "./style.css";

function Brand() {
  return (
    <div className="brand">
      <svg width="35" height="40" viewBox="0 0 36 42" aria-hidden="true">
        <path
          fill="#00877c"
          d="M18 1C14 6 1 18 1 25a17 16 0 0 0 34 0C35 18 22 6 18 1"
        />
        <path
          d="M6 25h6l4-9 4 15 3-6h7"
          stroke="white"
          strokeWidth="2.6"
          fill="none"
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </svg>
      Sweety
    </div>
  );
}
function Auth({ onUser }) {
  const [signup, setSignup] = useState(false),
    [visible, show] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(event) {
    event.preventDefault();
    const demo = event.nativeEvent.submitter?.name === "demo";
    const input = demo
      ? { email: "maya@example.test", password: "SweetyDemo42!" }
      : Object.fromEntries(new FormData(event.target));
    setError("");
    setBusy(true);
    try {
      onUser(await api(signup ? "register" : "login", "POST", input));
    } catch (e) {
      setError(
        demo && e.status === 401
          ? "Demo account unavailable. Run npm run seed first."
          : e.message,
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <aside>
        <Brand />
        <div>
          <h1>
            Your glucose,
            <br />
            at a glance.
          </h1>
          <p>Track daily readings and see how your numbers change over time.</p>
        </div>
      </aside>
      <form onSubmit={submit} key={signup}>
        <Brand />
        <h1>{signup ? "Create your account" : "Welcome back"}</h1>
        <p>
          {signup
            ? "Start tracking your blood glucose."
            : "Sign in to your Sweety account."}
        </p>
        {signup && (
          <label>
            Name
            <div className="field">
              <User />
              <input
                name="name"
                autoComplete="name"
                placeholder="Full name"
                required
                maxLength={80}
              />
            </div>
          </label>
        )}
        <label>
          Email address
          <div className="field">
            <Mail />
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
            />
          </div>
        </label>
        <label>
          Password
          <div className="field">
            <LockKeyhole />
            <input
              name="password"
              type={visible ? "text" : "password"}
              required
              autoComplete={signup ? "new-password" : "current-password"}
              placeholder={
                signup ? "At least 8 characters" : "Enter your password"
              }
            />
            <button
              type="button"
              aria-label={visible ? "Hide password" : "Show password"}
              onClick={() => show(!visible)}
            >
              {visible ? <EyeOff /> : <Eye />}
            </button>
          </div>
        </label>
        {error && <p role="alert">{error}</p>}
        <button className="primary" disabled={busy}>
          {signup ? "Create account" : "Sign in"}
          <ArrowRight />
        </button>
        {!signup && (
          <button
            name="demo"
            formNoValidate
            className="outline"
            disabled={busy}
          >
            Try demo account
          </button>
        )}
        <div className="switch">
          {signup ? "Already have an account?" : "New to Sweety?"}{" "}
          <button
            disabled={busy}
            type="button"
            className="link"
            onClick={() => {
              setSignup(!signup);
              setError("");
              show(false);
            }}
          >
            {signup ? "Sign in" : "Create account"}
          </button>
        </div>
      </form>
    </main>
  );
}
function App() {
  const [user, setUser] = useState(),
    [tab, setTab] = useState("Overview"),
    [error, setError] = useState("");
  useEffect(() => {
    api("me")
      .then(setUser)
      .catch((e) => {
        if (e.status === 401) setUser(null);
        else setError("Unable to reach Sweety. Please refresh.");
      });
  }, []);
  async function logout() {
    try {
      await api("logout", "POST", {});
      setUser(null);
      setTab("Overview");
      setError("");
    } catch {
      setError("Sign out failed. Try again.");
    }
  }
  if (user === undefined)
    return <p className="empty">{error || "Loading Sweety…"}</p>;
  if (!user) return <Auth onUser={setUser} />;
  return (
    <>
      <header>
        <div className="wrap">
          <Brand />
          <nav>
            {[
              ["Overview", LayoutDashboard],
              ["Reports", ChartNoAxesCombined],
              ["History", History],
            ].map(([name, Icon]) => (
              <button
                key={name}
                aria-current={tab === name ? "page" : undefined}
                onClick={() => setTab(name)}
              >
                <Icon />
                {name}
              </button>
            ))}
          </nav>
          <details
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget))
                e.currentTarget.open = false;
            }}
          >
            <summary>
              <b>
                {user.name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0].toUpperCase())}
              </b>
              <span>{user.name}</span>
              <ChevronDown />
            </summary>
            <section>
              <p>{user.email}</p>
              <button onClick={logout}>
                <LogOut />
                Sign out
              </button>
              {error && <p role="alert">{error}</p>}
            </section>
          </details>
        </div>
      </header>
      <Dashboard user={user} tab={tab} />
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
