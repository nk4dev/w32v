"use client";
import { useAccount } from "wagmi";
import { useEffect, useState } from "react";

interface Video {
  id: string;
  title: string;
  description?: string;
  originalName: string;
  filename: string;
  createdAt: string;
  size: number | null;
  viewCount: number;
  likeCount: number;
}

export default function ProfilePage() {
  const { address, isConnected } = useAccount();
  const [videos, setVideos] = useState<Video[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!address) return;
    (async () => {
      try {
        const res = await fetch(`http://localhost:4000/api/videos?address=${address}`);
        const data = await res.json();
        setVideos(data.videos || []);
      } catch (e: any) {
        console.error(e);
      }
    })();
  }, [address]);

  async function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formEl = e.currentTarget;
    const fileInput = formEl.elements.namedItem("video") as HTMLInputElement;
    const titleInput = formEl.elements.namedItem("title") as HTMLInputElement;
    const descInput = formEl.elements.namedItem("description") as HTMLTextAreaElement;
    if (!fileInput.files?.length || !address) return;
    const file = fileInput.files[0];
    const formData = new FormData();
    formData.append("file", file);
    formData.append("address", address);
    formData.append("title", titleInput.value);
    if (descInput.value) formData.append("description", descInput.value);
    setUploading(true);
    try {
      const res = await fetch("http://localhost:4000/api/videos/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setVideos((v) => [data.video, ...v]);
      formEl.reset();
    } catch (e: any) {
      setError(e.message);
    } finally {
      setUploading(false);
    }
  }

  async function deleteVideo(videoId: string) {
    if (!address || !confirm("Delete this video?")) return;
    try {
      const res = await fetch(
        `http://localhost:4000/api/videos/${videoId}?address=${address}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setVideos((v) => v.filter((vid) => vid.id !== videoId));
      }
    } catch (e) {
      console.error(e);
    }
  }

  if (!mounted) {
    return (
      <main className="p-6 space-y-6">
        <h1 className="text-2xl font-bold">Profile</h1>
        <div className="text-sm text-gray-400">Loading...</div>
      </main>
    );
  }

  return (
    <main className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      <h1 className="text-2xl md:text-3xl font-bold">Profile & Upload</h1>
      {!isConnected && <p className="text-sm text-gray-600">Connect your wallet to upload and manage videos.</p>}
      {isConnected && (
        <div className="space-y-6">
          <div className="text-xs md:text-sm text-gray-600 font-mono truncate">Wallet: {address}</div>
          <div className="bg-white border rounded-lg p-4 md:p-6 shadow-sm">
            <h2 className="text-lg md:text-xl font-semibold mb-4">Upload New Video</h2>
            <form onSubmit={handleUpload} className="space-y-3">
              <div>
                <label className="block text-xs md:text-sm font-medium mb-1">Title</label>
                <input
                  type="text"
                  name="title"
                  placeholder="Give your video a title"
                  className="w-full px-3 py-2 border rounded text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs md:text-sm font-medium mb-1">Description</label>
                <textarea
                  name="description"
                  placeholder="Describe your video (optional)"
                  className="w-full px-3 py-2 border rounded text-sm resize-none"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-xs md:text-sm font-medium mb-1">Video File</label>
                <input type="file" name="video" accept="video/*" className="text-sm" required />
              </div>
              <button
                type="submit"
                disabled={uploading}
                className="w-full md:w-auto px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 text-sm md:text-base"
              >
                {uploading ? "Uploading..." : "Upload Video"}
              </button>
            </form>
            {error && <p className="text-red-600 text-sm mt-3">{error}</p>}
          </div>
          <div>
            <h2 className="text-lg md:text-xl font-semibold mb-4">Your Videos ({videos.length})</h2>
            {videos.length === 0 && (
              <div className="text-center py-12 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">No videos uploaded yet.</p>
                <p className="text-xs text-gray-400 mt-1">Upload your first video above to get started!</p>
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {videos.map((v) => (
                <div key={v.id} className="border rounded-lg overflow-hidden bg-white shadow-sm hover:shadow-md transition-shadow">
                  <a href={`/watch/${v.id}`} className="block">
                    <div className="aspect-video bg-black relative">
                      <video
                        src={`http://localhost:4000/api/videos/file/${v.filename}`}
                        className="w-full h-full object-cover"
                        preload="metadata"
                      />
                      <div className="absolute bottom-2 right-2 bg-black/70 text-white text-xs px-2 py-0.5 rounded">
                        {v.viewCount} views
                      </div>
                    </div>
                  </a>
                  <div className="p-3 space-y-2">
                    <a href={`/watch/${v.id}`} className="block">
                      <h3 className="font-medium text-sm md:text-base line-clamp-2 hover:text-blue-600">{v.title}</h3>
                    </a>
                    <div className="flex items-center justify-between text-xs text-gray-500">
                      <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                      <span>❤️ {v.likeCount}</span>
                    </div>
                    <div className="flex gap-2 pt-2 border-t">
                      <a
                        href={`/watch/${v.id}`}
                        className="flex-1 text-center px-3 py-1.5 text-xs md:text-sm bg-blue-50 text-blue-600 rounded hover:bg-blue-100"
                      >
                        Watch
                      </a>
                      <button
                        onClick={() => deleteVideo(v.id)}
                        className="flex-1 text-center px-3 py-1.5 text-xs md:text-sm bg-red-50 text-red-600 rounded hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
