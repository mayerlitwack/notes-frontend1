"use client";


import { useEffect, useMemo, useState } from "react";
import { apiGet } from "../src/lib/api";


type NoteListItem = {
  id?: number | string;
  note_id?: number | string;
  noteId?: number | string;
  book_title?: string;
  title?: string;
  filename?: string;
  preview?: string;
};

type NoteDetail = {
  id?: number | string;
  book_title?: string;
  title?: string;
  note_content?: string;
  content?: string;
  body?: string;
};

function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function highlightText(text: string, query: string) {
  const q = query.trim();
  if (!q) return <>{text}</>;

  const re = new RegExp(`(${escapeRegExp(q)})`, "gi");
  const parts = text.split(re);

  return (
    <>
      {parts.map((part, i) =>
        re.test(part) ? (
          <mark key={i} className="hl">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | string | null>(null);
  const [selectedNote, setSelectedNote] = useState<NoteDetail | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingNote, setLoadingNote] = useState(false);
  const [error, setError] = useState("");

  async function loadAllNotes() {
    setLoadingList(true);
    setError("");
    try {
      const data: any = await apiGet("/notes");
      const list = Array.isArray(data) ? data : data?.notes ?? [];
      setNotes(list);
    } catch (e: any) {
      setError(e.message || "Failed to load notes");
    } finally {
      setLoadingList(false);
    }
  }

  async function runSearch(q: string) {
    const trimmed = q.trim();
    if (!trimmed) {
      await loadAllNotes();
      return;
    }

    setLoadingList(true);
    setError("");
    try {
      // If this errors, your backend might use ?query= instead of ?q=
      const data: any = await apiGet(`/search?q=${encodeURIComponent(trimmed)}`);
      const list = Array.isArray(data)
        ? data
        : data?.notes ?? data?.results ?? [];
      setNotes(list);
    } catch (e: any) {
      setError(e.message || "Search failed");
    } finally {
      setLoadingList(false);
    }
  }

  async function loadNote(id: number | string) {
    setSelectedId(id);
    setLoadingNote(true);
    setError("");
    try {
      const data: any = await apiGet(`/notes/${id}`);
      setSelectedNote(data);
    } catch (e: any) {
      setError(e.message || "Failed to load note");
      setSelectedNote(null);
    } finally {
      setLoadingNote(false);
    }
  }

  useEffect(() => {
    loadAllNotes();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => runSearch(query), 250);
    return () => clearTimeout(t);
  }, [query]);

  const selectedContent = useMemo(() => {
    if (!selectedNote) return "";
    return selectedNote.note_content || selectedNote.content || selectedNote.body || "";
  }, [selectedNote]);

  const selectedTitle = useMemo(() => {
    if (!selectedNote) return "";
    return selectedNote.book_title || selectedNote.title || `Note ${selectedId}`;
  }, [selectedNote, selectedId]);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="searchWrap">
          <input
            className="search"
            placeholder="Search notes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          {query.trim() && (
            <button className="clearBtn" onClick={() => setQuery("")}>
              Clear
            </button>
          )}
        </div>

        <div className="list">
          {loadingList ? (
            <div className="muted">Loading…</div>
          ) : notes.length === 0 ? (
            <div className="muted">No notes found.</div>
          ) : (
            notes.map((n) => {
              const id = (n.id ?? n.note_id ?? n.noteId) as any;
              const title = n.book_title || n.title || n.filename || `Note ${id}`;

              return (
                <button
                  key={String(id)}
                  className={`listItem ${id === selectedId ? "active" : ""}`}
                  onClick={() => loadNote(id)}
                >
                  <div className="title">{title}</div>
                  {n.preview && <div className="preview">{n.preview}</div>}
                </button>
              );
            })
          )}
        </div>
      </aside>

      <main className="content">
        {error && <div className="error">{error}</div>}

        {!selectedId ? (
          <div className="muted">Click a note to view it.</div>
        ) : loadingNote ? (
          <div className="muted">Loading note…</div>
        ) : !selectedNote ? (
          <div className="muted">No note loaded.</div>
        ) : (
          <>
            <h1 className="noteTitle">{selectedTitle}</h1>
            <div className="noteBody">{highlightText(selectedContent, query)}</div>
          </>
        )}
      </main>
    </div>
  );
}
