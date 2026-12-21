import { useState } from "react";
import { TAG_MAX_LENGTH } from "../validators/noteFormValidator";

/**
 * Search bar component filtering USER_NOTES records by Tag (case-insensitive).
 */
export function SearchBar({ onSearch }) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();

    if (trimmed.length > TAG_MAX_LENGTH) {
      setError(`Search text cannot exceed ${TAG_MAX_LENGTH} characters.`);
      return;
    }

    setError("");
    onSearch(trimmed);
  };

  const handleChange = (e) => {
    setQuery(e.target.value);
    if (error) {
      setError("");
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-lg"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          id="searchBar"
          name="searchBar"
          type="text"
          value={query}
          onChange={handleChange}
          placeholder="Search by Tag (leave empty to show all records)"
          aria-label="Search by Tag"
          className={`flex-1 rounded-lg border bg-slate-950 px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 ${
            error
              ? "border-rose-500 focus:ring-rose-500/40"
              : "border-slate-700 focus:border-indigo-500 focus:ring-indigo-500/40"
          }`}
        />
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/40"
        >
          Search
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-1.5 text-xs text-rose-400">
          {error}
        </p>
      )}
    </form>
  );
}
