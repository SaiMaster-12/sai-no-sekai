import {
    LayoutDashboard,
    FolderOpen,
    Images,
    Clapperboard,
    Package,
    Link,
    Settings,
    HardDrive,
    ShieldCheck,
    Sparkles,
} from "lucide-react";

const menuItems = [
    { name: "Overview", icon: LayoutDashboard },
    { name: "My Files", icon: FolderOpen },
    { name: "Gallery", icon: Images },
    { name: "Media", icon: Clapperboard },
    { name: "Applications", icon: Package },
    { name: "Bookmarks", icon: Link },
];

export default function Sidebar({ activePage, setActivePage }) {
    return (
        <aside className="flex h-full w-64 shrink-0 flex-col border-r border-white/10 bg-[#0c0b18] px-5 py-7">

            {/* Brand */}
            <div className="mb-12 flex items-center gap-3 px-2">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300 shadow-lg shadow-violet-500/10">
                    <Sparkles size={23} />
                </div>

                <div>
                    <h1 className="text-lg font-bold tracking-wide text-white">
                        SAI NO SEKAI
                    </h1>
                    <p className="text-[10px] tracking-[3px] text-violet-400">
                        YOUR DIGITAL UNIVERSE
                    </p>
                </div>
            </div>

            {/* Navigation */}
            <p className="mb-4 px-3 text-[10px] font-semibold uppercase tracking-[2px] text-slate-500">
                Workspace
            </p>

            <nav className="space-y-2">
                {menuItems.map((item) => {
                    const Icon = item.icon;
                    const active = activePage === item.name;

                    return (
                        <button
                            key={item.name}
                            onClick={() => setActivePage(item.name)}
                            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition-all duration-200 ${active
                                    ? "border border-violet-400/20 bg-violet-500/15 text-violet-300 shadow-lg shadow-violet-950/20"
                                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                                }`}
                        >
                            <Icon size={18} />
                            {item.name}
                        </button>
                    );
                })}
            </nav>

            {/* Bottom section */}
            <div className="mt-auto space-y-2">
                <div className="mb-5 rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 p-4">
                    <ShieldCheck className="mb-3 text-violet-300" size={22} />
                    <p className="text-sm font-semibold text-white">
                        Your space. Your rules.
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        Your personal universe, secured by you.
                    </p>
                </div>

                <button
                    onClick={() => setActivePage("Settings")}
                    className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm transition ${activePage === "Settings"
                            ? "bg-violet-500/15 text-violet-300"
                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                        }`}
                >
                    <Settings size={18} />
                    Settings
                </button>

                <div className="flex items-center gap-3 border-t border-white/10 px-2 pt-5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 font-bold text-white">
                        S
                    </div>
                    <div>
                        <p className="text-sm font-medium text-white">Administrator</p>
                        <p className="text-xs text-slate-500">Personal Cloud</p>
                    </div>
                    <HardDrive className="ml-auto text-slate-500" size={17} />
                </div>
            </div>
        </aside>
    );
}
