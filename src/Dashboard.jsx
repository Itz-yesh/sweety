import Trend from "./Trend";
import React, { useState, useEffect } from "react";
import {
  Activity,
  ArrowUpRight,
  ArrowDownRight,
  Droplet,
  Sunrise,
  Coffee,
  Sun,
  Moon,
  CalendarDays,
  Plus,
  ChevronRight,
  ChevronLeft,
  Pencil,
  Trash2,
} from "lucide-react";
import { api, format, shift } from "./api";
import { today, slots, validDay } from "../shared";
import Editor from "./Editor";

function DatePicker({ date, change }) {
  return (
    <div className="picker">
      <button
        aria-label="Previous day"
        disabled={date === "1000-01-01"}
        onClick={() => change(shift(date, -1))}
      >
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays />
        {date === today() ? "Today, " : ""}
        {format(date)}
        <input
          aria-label="Selected date"
          type="date"
          min="1000-01-01"
          max={today()}
          value={date}
          onClick={(e) => e.target.showPicker?.()}
          onChange={(e) => {
            const d = e.target.value;
            if (validDay(d) && d <= today()) change(d);
          }}
        />
      </label>
      <button
        aria-label="Next day"
        disabled={date >= today()}
        onClick={() => change(shift(date, 1))}
      >
        <ChevronRight />
      </button>
    </div>
  );
}
function Stats({ data }) {
  const stats = [
    ["Average", Activity, data.average?.toFixed(1), "mint"],
    ["Highest", ArrowUpRight, data.highest, "coral"],
    ["Lowest", ArrowDownRight, data.lowest, "blue"],
    ["Readings", Droplet, data.count, "purple"],
  ];
  return (
    <div className="stats">
      {stats.map(([name, Icon, value, color]) => (
        <section key={name}>
          <div className={"icon " + color}>
            <Icon />
          </div>
          <div>
            {name}
            <strong>
              {value ?? "—"} {name !== "Readings" && <small>mg/dl</small>}
            </strong>
          </div>
        </section>
      ))}
    </div>
  );
}
function ReadingRow({ item, edit, withDate }) {
  const Icon = [Sunrise, Coffee, Sun, Moon][item.slot];
  return (
    <div className="reading">
      {withDate && <time>{format(item.date)}</time>}
      <div
        className={"icon " + ["amber", "coral", "blue", "purple"][item.slot]}
      >
        <Icon />
      </div>
      <span>{slots[item.slot]}</span>
      <strong>
        {item.value} <small>mg/dl</small>
      </strong>
      <button
        aria-label={"Edit " + slots[item.slot]}
        onClick={() => edit(item)}
      >
        <Pencil />
      </button>
      <button
        aria-label={"Delete " + slots[item.slot]}
        onClick={() => edit({ ...item, remove: true })}
      >
        <Trash2 />
      </button>
    </div>
  );
}
const periods = {
  daily: "Daily",
  mtd: "Month-to-date",
  monthly: "Previous month",
};
export default function Dashboard({ tab, user }) {
  const [date, setDate] = useState(today),
    [selected, setSelected] = useState("daily"),
    [page, setPage] = useState(1);
  const [entry, edit] = useState(null),
    [notice, notify] = useState(""),
    [version, refresh] = useState(0);
  const [response, setResponse] = useState({}),
    [error, setError] = useState("");
  const history = tab === "History",
    overview = tab === "Overview";
  const period = overview ? "daily" : selected;
  const path = history
    ? "readings?limit=10&page=" + page
    : "reports?period=" + period + "&date=" + date;
  const key = path + ":" + version;
  const data = response.key === key ? response.data : null;
  useEffect(() => {
    let active = true;
    setError("");
    api(path)
      .then((data) => {
        if (!active) return;
        if (history && page > 1 && !data.items.length) setPage(page - 1);
        else setResponse({ data, key });
      })
      .catch((e) => {
        if (active) setError(e.message);
      });
    return () => {
      active = false;
    };
  }, [path, key]);
  useEffect(() => {
    const timer = setTimeout(() => notify(""), 2600);
    return () => clearTimeout(timer);
  }, [version]);
  function saved(day, message) {
    edit(null);
    notify(message);
    refresh((v) => v + 1);
    if (!history && period === "daily") setDate(day);
    if (history && message === "Reading added") setPage(1);
  }
  const nextSlot = slots.findIndex(
    (_, i) => !data?.items.some((item) => item.slot === i),
  );
  const openNew = () =>
    edit({
      date: history || period !== "daily" ? today() : date,
      slot: history || period !== "daily" || nextSlot < 0 ? 0 : nextSlot,
    });
  const add = (
    <button className="primary" onClick={openNew}>
      <Plus />
      Add reading
    </button>
  );
  return (
    <main className="wrap">
      {overview ? (
        <div className="hero">
          <h1>Hello, {user.name.split(/\s+/)[0]}!</h1>
          <p>Here’s your blood glucose overview.</p>
          {add}
        </div>
      ) : (
        <div className="row title">
          <h1>{history ? "Reading history" : "Glucose reports"}</h1>
          {add}
        </div>
      )}
      {!history && (
        <div className="row toolbar">
          {overview ? (
            <h2>Daily summary</h2>
          ) : (
            <div className="tabs">
              {Object.entries(periods).map(([k, label]) => (
                <button
                  key={k}
                  aria-pressed={k === period}
                  onClick={() => setSelected(k)}
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <DatePicker date={date} change={setDate} />
        </div>
      )}
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p className="empty">Loading readings…</p>
      ) : (
        <>
          {!history && <Stats data={data} />}
          <div className={overview ? "panels" : ""}>
            {overview && <Trend date={date} />}
            <section className="list">
              <div className="row">
                <h2>
                  {history
                    ? "All readings"
                    : period === "daily"
                      ? date === today()
                        ? "Today’s readings"
                        : "Daily readings"
                      : "Readings"}
                </h2>
                {!history &&
                  (period === "daily" ? (
                    <b className="badge">{data.count} of 4 logged</b>
                  ) : (
                    <span>
                      {format(data.start)} – {format(data.end)}
                    </span>
                  ))}
              </div>
              {data.items.length === 0 ? (
                <div className="empty">
                  <Droplet />
                  <h3>No readings yet</h3>
                  {history
                    ? "Add your first reading to get started."
                    : "No readings for this period. Try another date or add a reading."}
                </div>
              ) : (
                data.items.map((item) => (
                  <ReadingRow
                    key={item.id}
                    item={item}
                    edit={edit}
                    withDate={history || period !== "daily"}
                  />
                ))
              )}
              {overview && data.count < 4 && (
                <button className="more" onClick={openNew}>
                  <Plus />
                  Add reading
                </button>
              )}
              {history && (
                <footer>
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft />
                    Previous
                  </button>
                  Page {page}
                  <button
                    disabled={!data.hasMore}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                    <ChevronRight />
                  </button>
                </footer>
              )}
            </section>
          </div>
        </>
      )}
      {entry && <Editor entry={entry} close={() => edit(null)} saved={saved} />}
      {notice && (
        <div className="notice" role="status">
          {notice}
        </div>
      )}
    </main>
  );
}
