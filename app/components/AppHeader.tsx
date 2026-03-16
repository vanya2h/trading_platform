import { Link } from "react-router";

export function AppHeader() {
  return (
    <header className="border-b border-zinc-800 px-6 py-4 flex items-center justify-between">
      <h1 className="text-lg font-semibold text-zinc-100">Trade Journal</h1>
      <div className="flex items-center gap-6">
        <Link to="/settings" className="text-sm text-zinc-500 hover:text-zinc-100 transition-colors">
          Settings
        </Link>
        <Link
          to="/trades/new"
          className="rounded-md bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-white transition-colors"
        >
          + New Trade
        </Link>
      </div>
    </header>
  );
}
