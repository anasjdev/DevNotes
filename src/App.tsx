import { useEffect, useMemo, useRef, useState } from "react";
import Logo from "./Logo";
import MarkdownEditor from "./MarkdownEditor";
import { formatMinutes, parseTaskInput, sortTasks } from "./taskUtils";
import type { Note, Task } from "./types";
import { useLocalStorage } from "./useLocalStorage";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

const seedNotes: Note[] = [
  {
    id: "scratch",
    title: "Scratch",
    content: "# Scratch\n\nStart typing...",
  },
];

function createId() {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random()}`;
}

export default function App() {
  const [theme, setTheme] = useLocalStorage<"dark" | "light">("devnotes-theme", "dark");
  const [tasks, setTasks] = useLocalStorage<Task[]>("devnotes-tasks", []);
  const [notes, setNotes] = useLocalStorage<Note[]>("devnotes-notes", seedNotes);
  const [activeNoteId, setActiveNoteId] = useLocalStorage("devnotes-active-note", seedNotes[0].id);
  const isMobile = typeof window !== "undefined" && window.innerWidth < 640;
  const [railOpen, setRailOpen] = useLocalStorage("devnotes-rail-open", !isMobile);
  const [taskInput, setTaskInput] = useState("");
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [deferredPrompt, setDeferredPrompt] = useState<InstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const taskInputRef = useRef<HTMLInputElement>(null);

  const activeNote = notes.find((note) => note.id === activeNoteId) ?? notes[0];
  const sortedTasks = useMemo(() => sortTasks(tasks), [tasks]);
  const activeMinutes = tasks.filter((task) => !task.done).reduce((sum, task) => sum + task.minutes, 0);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 640) setRailOpen(false);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [setRailOpen]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        taskInputRef.current?.focus();
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e") {
        const target = event.target as HTMLElement;
        if (target.tagName !== "TEXTAREA" && !target.closest(".markdown-preview")) {
          event.preventDefault();
          document.querySelector<HTMLButtonElement>(".editor-toolbar .quiet-button")?.click();
        }
      }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as InstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsInstalled(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    setIsInstalled(window.matchMedia("(display-mode: standalone)").matches);
  }, []);

  const installApp = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  const addTask = () => {
    const parsed = parseTaskInput(taskInput);
    if (!parsed.title) return;
    setTasks((current) => [
      ...current,
      {
        id: createId(),
        ...parsed,
        done: false,
        order: current.filter((task) => task.priority === parsed.priority).length,
      },
    ]);
    setTaskInput("");
  };

  const moveTask = (id: string, direction: -1 | 1) => {
    setTasks((current) => {
      const task = current.find((item) => item.id === id);
      if (!task) return current;
      const peers = current
        .filter((item) => item.priority === task.priority && !item.done)
        .sort((a, b) => a.order - b.order);
      const index = peers.findIndex((item) => item.id === id);
      const target = peers[index + direction];
      if (!target) return current;
      const next = current.map((item) => {
        if (item.id === task.id) return { ...item, order: target.order };
        if (item.id === target.id) return { ...item, order: task.order };
        return item;
      });
      return next;
    });
  };

  const deleteTask = (id: string) => {
    setTasks((current) => current.filter((task) => task.id !== id));
  };

  const updateNote = (content: string) => {
    setNotes((current) =>
      current.map((note) => (note.id === activeNote.id ? { ...note, content } : note)),
    );
  };

  const addNote = () => {
    const id = createId();
    setNotes((current) => [...current, { id, title: `Note ${current.length + 1}`, content: "" }]);
    setActiveNoteId(id);
  };

  const closeNote = (id: string) => {
    if (notes.length === 1) return;
    const remaining = notes.filter((note) => note.id !== id);
    setNotes(remaining);
    if (activeNoteId === id) setActiveNoteId(remaining[0].id);
  };

  const renameNote = (id: string) => {
    const note = notes.find((item) => item.id === id);
    const title = window.prompt("Note title", note?.title ?? "");
    if (title?.trim()) {
      setNotes((current) =>
        current.map((item) => (item.id === id ? { ...item, title: title.trim() } : item)),
      );
    }
  };

  return (
    <main className={`app ${railOpen ? "rail-open" : "rail-collapsed"}`}>
      <h1 className="sr-only">Fast Markdown Notes & Code Snippets for Developers</h1>
      <aside className="task-rail" aria-label="Priority task queue">
        <header className="rail-header">
          <div className="rail-brand">
            <button
              className="rail-toggle"
              onClick={() => setRailOpen((open) => !open)}
              aria-label={railOpen ? "Collapse task rail" : "Expand task rail"}
            >
              {railOpen ? "×" : "+"}
            </button>
            {railOpen && (
              <>
                <Logo className="rail-logo" />
                <div className="rail-summary">
                  <span>Today</span>
                  <strong>{formatMinutes(activeMinutes)}</strong>
                </div>
              </>
            )}
          </div>
          {railOpen && deferredPrompt && !isInstalled && (
            <button className="install-button" onClick={installApp} title="Install DevNotes app">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M8 2.5v7m0 0 2.5-2.5M8 9.5 5.5 7M3 12.5h10"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Install
            </button>
          )}
        </header>

        {railOpen && (
          <>
            <form
              className="task-form"
              onSubmit={(event) => {
                event.preventDefault();
                addTask();
              }}
            >
              <input
                ref={taskInputRef}
                value={taskInput}
                onChange={(event) => setTaskInput(event.target.value)}
                placeholder="Task #p1 @45m"
                aria-label="Add task"
              />
              <kbd>⌘K</kbd>
            </form>

            <div className="task-list">
              {sortedTasks.length === 0 && (
                <p className="empty-state">No tasks. Capture one above.</p>
              )}
              {sortedTasks.map((task) => (
                <div
                  className={`task-row ${task.done ? "done" : ""}`}
                  key={task.id}
                  draggable
                  onDragStart={() => setDraggedId(task.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDragEnter={(event) => {
                    event.preventDefault();
                    if (!draggedId || draggedId === task.id) return;
                    setTasks((current) => {
                      const source = current.find((item) => item.id === draggedId);
                      const target = current.find((item) => item.id === task.id);
                      if (!source || !target || source.priority !== target.priority) return current;
                      return current.map((item) => {
                        if (item.id === source.id) return { ...item, order: target.order };
                        if (item.id === target.id) return { ...item, order: source.order };
                        return item;
                      });
                    });
                  }}
                  onDragEnd={() => setDraggedId(null)}
                  onKeyDown={(event) => {
                    if (event.key === "Delete" || event.key === "Backspace") {
                      event.preventDefault();
                      deleteTask(task.id);
                      return;
                    }
                    if (event.altKey && event.key === "ArrowUp") {
                      event.preventDefault();
                      moveTask(task.id, -1);
                    }
                    if (event.altKey && event.key === "ArrowDown") {
                      event.preventDefault();
                      moveTask(task.id, 1);
                    }
                  }}
                  tabIndex={0}
                >
                  <button
                    className="task-check"
                    onClick={() =>
                      setTasks((current) =>
                        current.map((item) =>
                          item.id === task.id ? { ...item, done: !item.done } : item,
                        ),
                      )
                    }
                    aria-label={task.done ? "Mark active" : "Mark done"}
                  >
                    {task.done ? "✓" : ""}
                  </button>
                  <span className="task-title">{task.title}</span>
                  <span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
                  {task.minutes > 0 && <span className="task-time">{formatMinutes(task.minutes)}</span>}
                  <button
                    className="task-delete"
                    onClick={(event) => {
                      event.stopPropagation();
                      deleteTask(task.id);
                    }}
                    aria-label={`Delete ${task.title}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <footer className="rail-footer">
              <span>{tasks.filter((task) => !task.done).length} active</span>
              <button
                className="quiet-button"
                onClick={() => setTasks((current) => current.filter((task) => !task.done))}
              >
                Clear done
              </button>
            </footer>
          </>
        )}
      </aside>

      <section className="workspace">
        <nav className="note-tabs" aria-label="Notes">
          <div className="tabs-scroll">
            {notes.map((note) => (
              <div
                className={`note-tab ${note.id === activeNote.id ? "active" : ""}`}
                key={note.id}
              >
                <button
                  className="note-tab-main"
                  onClick={() => setActiveNoteId(note.id)}
                  onDoubleClick={() => renameNote(note.id)}
                  aria-current={note.id === activeNote.id ? "page" : undefined}
                >
                  <span>{note.title}</span>
                </button>
                {notes.length > 1 && (
                  <button
                    className="note-tab-close"
                    aria-label={`Close ${note.title}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      closeNote(note.id);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") closeNote(note.id);
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button className="add-note" onClick={addNote} aria-label="Add note">
              +
            </button>
          </div>
          <button
            className="theme-toggle"
            onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? "Light" : "Dark"}
          </button>
        </nav>
        {activeNote && <MarkdownEditor value={activeNote.content} onChange={updateNote} />}
      </section>
    </main>
  );
}
