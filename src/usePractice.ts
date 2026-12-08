import { useEffect, useRef, useState } from "react";
import { type Attempt } from "./quiz";
import { bankVersion, key, read, storageNotice, type Save } from "./save";
export function usePractice() {
  const [initial] = useState(read);
  const [attempt, set] = useState<Attempt | null>(initial.attempt);
  const [notice, setNotice] = useState(initial.notice);
  const current = useRef(attempt),
    raw = useRef(initial.raw),
    memory = useRef(initial.notice === storageNotice);
  function sync() {
    const next = read();
    raw.current = next.raw;
    current.current = next.attempt;
    set(next.attempt);
    setNotice(next.notice || "Progress updated from another tab.");
  }
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if (!memory.current && (e.key === key || e.key === null)) sync();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);
  async function update(fn: (a: Attempt | null) => Attempt | null) {
    const expected = raw.current;
    function write() {
      try {
        if (!memory.current && localStorage.getItem(key) !== raw.current) {
          sync();
          return false;
        }
        if (expected !== raw.current) return false;
      } catch {
        memory.current = true;
        setNotice(storageNotice);
      }
      const next = fn(current.current);
      if (!next || next === current.current) return false;
      if (!memory.current) {
        try {
          const s: Save = {
            version: 2,
            bank: bankVersion,
            revision: crypto.randomUUID(),
            attempt: next,
          };
          const encoded = JSON.stringify(s);
          localStorage.setItem(key, encoded);
          raw.current = encoded;
          setNotice("");
        } catch {
          memory.current = true;
          setNotice(storageNotice);
        }
      }
      current.current = next;
      set(next);
      return true;
    }
    return navigator.locks ? navigator.locks.request(key, write) : write();
  }
  return { attempt, notice, update };
}
