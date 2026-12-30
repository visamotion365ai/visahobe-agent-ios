// @ts-nocheck
import { Menu, Plus, Search } from "lucide-react";
import { hapticTap } from "@/lib/haptics";

/**
 * Fixed premium header: wordmark, product name, and the actions that matter.
 * Glass, hairline rim, safe-area aware. Replaces the bottom nav bar entirely;
 * navigation lives in the sidebar, opened from the left button.
 */
export default function AppHeader({
  onMenu,
  onCreate,
  onSearch,
}: {
  onMenu: () => void;
  onCreate?: () => void;
  onSearch?: () => void;
}) {
  return (
    <header className="app-header">
      <button
        type="button"
        aria-label="Open sidebar"
        className="app-header-icon"
        onClick={() => {
          hapticTap();
          onMenu();
        }}
      >
        <Menu size={19} strokeWidth={2.1} />
      </button>

      <div className="app-header-brand">
        <span className="app-header-mark" aria-hidden>
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" aria-hidden>
            <path
              d="M4 6.5 12 18l8-11.5"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="12" cy="6.2" r="2.1" fill="currentColor" />
          </svg>
        </span>
        <span className="app-header-wordmark">
          <span className="app-header-wordmark-main">VisaMOTion</span>
          <span className="app-header-wordmark-sub">Agent</span>
        </span>
      </div>

      <div className="app-header-actions">
        {onSearch ? (
          <button type="button" aria-label="Search" className="app-header-icon" onClick={() => { hapticTap(); onSearch(); }}>
            <Search size={18} strokeWidth={2.1} />
          </button>
        ) : null}
        {onCreate ? (
          <button
            type="button"
            aria-label="New agent"
            className="app-header-cta"
            onClick={() => {
              hapticTap();
              onCreate();
            }}
          >
            <Plus size={16} strokeWidth={2.6} />
            <span>New</span>
          </button>
        ) : null}
      </div>
    </header>
  );
}
