"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useAccount, useSendTransaction, useWaitForTransactionReceipt } from "wagmi";
import { parseEther } from "viem";

interface Video {
  id: string;
  title: string;
  description?: string;
  filename: string;
  createdAt: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  user: {
    id: string;
    address: string;
    username?: string;
    avatar?: string;
  };
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
  user: {
    id: string;
    address: string;
    username?: string;
    avatar?: string;
  };
}

interface Donation {
  id: string;
  amount: string; // wei string
  txHash: string;
  message?: string | null;
  createdAt: string;
  sender: {
    address: string;
    username?: string;
    avatar?: string;
  };
}

export default function WatchPage() {
  const params = useParams();
  const router = useRouter();
  const { address } = useAccount();
  const [video, setVideo] = useState<Video | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [liked, setLiked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [donationAmount, setDonationAmount] = useState("");
  const [donationMessage, setDonationMessage] = useState("");
  const [showDonation, setShowDonation] = useState(false);
  const [donations, setDonations] = useState<Donation[]>([]);

  const { data: hash, sendTransaction } = useSendTransaction();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({ hash });

  const videoId = params.id as string;

  useEffect(() => {
    if (!videoId) return;
    (async () => {
      try {
        const res = await fetch(`http://localhost:4000/api/videos/${videoId}`);
        if (!res.ok) throw new Error("Video not found");
        const data = await res.json();
        setVideo(data.video);
        // Track view
        await fetch(`http://localhost:4000/api/videos/${videoId}/view`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: address || null,
            userAgent: navigator.userAgent,
          }),
        }).catch(() => {});
        // Load comments
        const commRes = await fetch(`http://localhost:4000/api/videos/${videoId}/comments`);
        const commData = await commRes.json();
        setComments(commData.comments || []);
        // Load donations (Super Chats)
        const donRes = await fetch(`http://localhost:4000/api/videos/${videoId}/donations`);
        if (donRes.ok) {
          const donData = await donRes.json();
          setDonations(donData.donations || []);
        }
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    })();
  }, [videoId, address]);

  async function toggleLike() {
    if (!address || !video) return;
    try {
      const res = await fetch(
        `http://localhost:4000/api/videos/${video.id}/like?address=${address}`,
        { method: "POST" }
      );
      const data = await res.json();
      if (data.success) {
        setLiked(data.liked);
        setVideo((v) =>
          v
            ? { ...v, likeCount: v.likeCount + (data.liked ? 1 : -1) }
            : null
        );
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function deleteVideo() {
    if (!address || !video || !confirm("Delete this video?")) return;
    try {
      const res = await fetch(
        `http://localhost:4000/api/videos/${video.id}?address=${address}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        router.push("/profile");
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function postComment(e: React.FormEvent) {
    e.preventDefault();
    if (!address || !commentText.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(
        `http://localhost:4000/api/videos/${videoId}/comments?address=${address}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: commentText }),
        }
      );
      const data = await res.json();
      if (data.success) {
        setComments((c) => [data.comment, ...c]);
        setCommentText("");
        setVideo((v) => (v ? { ...v, commentCount: v.commentCount + 1 } : null));
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  }

  async function deleteComment(commentId: string) {
    if (!address || !confirm("Delete this comment?")) return;
    try {
      const res = await fetch(
        `http://localhost:4000/api/comments/${commentId}?address=${address}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setComments((c) => c.filter((cm) => cm.id !== commentId));
        setVideo((v) => (v ? { ...v, commentCount: v.commentCount - 1 } : null));
      }
    } catch (e) {
      console.error(e);
    }
  }

  async function sendDonation() {
    if (!address || !video || !donationAmount) return;
    try {
      sendTransaction({
        to: video.user.address as `0x${string}`,
        value: parseEther(donationAmount),
      });
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    if (isConfirmed && hash && video) {
      (async () => {
        try {
          await fetch("http://localhost:4000/api/donations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              senderAddress: address,
              receiverAddress: video.user.address,
              videoId: video.id,
              amount: parseEther(donationAmount).toString(),
              txHash: hash,
              message: donationMessage || null,
            }),
          });
          setShowDonation(false);
          setDonationAmount("");
          setDonationMessage("");
          alert("Donation sent successfully!");
          // Refresh donations list
          const donRes = await fetch(`http://localhost:4000/api/videos/${video.id}/donations`);
          if (donRes.ok) {
            const donData = await donRes.json();
            setDonations(donData.donations || []);
          }
        } catch (e) {
          console.error(e);
        }
      })();
    }
  }, [isConfirmed, hash]);

  if (loading) return <main className="p-4 md:p-6">Loading...</main>;
  if (error || !video) return <main className="p-4 md:p-6">Error: {error || "Video not found"}</main>;

  return (
    <main className="p-4 md:p-6 max-w-6xl mx-auto space-y-4 md:space-y-6">
      <video
        controls
        className="w-full aspect-video bg-black rounded-lg shadow-lg"
        src={`http://localhost:4000/api/videos/file/${video.filename}`}
      />
      <div className="space-y-3 md:space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
          <h1 className="text-xl md:text-2xl font-bold">{video.title}</h1>
          {address === video.user.address && (
            <button
              onClick={deleteVideo}
              className="px-3 py-1.5 text-sm bg-red-600 text-white rounded hover:bg-red-700 self-start"
            >
              Delete Video
            </button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs md:text-sm text-gray-600">
          <div>
            {video.viewCount} views • {new Date(video.createdAt).toLocaleDateString()}
          </div>
          <div className="flex gap-2">
            <button
              onClick={toggleLike}
              disabled={!address}
              className={`px-3 py-1.5 md:px-4 md:py-2 rounded text-sm ${
                liked ? "bg-red-500 text-white" : "bg-gray-200"
              }`}
            >
              {liked ? "❤️" : "🤍"} {video.likeCount}
            </button>
            {address && address !== video.user.address && (
              <button
                onClick={() => setShowDonation(true)}
                className="px-4 py-2 bg-pink-600 text-white rounded-full text-sm md:text-base shadow hover:bg-pink-700"
                title="Send a Super Chat"
              >
                💖 Super Chat
              </button>
            )}
          </div>
        </div>

        {showDonation && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-md bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="bg-gradient-to-r from-pink-600 to-purple-600 text-white px-4 py-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Send a Super Chat</h3>
                  <button onClick={() => setShowDonation(false)} className="text-white/80 hover:text-white">✕</button>
                </div>
              </div>
              <div className="p-4 space-y-4">
                <div className="text-sm text-gray-600">Support {video.user.username || video.user.address.slice(0,8)} with a highlighted message.</div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: "0.005", color: "bg-blue-100 text-blue-700" },
                    { label: "0.01", color: "bg-green-100 text-green-700" },
                    { label: "0.05", color: "bg-yellow-100 text-yellow-800" },
                    { label: "0.1", color: "bg-orange-100 text-orange-800" },
                    { label: "0.5", color: "bg-pink-100 text-pink-800" },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      onClick={() => setDonationAmount(opt.label)}
                      className={`px-3 py-1.5 rounded-full text-xs md:text-sm ${opt.color}`}
                    >
                      {opt.label} ETH
                    </button>
                  ))}
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-gray-500">Amount (ETH)</label>
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    placeholder="0.01"
                    value={donationAmount}
                    onChange={(e) => setDonationAmount(e.target.value)}
                    className="w-full px-3 py-2 border rounded text-sm"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs text-gray-500">Your message</label>
                  <textarea
                    placeholder="Say something nice..."
                    value={donationMessage}
                    onChange={(e) => setDonationMessage(e.target.value)}
                    rows={3}
                    maxLength={140}
                    className="w-full px-3 py-2 border rounded text-sm resize-none"
                  />
                  <div className="text-right text-xs text-gray-400">{donationMessage.length}/140</div>
                </div>
                <button
                  onClick={sendDonation}
                  disabled={isConfirming || !donationAmount || Number(donationAmount) <= 0}
                  className="w-full px-4 py-2 bg-pink-600 text-white rounded hover:bg-pink-700 disabled:opacity-50 text-sm"
                >
                  {isConfirming ? "Confirming..." : `Send ${donationAmount || "0"} ETH`}
                </button>
                <div className="text-xs text-gray-500 text-center">Transaction will be recorded on-chain and shown below.</div>
              </div>
            </div>
          </div>
        )}

        <div className="border-t pt-3 md:pt-4">
          <div className="flex items-center gap-2 md:gap-3">
            {video.user.avatar && (
              <img src={video.user.avatar} className="w-8 h-8 md:w-10 md:h-10 rounded-full" alt="Avatar" />
            )}
            <div>
              <div className="text-sm md:text-base font-medium">
                {video.user.username || video.user.address.slice(0, 8)}
              </div>
              <div className="text-xs text-gray-500 truncate max-w-[200px] md:max-w-none">{video.user.address}</div>
            </div>
          </div>
          {video.description && (
            <p className="mt-3 md:mt-4 text-xs md:text-sm whitespace-pre-wrap">{video.description}</p>
          )}
        </div>
      </div>

      {/* Comments Section */}
      <div className="border-t pt-4 space-y-4">
        <h2 className="text-lg md:text-xl font-semibold">{video.commentCount} Comments</h2>
        
        {address ? (
          <form onSubmit={postComment} className="space-y-2">
            <textarea
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="w-full px-3 py-2 border rounded resize-none"
              rows={3}
              disabled={submitting}
            />
            <button
              type="submit"
              disabled={submitting || !commentText.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded disabled:opacity-50"
            >
              {submitting ? "Posting..." : "Comment"}
            </button>
          </form>
        ) : (
          <p className="text-sm text-gray-500">Connect your wallet to comment</p>
        )}

        <div className="space-y-3">
          {comments.map((comment) => (
            <div key={comment.id} className="border rounded p-3 space-y-2">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {comment.user.avatar && (
                    <img src={comment.user.avatar} className="w-8 h-8 rounded-full" />
                  )}
                  <div>
                    <div className="text-sm font-medium">
                      {comment.user.username || comment.user.address.slice(0, 8)}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(comment.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>
                {address === comment.user.address && (
                  <button
                    onClick={() => deleteComment(comment.id)}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
            </div>
          ))}
          {comments.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">No comments yet</p>
          )}
          {/* Super Chat highlight preview */}
          {isConfirmed && donationMessage && (
            <div className="mt-2 p-3 rounded-lg bg-gradient-to-r from-pink-100 to-purple-100 border">
              <div className="text-xs text-gray-600">Super Chat</div>
              <div className="text-sm font-semibold">{donationMessage}</div>
              <div className="text-xs text-gray-500">{donationAmount} ETH • {new Date().toLocaleString()}</div>
            </div>
          )}
        </div>
      </div>

      {/* Super Chats */}
      <div className="border-t pt-6 space-y-4">
        <h2 className="text-lg md:text-xl font-semibold flex items-center gap-2">Super Chats
          <span className="text-xs font-normal text-gray-500">({donations.length})</span>
        </h2>
        {donations.length === 0 && (
          <p className="text-sm text-gray-400">No Super Chats yet</p>
        )}
        <div className="space-y-3">
          {donations.map((d) => {
            // Convert wei string to ETH (simple manual division)
            let eth = "0";
            try {
              eth = (Number(d.amount) / 1e18).toString();
            } catch {}
            const ethNum = parseFloat(eth);
            const tier = ethNum >= 0.5 ? 'bg-pink-50 border-pink-300' : ethNum >= 0.1 ? 'bg-orange-50 border-orange-300' : ethNum >= 0.05 ? 'bg-yellow-50 border-yellow-300' : ethNum >= 0.01 ? 'bg-green-50 border-green-300' : 'bg-blue-50 border-blue-300';
            return (
              <div key={d.id} className={`border rounded-lg p-3 ${tier} shadow-sm`}> 
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    {d.sender.avatar && (
                      <img src={d.sender.avatar} className="w-6 h-6 rounded-full" />
                    )}
                    <div className="text-sm font-medium">
                      {d.sender.username || d.sender.address.slice(0,8)}
                    </div>
                  </div>
                  <div className="text-xs font-semibold text-pink-700">{ethNum.toFixed(4)} ETH</div>
                </div>
                {d.message && (
                  <p className="mt-1 text-sm font-semibold text-gray-800">{d.message}</p>
                )}
                <div className="text-xs text-gray-500 mt-1 flex items-center gap-2">
                  <span>{new Date(d.createdAt).toLocaleString()}</span>
                  <a href={`https://etherscan.io/tx/${d.txHash}`} target="_blank" rel="noreferrer" className="underline text-blue-600">tx</a>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
