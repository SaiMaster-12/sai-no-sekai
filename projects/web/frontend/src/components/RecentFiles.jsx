
import { useState } from "react";

import {
    FileText,
    FileImage,
    FileVideo,
    FileArchive,
    Folder,
    Grid2X2,
    List,
    MoreHorizontal,
    Download,
    Trash2,
    Plus,
} from "lucide-react";

const getFileIcon = (type) => {
    const icons = {
        folder: Folder,
        image: FileImage,
        video: FileVideo,
        archive: FileArchive,
        document: FileText,
    };

    return icons[type] || FileText;
};

export default function RecentFiles({
    files,
    view,
    setView,
    onDownload,
    onDelete,
    onOpenFolder,
    onCreateFolder,
    title = "Recent files",
}) {
    const [activeMenu, setActiveMenu] = useState(null);

    return (
        <section className="mt-10">

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-semibold text-white">
                        {title}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                        {title === "My Files"
                            ? "Manage your folders and files"
                            : "Your latest additions"}
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    {onCreateFolder && (
                        <button
                            onClick={onCreateFolder}
                            className="flex items-center gap-2 rounded-lg bg-violet-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-violet-500"
                        >
                            <Plus size={16} />
                            New Folder
                        </button>
                    )}

                    <div className="flex items-center gap-2 rounded-lg border border-white/10 p-1">
                        <button
                            aria-label="Grid view"
                            onClick={() => setView("grid")}
                            className={`rounded-md p-2 ${view === "grid"
                                    ? "bg-violet-500/20 text-violet-300"
                                    : "text-slate-500 hover:text-white"
                                }`}
                        >
                            <Grid2X2 size={17} />
                        </button>

                        <button
                            aria-label="List view"
                            onClick={() => setView("list")}
                            className={`rounded-md p-2 ${view === "list"
                                    ? "bg-violet-500/20 text-violet-300"
                                    : "text-slate-500 hover:text-white"
                                }`}
                        >
                            <List size={17} />
                        </button>
                    </div>
                </div>
            </div>

            {files.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center">
                    <p className="text-sm text-slate-400">
                        No matching files found.
                    </p>
                </div>
            ) : (
                <div
                    className={
                        view === "grid"
                            ? "grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
                            : "flex flex-col gap-2"
                    }
                >
                    {files.map((file) => {
                        const Icon = getFileIcon(file.type);
                        const isFolder = file.type === "folder";

                        return (
                            <div
                                key={file.id}
                                className="group relative flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.025] p-4 transition hover:border-violet-400/30 hover:bg-violet-500/[0.05]"
                            >
                                <div className="rounded-xl bg-violet-500/10 p-3 text-violet-300">
                                    <Icon size={23} />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <button
                                        disabled={!isFolder}
                                        onClick={() => onOpenFolder(file)}
                                        className={`block max-w-full truncate text-left text-sm font-medium text-white ${isFolder
                                            ? "cursor-pointer hover:text-violet-300"
                                            : "cursor-default"
                                            }`}
                                    >
                                        {file.name}
                                    </button>

                                    <p className="mt-1 text-xs text-slate-500">
                                        {file.size} · {file.date}
                                    </p>
                                </div>

                                <button
                                    onClick={() =>
                                        setActiveMenu(
                                            activeMenu === file.id
                                                ? null
                                                : file.id
                                        )
                                    }
                                    aria-label={`More actions for ${file.name}`}
                                    aria-expanded={activeMenu === file.id}
                                    className="rounded-lg p-2 text-slate-500 hover:bg-white/10 hover:text-white"
                                >
                                    <MoreHorizontal size={19} />
                                </button>

                                {activeMenu === file.id && (
                                    <div className="absolute right-3 top-14 z-20 min-w-40 rounded-xl border border-white/10 bg-[#171525] p-2 shadow-xl">
                                        <button
                                            disabled={isFolder}
                                            onClick={() => {
                                                setActiveMenu(null);
                                                onDownload(file);
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-slate-200 transition hover:bg-violet-500/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <Download size={16} />
                                            Download
                                        </button>

                                        <button
                                            disabled={isFolder}
                                            onClick={() => {
                                                setActiveMenu(null);
                                                onDelete(file);
                                            }}
                                            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-40"
                                        >
                                            <Trash2 size={16} />
                                            Delete
                                        </button>

                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}
