import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { Decode } from "./Decode";
import { machines } from "./machines";
import { useRack } from "./store";

const Scene = lazy(() => import("./Scene"));

/** Without WebGL the text and the machine list still work. */
class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

export function App() {
  const { selected, up, mains, recovery, select, pullPlug } = useRack();
  const machine = machines.find((m) => m.id === selected);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && useRack.setState({ selected: null });
    addEventListener("keydown", close);
    return () => removeEventListener("keydown", close);
  }, []);

  const status = !mains
    ? up === 0 ? "Power lost" : `${up} of ${machines.length} machines back`
    : recovery ? `Recovered in ${recovery.toFixed(1)} seconds` : "";

  return (
    <div className="app" data-dark={!mains}>
      <div className="scene" aria-hidden="true">
        <SceneBoundary><Suspense><Scene /></Suspense></SceneBoundary>
      </div>

      <header>
        <p>Do Duy Huy Hoang</p>
        <nav aria-label="Contact">
          <a href="https://github.com/huyhoang8398">GitHub</a>
          <a href="https://www.linkedin.com/in/huy-hoang-do-duy/">LinkedIn</a>
          <a href="https://huyhoang8398.github.io/blog/">Blog</a>
          <a href="mailto:huyhoang8398@gmail.com">Email</a>
        </nav>
      </header>

      <main>
        <div className="panel" aria-live="polite">
          {machine ? (
            <div key={machine.id}>
              <h1 data-name={machine.name}><Decode text={machine.name} /></h1>
              <h2>{machine.role}</h2>
              <p>{machine.text}</p>
              {machine.links && (
                <p className="links">{machine.links.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}</p>
              )}
            </div>
          ) : (
            <div key="home">
              <h1 data-name="home"><Decode text="I keep servers running." /></h1>
              <h2>SRE / DevOps engineer in Paris, and Sublime Text maintainer</h2>
              <p>This rack is my career. Open a machine, or pull the plug.</p>
            </div>
          )}
        </div>
        <div className="controls">
          <button type="button" className="plug" onClick={pullPlug} aria-disabled={!mains}>Pull the plug</button>
          <p role="status">{status}</p>
        </div>
      </main>

      <ul className="machines" aria-label="Machines">
        {machines.map((m, i) => (
          <li key={m.id}>
            <button type="button" aria-pressed={m.id === selected} onClick={() => select(m.id)}
              style={{ "--c": m.colour } as React.CSSProperties} data-up={machines.length - i <= up}>
              {m.name}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
