
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    FolderOpen,
    Images,
    Clapperboard,
    Package,
    Link,
    UploadCloud,
    Sparkles,
} from "lucide-react";

import Sidebar from "../components/Sidebar";
import Header from "../components/Header";
import StorageCard from "../components/StorageCard";
import RecentFiles from "../components/RecentFiles";

const API_BASE_URL = "http://127.0.0.1:5000/api";

const categories = [
    {
        name: "Documents",
        count: "128 files",
        icon: FolderOpen,
        color: "text-blue-300",
        bg: "bg-blue-500/10",
    },
    {
        name: "Photos",
        count: "246 images",
        icon: Images,
        color: "text-pink-300",
        bg: "bg-pink-500/10",
    },
    {
        name: "Videos",
        count: "38 videos",
        icon: Clapperboard,
        color: "text-violet-300",
        bg: "bg-violet-500/10",
    },
    {
        name: "Applications",
        count: "24 packages",
        icon: Package,
        color: "text-emerald-300",
        bg: "bg-emerald-500/10",
    },
];

// Identify file types using their extensions.
const getFileType = (filename, itemType) => {
    if (itemType === "folder") return "folder";

    const extension = filename.split(".").pop().toLowerCase();

    if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(extension)) {
        return "image";
    }

    if (["mp4", "mkv", "mov", "avi", "webm"].includes(extension)) {
        return "video";
    }

    if (["zip", "rar", "7z", "apk", "tar", "gz"].includes(extension)) {
        return "archive";
    }

    return "document";
};

// Format file sizes.
const formatFileSize = (size, type) => {
    if (type === "folder") return "Folder";

    const bytes = Number(size);

    if (!Number.isFinite(bytes)) return "Unknown size";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }

    if (bytes < 1024 * 1024 * 1024) {
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    }

    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
};

