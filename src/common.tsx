import { createContext, useContext } from "react";
import type { Problem } from "./model";
import type { Result } from "../server/local";
export type Audit = Result & {
  id: string;
  date: string;
  p: Problem;
  previous?: string;
  error?: string;
  omitted?: boolean;
};
export type State = {
  history: Audit[];
  load: (p?: Problem, previous?: string) => void;
  run: (p: Problem, previous?: string, retry?: string) => void;
  toast: (s: string) => void;
  online: boolean;
};
export const Context = createContext<State>(null!);
export const useApp = () => useContext(Context);
export const date = (d: string) =>
  new Date(d).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
export function Status({ value }: { value: string }) {
  return (
    <span
      className={
        "badge " +
        (value.startsWith("Ready") || value === "Covered" || value === "Low"
          ? "green"
          : value.startsWith("Critical")
            ? "red"
            : value === "Info"
              ? "cyan"
              : "amber")
      }
    >
      {value}
    </span>
  );
}
export function Lines({ list }: { list: string[] }) {
  return list.length ? (
    <ul>
      {list.map((s, i) => (
        <li key={i}>{s}</li>
      ))}
    </ul>
  ) : (
    <p>No observations recorded.</p>
  );
}
