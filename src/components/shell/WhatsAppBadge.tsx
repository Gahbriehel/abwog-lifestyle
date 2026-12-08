"use client";

import { Send, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { SocialIcon } from "@/components/home/social-icons";
import { church } from "@/lib/church";
import { waMeUrl } from "@/lib/whatsapp";

const DISMISSED_KEY = "wa-badge-dismissed-until";
const DISMISS_DAYS = 7;
const CHANGE_EVENT = "wa-badge-change";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  return () => window.removeEventListener(CHANGE_EVENT, onChange);
}

/** "show" only once we're on the client and the week-long dismissal has passed. */
function readState(): "show" | "hide" {
  try {
    return Date.now() >= Number(localStorage.getItem(DISMISSED_KEY) ?? 0) ? "show" : "hide";
  } catch {
    return "show";
  }
}

const isTyping = (el: Element | null) =>
  !!el && (el.matches("input, textarea, select") || (el as HTMLElement).isContentEditable);

/**
 * A closable WhatsApp button, bottom right, above the tab bar. It opens a small chat-style box:
 * the person types their message, and Send opens WhatsApp with it ready to go.
 * The button hides while the keyboard is up (so it never covers a form) and for a week after it's closed.
 */
export function WhatsAppBadge({ number }: { number?: string | null }) {
  const visible = useSyncExternalStore(subscribe, readState, () => "hide") === "show";
  const [typing, setTyping] = useState(false);
  const [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const sync = () => setTyping(isTyping(document.activeElement));
    document.addEventListener("focusin", sync);
    document.addEventListener("focusout", sync);
    return () => {
      document.removeEventListener("focusin", sync);
      document.removeEventListener("focusout", sync);
    };
  }, []);

  if (!number) return null;

  const dismiss = () => {
    try {
      localStorage.setItem(DISMISSED_KEY, String(Date.now() + DISMISS_DAYS * 86_400_000));
    } catch {
      // Private mode: it just returns on the next visit.
    }
    window.dispatchEvent(new Event(CHANGE_EVENT));
  };

  const send = () => {
    const text = message.trim();
    if (!text) return;
    window.open(waMeUrl(number, text), "_blank", "noopener,noreferrer");
    setMessage("");
    dialog.current?.close();
  };

  return (
    <>
      {visible && !typing && (
        <div className="fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 lg:right-6 lg:bottom-6">
          <button
            type="button"
            onClick={() => dialog.current?.showModal()}
            aria-label="Chat with the church on WhatsApp"
            className="flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
          >
            <SocialIcon platform="whatsapp" className="size-7" />
          </button>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Hide the WhatsApp button"
            className="absolute -top-1 -left-1 flex size-6 items-center justify-center rounded-full border border-border bg-surface text-fg-muted shadow-xs hover:text-fg"
          >
            <X aria-hidden className="size-3.5" />
          </button>
        </div>
      )}

      <dialog
        ref={dialog}
        aria-label={`Message ${church.shortName} on WhatsApp`}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
        className="fixed inset-auto bottom-0 left-0 m-0 w-full max-w-none overflow-hidden rounded-t-[var(--radius-card)] bg-surface p-0 text-fg shadow-xl outline-none backdrop:bg-black/40 open:flex open:flex-col sm:right-6 sm:bottom-6 sm:left-auto sm:w-96 sm:rounded-[var(--radius-card)]"
      >
        <header className="flex items-center gap-3 bg-[#075E54] px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white sm:pt-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15">
            <SocialIcon platform="whatsapp" className="size-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{church.shortName}</p>
            <p className="text-xs text-white/80">Replies on WhatsApp</p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label="Close"
            className="flex size-9 items-center justify-center rounded-full hover:bg-white/10"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>

        <div className="bg-[#ECE5DD] px-4 py-6 dark:bg-surface-muted">
          <p className="max-w-[85%] rounded-lg rounded-tl-none bg-white px-3 py-2 text-sm text-[#2a1f24] shadow-xs">
            Hello! 👋 How can we help you today? Type your message below and we&apos;ll continue the chat on WhatsApp.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
          className="flex items-end gap-2 border-t border-border bg-surface p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
        >
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault();
                send();
              }
            }}
            rows={2}
            maxLength={1000}
            placeholder="Type a message"
            aria-label="Your message"
            className="min-h-11 flex-1 resize-none rounded-[var(--radius-control)] border border-border-strong bg-bg px-3 py-2 text-base"
          />
          <button
            type="submit"
            disabled={!message.trim()}
            aria-label="Send on WhatsApp"
            className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#25D366] text-white disabled:opacity-50"
          >
            <Send aria-hidden className="size-5" />
          </button>
        </form>
      </dialog>
    </>
  );
}
