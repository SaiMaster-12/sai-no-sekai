import { HardDrive, ArrowUpRight } from "lucide-react";

export default function StorageCard() {
    const used = 12;
    const total = 49;
    const percentage = (used / total) * 100;

    return (
        <div className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#21183b] via-[#17152b] to-[#11101e] p-6">

            <div className="absolute -right-12 -top-16 h-48 w-48 rounded-full bg-violet-500/10 blur-3xl" />

            <div className="relative">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-violet-500/20 p-3 text-violet-300">
                            <HardDrive size={22} />
                        </div>
                        <div>
                            <p className="text-sm text-slate-400">Storage overview</p>
                            <p className="font-semibold text-white">Your universe</p>
                        </div>
                    </div>

                    <ArrowUpRight className="text-violet-300" size={20} />
                </div>

                <div className="mt-8 flex items-end gap-2">
                    <h3 className="text-4xl font-bold text-white">{used} GB</h3>
                    <p className="pb-1 text-sm text-slate-400">
                        used of {total} GB
                    </p>
                </div>

                <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/10">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-400"
                        style={{ width: `${percentage}%` }}
                    />
                </div>

                <div className="mt-3 flex justify-between text-xs text-slate-400">
                    <span>{percentage.toFixed(1)}% used</span>
                    <span>{total - used} GB available</span>
                </div>

                <p className="mt-5 text-xs text-slate-500">
                    Demo values — live storage information will be integrated later.
                </p>
            </div>
        </div>
    );
}
