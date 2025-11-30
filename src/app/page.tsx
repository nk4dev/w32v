import Link from "next/link";

export default function Page() {
  return (
    <div>
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white py-16 px-4 text-center">
        <h1 className="text-4xl md:text-5xl font-bold mb-4">
          Start New Creativity on <strong>Your Platform</strong>
        </h1>
        <h2 className="text-xl md:text-2xl mb-2">No spam</h2>
        <h2 className="text-xl md:text-2xl mb-2">No ads</h2>
        <h2 className="text-xl md:text-2xl mb-6">
          <strong>Yes creativity</strong>
        </h2>
        <div>
          <Link href="/signup" className="inline-block px-8 py-3 bg-white text-blue-600 font-semibold rounded-full hover:bg-gray-100 transition">
            Get Started
          </Link>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="flex items-center gap-3 mb-6">
          <h1 className="font-bold text-2xl md:text-3xl">🔥 Trending Videos</h1>
        </div>
        <VideoList />
      </div>
    </div>
  );
}

type Video = {
  id: string;
  title: string;
  description?: string;
  filename: string;
  viewCount: number;
  likeCount: number;
  createdAt: string;
  user: {
    address: string;
    username?: string;
    avatar?: string;
  };
};

async function getAllVideos(): Promise<Video[]> {
  try {
    const res = await fetch(`http://localhost:4000/api/videos/feed?limit=20`, {
      cache: "no-store",
    });

    if (!res.ok) {
      return [];
    }

    const data = await res.json();
    return data.videos || [];
  } catch (e) {
    console.error(e);
    return [];
  }
}

export async function VideoList() {
  const videos = await getAllVideos();

  if (videos.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p>No videos found. Be the first to upload!</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
      {videos.map((v) => (
        <article key={v.id} className="group cursor-pointer flex flex-col gap-2">
          <Link href={`/watch/${v.id}`} className="relative aspect-video rounded-xl overflow-hidden bg-gray-100">
            <video
              src={`http://localhost:4000/api/videos/file/${v.filename}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
              preload="metadata"
            />
            <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
              {/* Duration would go here if available */}
              LIVE
            </div>
          </Link>
          <div className="flex gap-3 items-start">
            <Link href={`/channel/${v.user.address}`} className="flex-shrink-0">
              <div className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden">
                {v.user.avatar ? (
                  <img src={v.user.avatar} className="w-full h-full object-cover" alt="" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-gray-500 text-xs">
                    {v.user.username?.[0] || v.user.address[2]}
                  </div>
                )}
              </div>
            </Link>
            <div className="flex flex-col">
              <Link href={`/watch/${v.id}`}>
                <h3 className="font-semibold text-base leading-tight line-clamp-2 text-gray-900 group-hover:text-blue-600 transition-colors">
                  {v.title}
                </h3>
              </Link>
              <Link href={`/channel/${v.user.address}`} className="text-sm text-gray-600 hover:text-gray-900 mt-1">
                {v.user.username || `${v.user.address.slice(0, 6)}...${v.user.address.slice(-4)}`}
              </Link>
              <div className="text-sm text-gray-600 flex items-center gap-1">
                <span>{v.viewCount.toLocaleString()} views</span>
                <span>•</span>
                <span>{new Date(v.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}