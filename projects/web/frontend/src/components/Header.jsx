import { Search, Bell, Plus, Menu } from "lucide-react";

export default function Header({ searchQuery, setSearchQuery, onUpload }) {
    return (
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-5 md:px-9">
            <div>
                <p className="text-xs text-slate-500">YOUR PERSONAL SPACE</p>
                <h2 className="mt-1 text-xl font-semibold text-white">
                    Welcome back, Sai
                </h2>
            </div>

            <div className="flex flex-1 items-center justify-end gap-3">
                <div className="flex w-full max-w-sm items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 focus-within:border-violet-400/50">
                    <Search size={18} className="shrink-0 text-slate-500" />
                    <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search your universe..."
                        className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-600"
                    />
                </div>

                <button
                    onClick={onUpload}
                    className="hidden items-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-violet-500 sm:flex"
                >
                    <Plus size={18} />
                    Upload
                </button>

                <button
                    onClick={() => window.alert("Notifications will be available soon.")}
                    aria-label="Notifications"
                    className="rounded-xl border border-white/10 p-3 text-slate-400 transition hover:bg-white/5 hover:text-white"
                >
                    <Bell size={18} />
                </button>
            </div>
        </header>
    );
}
