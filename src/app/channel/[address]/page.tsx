import Link from "next/link";
import { notFound } from "next/navigation";
import MembershipTiers from "../../../components/MembershipTiers";

type UserProfile = {
    id: string;
    address: string;
    username?: string;
    bio?: string;
    avatar?: string;
    createdAt: string;
    subscriberCount: number;
    _count: {
        videos: number;
    };
};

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

async function getProfile(address: string): Promise<UserProfile | null> {
    try {
        const res = await fetch(`http://localhost:4000/api/users/${address}`, {
            cache: "no-store",
        });
        if (!res.ok) return null;
        const data = await res.json();
        return data.user;
    } catch (e) {
        console.error(e);
        return null;
    }
}

async function getUserVideos(address: string): Promise<Video[]> {
    try {
        const res = await fetch(`http://localhost:4000/api/videos?address=${address}`, {
            cache: "no-store",
        });
        if (!res.ok) return [];
        const data = await res.json();
        return data.videos || [];
    } catch (e) {
        console.error(e);
        return [];
    }
}

export default async function ChannelPage({ params }: { params: Promise<{ address: string }> }) {
    const { address } = await params;
    const profile = await getProfile(address);
    const videos = await getUserVideos(address);

    if (!profile) {
        notFound();
    }

    return (
        <div className="max-w-7xl mx-auto p-6">
            {/* Profile Header */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
                <div className="flex flex-col md:flex-row items-center md:items-start gap-8">
                    <div className="w-32 h-32 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border-4 border-white shadow-lg">
                        {profile.avatar ? (
                            <img src={profile.avatar} alt={profile.username || "User"} className="w-full h-full object-cover" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-4xl text-gray-400 font-bold bg-gray-50">
                                {profile.username?.[0]?.toUpperCase() || address[2]}
                            </div>
                        )}
                    </div>

                    <div className="flex-1 text-center md:text-left">
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            {profile.username || `User ${address.slice(0, 6)}...${address.slice(-4)}`}
                        </h1>
                        <p className="text-gray-500 font-mono text-sm mb-4 bg-gray-50 inline-block px-3 py-1 rounded-full">
                            {address}
                        </p>

                        {profile.bio && (
                            <p className="text-gray-600 mb-6 max-w-2xl">
                                {profile.bio}
                            </p>
                        )}

                        <div className="flex items-center justify-center md:justify-start gap-8 border-t border-gray-100 pt-6">
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900">{profile.subscriberCount}</div>
                                <div className="text-sm text-gray-500">Subscribers</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900">{profile._count.videos}</div>
                                <div className="text-sm text-gray-500">Videos</div>
                            </div>
                            <div className="text-center">
                                <div className="text-2xl font-bold text-gray-900">
                                    {new Date(profile.createdAt).getFullYear()}
                                </div>
                                <div className="text-sm text-gray-500">Joined</div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3">
                        <a href="#membership" className="px-6 py-2.5 bg-blue-600 text-white font-semibold rounded-full hover:bg-blue-700 transition shadow-sm hover:shadow-md cursor-pointer">
                            Become a Member
                        </a>
                    </div>
                </div>
            </div>

            {/* Membership Section */}
            <div id="membership">
                <MembershipTiers creatorAddress={address} />
            </div>

            {/* Videos Grid */}
            <h2 className="text-2xl font-bold mb-6">Videos</h2>
            {videos.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {videos.map((v) => (
                        <article key={v.id} className="group cursor-pointer flex flex-col gap-2">
                            <Link href={`/watch/${v.id}`} className="relative aspect-video rounded-xl overflow-hidden bg-gray-100 shadow-sm group-hover:shadow-md transition-all">
                                <video
                                    src={`http://localhost:4000/api/videos/file/${v.filename}`}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    preload="metadata"
                                />
                                <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded-md backdrop-blur-sm">
                                    LIVE
                                </div>
                            </Link>
                            <div className="flex gap-3 items-start mt-1">
                                <div className="flex flex-col">
                                    <Link href={`/watch/${v.id}`}>
                                        <h3 className="font-semibold text-base leading-tight line-clamp-2 text-gray-900 group-hover:text-blue-600 transition-colors">
                                            {v.title}
                                        </h3>
                                    </Link>
                                    <div className="text-sm text-gray-500 mt-1 flex items-center gap-2">
                                        <span>{v.viewCount.toLocaleString()} views</span>
                                        <span className="w-1 h-1 rounded-full bg-gray-300"></span>
                                        <span>{new Date(v.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            ) : (
                <div className="text-center py-20 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                    <p className="text-gray-500 text-lg">No videos uploaded yet</p>
                </div>
            )}
        </div>
    );
}
