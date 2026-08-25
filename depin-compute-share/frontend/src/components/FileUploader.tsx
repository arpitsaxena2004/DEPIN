"use client";

import { useState, useRef, useCallback } from "react";
import { uploadToPinata } from "@/lib/pinata";

interface FileUploaderProps {
  onCidReceived: (cid: string, fileName: string) => void;
}

export default function FileUploader({ onCidReceived }: FileUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [cid, setCid] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    async (selectedFile: File) => {
      setFile(selectedFile);
      setError(null);
      setCid(null);

      if (selectedFile.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = (e) => setPreview(e.target?.result as string);
        reader.readAsDataURL(selectedFile);
      } else {
        setPreview(null);
      }

      setUploading(true);
      setProgress(10);

      try {
        const progressTimer = setInterval(() => {
          setProgress((p) => Math.min(p + 15, 85));
        }, 300);

        const resultCid = await uploadToPinata(selectedFile);
        clearInterval(progressTimer);
        setProgress(100);
        setCid(resultCid);
        onCidReceived(resultCid, selectedFile.name);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed");
      } finally {
        setUploading(false);
      }
    },
    [onCidReceived]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile) handleFile(droppedFile);
    },
    [handleFile]
  );

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => setIsDragging(false);

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setCid(null);
    setProgress(0);
    setError(null);
  };

  return (
    <div className="dash-card p-6 sm:p-7 space-y-5 border border-white/15 bg-gradient-to-br from-white/[0.04] to-transparent shadow-xl">
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <h3 className="text-xs uppercase font-bold tracking-wider text-white flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
          Task File IPFS Uploader
        </h3>
        {file && (
          <button
            onClick={reset}
            className="text-xs text-zinc-400 hover:text-white transition-colors bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded-lg border border-white/10"
          >
            Clear File
          </button>
        )}
      </div>

      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => fileInputRef.current?.click()}
        className={`
          border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center cursor-pointer transition-all duration-200
          ${
            isDragging
              ? "border-blue-400 bg-blue-500/15 shadow-[0_0_20px_rgba(59,130,246,0.2)]"
              : "border-white/20 bg-white/[0.03] hover:border-white/40 hover:bg-white/[0.06]"
          }
        `}
      >
        <input
          ref={fileInputRef}
          type="file"
          onChange={(e) => e.target.files?.[0] && handleFile(e.target.files[0])}
          className="hidden"
          accept="image/*,.pdf,.zip"
        />

        {!file ? (
          <div className="space-y-3">
            <div className="mx-auto w-11 h-11 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white shadow-inner">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M12 6v12m6-6H6" />
              </svg>
            </div>
            <div>
              <p className="text-xs text-white font-semibold">
                Drop input payload image here or{" "}
                <span className="text-blue-400 font-bold underline underline-offset-2">browse files</span>
              </p>
              <p className="text-[11px] text-zinc-400 mt-1">
                PNG, JPG, BMP • Automated Pinata IPFS Pinning
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-4 text-left">
            {preview ? (
              <img
                src={preview}
                alt="Preview"
                className="w-14 h-14 rounded-xl object-cover border-2 border-white/20 shadow-md"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-white">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs text-white font-bold truncate">
                {file.name}
              </p>
              <p className="text-[11px] text-zinc-300 font-mono mt-0.5">{formatSize(file.size)}</p>
            </div>
          </div>
        )}
      </div>

      {uploading && (
        <div className="space-y-2 animate-fade-in bg-white/[0.02] p-3 rounded-xl border border-white/10">
          <div className="flex justify-between text-xs text-zinc-300 font-medium">
            <span>Uploading payload to IPFS...</span>
            <span className="font-mono text-blue-400 font-bold">{progress}%</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-400 rounded-full transition-all duration-300 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {cid && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs flex items-center gap-3 animate-fade-in">
          <svg className="w-5 h-5 text-emerald-400 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] text-emerald-400 uppercase font-bold tracking-wider">IPFS CID Output</p>
            <p className="font-mono text-white font-medium text-xs truncate mt-0.5 bg-black/30 p-2 rounded-lg border border-emerald-500/20">{cid}</p>
          </div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 font-medium animate-fade-in">
          ⚠️ {error}
        </div>
      )}
    </div>
  );
}
