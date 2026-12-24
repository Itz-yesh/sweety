import React, { useState, useRef, useEffect } from "react";
import { X, Check } from "lucide-react";
import { slots, today, validate } from "../shared";
import { api, format } from "./api";

export default function Editor({ entry, close, saved }) {
  const dialog = useRef(null);
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const { id, remove } = entry;
  const title = remove ? "Delete reading" : id ? "Edit reading" : "Add reading";
  useEffect(() => {
    dialog.current.showModal();
  }, []);
  async function submit(e) {
    e.preventDefault();
    const form = new FormData(e.target);
    const raw = form.get("value")?.trim();
    const reading = {
      date: form.get("date"),
      slot: Number(form.get("slot")),
      value: raw ? (/^\d+$/.test(raw) ? Number(raw) : NaN) : null,
    };
    const problem = !remove && validate(reading);
    if (problem) return setError(problem);
    setBusy(true);
    try {
      await api(
        id ? "readings/" + id : "readings",
        remove ? "DELETE" : id ? "PUT" : "POST",
        remove ? undefined : reading,
      );
      saved(
        remove ? entry.date : reading.date,
        remove ? "Reading deleted" : id ? "Reading updated" : "Reading added",
      );
    } catch (e) {
      setError(e.message);
      setBusy(false);
    }
  }
  return (
    <dialog
      aria-labelledby="editor-title"
      ref={dialog}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
    >
      <form onSubmit={submit} noValidate>
        <div className="row">
          <h2 id="editor-title">{title}</h2>
          <button
            type="button"
            disabled={busy}
            aria-label="Close"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {remove ? (
          <p>
            Delete the {slots[entry.slot]} reading of {entry.value} mg/dl on{" "}
            {format(entry.date)}? This cannot be undone.
          </p>
        ) : (
          <>
            <label>
              Date
              <input
                type="date"
                name="date"
                min="1000-01-01"
                max={today()}
                defaultValue={entry.date}
              />
            </label>
            <label>
              Time slot
              <select name="slot" defaultValue={entry.slot}>
                {slots.map((slot, i) => (
                  <option key={slot} value={i}>
                    {slot}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Glucose value
              <div className="field">
                <input
                  name="value"
                  autoFocus
                  defaultValue={entry.value}
                  inputMode="numeric"
                  placeholder="Enter value"
                />
                mg/dl
              </div>
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          <button
            className="outline"
            type="button"
            disabled={busy}
            onClick={close}
          >
            Cancel
          </button>
          <button className={remove ? "danger" : "primary"} disabled={busy}>
            {!remove && <Check />}
            {remove ? "Delete" : id ? "Save changes" : "Save reading"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