export default function Dashboard() {
    // Navigation and UI state
    const [activePage, setActivePage] = useState("Overview");
    const [searchQuery, setSearchQuery] = useState("");
    const [view, setView] = useState("grid");

    // File state
    const [files, setFiles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Upload state
    const [uploading, setUploading] = useState(false);
    const [notice, setNotice] = useState("");

    const fileInputRef = useRef(null);

    const [currentDirectory, setCurrentDirectory] = useState("");

    // Retrieve actual files from Nextcloud through Flask.
    const loadFiles = useCallback(async (directory = currentDirectory) => {
        try {
            setLoading(true);
            setError("");

            const params = new URLSearchParams();

            if (directory) {
                params.set("path", directory);
            }

            const response = await fetch(
                `${API_BASE_URL}/files?${params.toString()}`
            );

            if (!response.ok) {
                throw new Error(`Server returned ${response.status}`);
            }

            const result = await response.json();

            if (result.status !== "success") {
                throw new Error(result.message || "Unable to retrieve files.");
            }

            const formattedFiles = result.files.map((file, index) => {
                const fullPath = directory
                    ? `${directory}/${file.name}`
                    : file.name;

                return {
                    id: fullPath,
                    name: file.name,
                    path: fullPath,
                    type: getFileType(file.name, file.type),
                    size: formatFileSize(file.size, file.type),
                    date: file.last_modified
                        ? new Date(file.last_modified).toLocaleDateString()
                        : "Unknown date",
                };
            });

            setFiles(formattedFiles);
        } catch (err) {
            console.error("File loading error:", err);
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }, [currentDirectory]);

    const handleOpenFolder = (folder) => {
        setCurrentDirectory(folder.path);
        setActivePage("My Files");
    };


    const handleCreateFolder = async () => {
        const folderName = window.prompt("Enter the new folder name:");

        if (folderName === null) return;

        const name = folderName.trim();

        if (!name) {
            setNotice("Please enter a folder name.");
            return;
        }

        if (name.includes("/") || name.includes("\\")) {
            setNotice("Folder names cannot contain slashes.");
            return;
        }

        try {
            setNotice(`Creating folder "${name}"...`);

            const response = await fetch(`${API_BASE_URL}/folders`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    name,
                    parent: currentDirectory,
                }),
            });

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(result.message || "Folder creation failed.");
            }

            await loadFiles();

            setNotice(`Folder "${name}" created successfully!`);

        } catch (error) {
            console.error("Folder creation error:", error);
            setNotice(`Folder creation failed: ${error.message}`);
        }
    };


    const handleGoToFolder = (path) => {
        setCurrentDirectory(path);
    };

    const handleGoHome = () => {
        setCurrentDirectory("");
        setActivePage("Overview");
    };

    // Fetch files when the dashboard first loads.
    useEffect(() => {
        loadFiles();
    }, [loadFiles]);

    // Search files by name.
    const filteredFiles = useMemo(() => {
        return files.filter((file) =>
            file.name.toLowerCase().includes(searchQuery.toLowerCase())
        );
    }, [files, searchQuery]);

    // Open the native file picker.
    const openUpload = () => {
        if (!uploading) {
            fileInputRef.current?.click();
        }
    };

    // Upload selected files to Flask and Nextcloud.
    const handleFileSelection = async (event) => {
        const input = event.currentTarget;
        const selectedFiles = Array.from(input.files || []);

        if (!selectedFiles.length) return;

        setUploading(true);
        setNotice("");

        let successfulUploads = 0;
        const failedUploads = [];

        try {
            for (const file of selectedFiles) {
                try {
                    const formData = new FormData();

                    formData.append("file", file);
                    formData.append("folder", currentDirectory);

                    const response = await fetch(
                        `${API_BASE_URL}/files/upload`,
                        {
                            method: "POST",
                            body: formData,
                        }
                    );

                    const result = await response.json();

                    if (!response.ok || result.status !== "success") {
                        throw new Error(
                            result.message || `Upload failed: ${file.name}`
                        );
                    }

                    successfulUploads++;
                } catch (err) {
                    console.error(`Upload failed: ${file.name}`, err);
                    failedUploads.push({
                        name: file.name,
                        message: err.message,
                    });
                }
            }

            // Refresh the dashboard with actual server data.
            await loadFiles();

            if (failedUploads.length === 0) {
                setNotice(
                    `${successfulUploads} file(s) uploaded successfully!`
                );
            } else {
                setNotice(
                    `${successfulUploads} uploaded successfully. ` +
                    `${failedUploads.length} failed: ` +
                    failedUploads.map((file) => file.name).join(", ")
                );
            }
        } catch (err) {
            console.error("Upload process error:", err);
            setNotice(`Upload error: ${err.message}`);
        } finally {
            setUploading(false);
            input.value = "";
        }
    };

    const handleDownload = async (file) => {
        try {
            setNotice(`Preparing ${file.name}...`);

            const response = await fetch(
                `${API_BASE_URL}/files/download?path=${encodeURIComponent(file.path)}`
            );

            if (!response.ok) {
                const result = await response.json().catch(() => ({}));
                throw new Error(result.message || "Download failed.");
            }

            const blob = await response.blob();
            const downloadUrl = window.URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = file.name;

            document.body.appendChild(link);
            link.click();
            link.remove();

            window.setTimeout(() => {
                window.URL.revokeObjectURL(downloadUrl);
            }, 60000);

            setNotice(
                `Download requested: ${file.name}. Check your browser downloads.`
            );

        } catch (error) {
            console.error("Download error:", error);
            setNotice(`Download failed: ${error.message}`);
        }
    };

    const handleDelete = async (file) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${file.name}"?`
        );

        if (!confirmed) return;

        try {
            setNotice(`Deleting ${file.name}...`);

            const response = await fetch(
                `${API_BASE_URL}/files/delete`,
                {
                    method: "DELETE",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                        path: file.path,
                    }),
                }
            );

            const result = await response.json();

            if (!response.ok || result.status !== "success") {
                throw new Error(result.message || "Unable to delete file.");
            }

            setNotice(`${file.name} deleted successfully!`);

            await loadFiles();

        } catch (error) {
            console.error("Delete error:", error);
            setNotice(`Delete failed: ${error.message}`);
        }
    };

    return (
        <div className="flex min-h-screen bg-[#080812]">
            {/* Sidebar */}
            <div className="hidden md:block">
                <Sidebar
                    activePage={activePage}
                    setActivePage={setActivePage}
                />
            </div>

            <main className="min-w-0 flex-1">
                {/* Header */}
                <Header
                    searchQuery={searchQuery}
                    setSearchQuery={setSearchQuery}
                    onUpload={openUpload}
                />

                {/* Hidden file input */}
                <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    className="hidden"
                    onChange={handleFileSelection}
                    disabled={uploading}
                />

                <div className="mx-auto max-w-[1500px] px-5 py-8 md:px-9">

                    {currentDirectory && (
                        <nav
                            aria-label="Folder breadcrumb"
                            className="mb-6 flex flex-wrap items-center gap-2 text-sm"
                        >
                            <button
                                onClick={handleGoHome}
                                className="text-violet-300 hover:text-white"
                            >
                                My Files
                            </button>

                            {currentDirectory.split("/").map((folder, index, parts) => {
                                const path = parts.slice(0, index + 1).join("/");
                                const isLast = index === parts.length - 1;

                                return (
                                    <div key={path} className="flex items-center gap-2">
                                        <span className="text-slate-600">/</span>

                                        <button
                                            disabled={isLast}
                                            onClick={() => handleGoToFolder(path)}
                                            className={
                                                isLast
                                                    ? "font-medium text-white"
                                                    : "text-slate-400 hover:text-violet-300"
                                            }
                                        >
                                            {folder}
                                        </button>
                                    </div>
                                );
                            })}
                        </nav>
                    )}

                    {/* Upload notifications */}
                    {notice && (
                        <div
                            role="status"
                            aria-live="polite"
                            className="mt-5 mb-5 rounded-xl border border-violet-400/20 bg-violet-500/10 p-4 text-sm text-violet-200"
                        >
                            {notice}
                        </div>
                    )}

                    {activePage === "Overview" || activePage === "My Files" ? (
                        <>
                            {activePage === "Overview" && (
                                <>
                                    {/* Welcome */}
                                    <section className="relative mb-8 overflow-hidden rounded-2xl border border-violet-400/15 bg-gradient-to-r from-[#21143d] via-[#17142d] to-[#101020] p-7 md:p-9">
                                        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-500/15 blur-3xl" />

                                        <div className="relative max-w-xl">
                                            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1.5 text-xs text-violet-300">
                                                <Sparkles size={14} />
                                                YOUR DIGITAL UNIVERSE
                                            </div>

                                            <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
                                                Everything you own,
                                                <br />
                                                <span className="bg-gradient-to-r from-violet-300 to-indigo-300 bg-clip-text text-transparent">
                                                    in one universe.
                                                </span>
                                            </h1>

                                            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
                                                Your personal space for files, memories, entertainment
                                                and everything that matters.
                                            </p>

                                            <button
                                                onClick={openUpload}
                                                disabled={uploading}
                                                className="mt-6 flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-950/40 transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                <UploadCloud size={18} />
                                                {uploading ? "Uploading..." : "Add files"}
                                            </button>
                                        </div>
                                    </section>

                                    {/* Storage */}
                                    <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                                        <div className="lg:col-span-1">
                                            <StorageCard />
                                        </div>

                                        <div className="grid grid-cols-2 gap-3 lg:col-span-2">
                                            {categories.map((category) => {
                                                const Icon = category.icon;

                                                return (
                                                    <button
                                                        key={category.name}
                                                        onClick={() => setActivePage(category.name)}
                                                        className="rounded-2xl border border-white/10 bg-white/[0.025] p-5 text-left transition hover:-translate-y-1 hover:border-violet-400/30 hover:bg-white/[0.05]"
                                                    >
                                                        <div className={`mb-5 inline-flex rounded-xl p-3 ${category.bg} ${category.color}`}>
                                                            <Icon size={22} />
                                                        </div>

                                                        <h3 className="text-sm font-semibold text-white">
                                                            {category.name}
                                                        </h3>

                                                        <p className="mt-1 text-xs text-slate-500">
                                                            {category.count}
                                                        </p>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </section>
                                </>
                            )}
                            {/* Recent files */}
                            {loading ? (
                                <p className="mt-10 text-sm text-slate-400">
                                    Loading your files from SAI NO SEKAI...
                                </p>
                            ) : error ? (
                                <div className="mt-10 rounded-xl border border-red-400/20 bg-red-500/10 p-4 text-sm text-red-300">
                                    Failed to load files: {error}

                                    <button
                                        onClick={loadFiles}
                                        className="ml-3 underline hover:text-white"
                                    >
                                        Try again
                                    </button>
                                </div>
                            ) : (
                                <RecentFiles
                                    files={filteredFiles}
                                    view={view}
                                    setView={setView}
                                    onDownload={handleDownload}
                                    onDelete={handleDelete}
                                    onOpenFolder={handleOpenFolder}
                                    onCreateFolder={
                                        activePage === "My Files" ? handleCreateFolder : undefined
                                    }
                                />
                            )}
                        </>
                    ) : (
                        <section className="flex min-h-[60vh] flex-col items-center justify-center text-center">
                            <div className="mb-5 rounded-2xl border border-violet-400/20 bg-violet-500/10 p-5 text-violet-300">
                                <Link size={32} />
                            </div>

                            <h1 className="text-2xl font-bold text-white">
                                {activePage}
                            </h1>

                            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-400">
                                This section is part of SAI NO SEKAI and will be developed
                                in an upcoming stage.
                            </p>

                            <button
                                onClick={() => setActivePage("Overview")}
                                className="mt-6 rounded-xl bg-violet-600 px-5 py-3 text-sm font-medium text-white hover:bg-violet-500"
                            >
                                Back to overview
                            </button>
                        </section>
                    )}
                </div>
            </main>
        </div>
    );
}
