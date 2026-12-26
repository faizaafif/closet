import Image from "next/image";
import Link from "next/link";
import type { FeedPost } from "@/lib/feed";
import { SaveButton } from "./save-button";

type PostCardProps = {
  post: FeedPost;
  // Load the first few cards' photos straight away: they're on screen
  // immediately. The rest load lazily as you scroll.
  eager?: boolean;
};

export function PostCard({ post, eager = false }: PostCardProps) {
  const extraPhotos = post.imageUrls.length - 1;

  return (
    // The card is one link to the post page. The Save button sits on top
    // of it as a sibling, because a button inside a link isn't valid HTML.
    <div className="relative flex w-full">
      <Link
        href={`/community/post/${post.id}`}
        className="group flex w-full flex-col overflow-hidden rounded-3xl border border-charcoal/10 bg-white/70 shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
      >
        <article className="flex flex-1 flex-col">
          <div className="relative aspect-[4/5] bg-lilac/40">
            <Image
              src={post.imageUrls[0]}
              alt={`Outfit photo shared by @${post.author.username}`}
              fill
              loading={eager ? "eager" : "lazy"}
              sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 100vw"
              className="object-cover transition duration-300 group-hover:scale-[1.02]"
            />
            <span className="absolute left-4 top-4 rounded-full bg-cream/90 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]">
              {post.occasionLabel}
            </span>
            {extraPhotos > 0 ? (
              <span className="absolute right-4 top-4 rounded-full bg-charcoal/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-cream">
                +{extraPhotos} {extraPhotos === 1 ? "photo" : "photos"}
              </span>
            ) : null}
          </div>

          <div className="flex flex-1 flex-col gap-3 p-5">
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <span className="font-semibold">{post.author.displayName}</span>
              <span className="text-charcoal/50">@{post.author.username}</span>
              <span className="text-charcoal/40" aria-hidden="true">
                ·
              </span>
              <span className="text-charcoal/50">{post.postedAgo}</span>
            </p>

            <p className="line-clamp-3 text-sm leading-6 text-charcoal/80">
              {post.caption}
            </p>

            {post.tags.length > 0 ? (
              <ul className="flex flex-wrap gap-2" aria-label="Tags">
                {post.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-full bg-sage/70 px-3 py-1 text-xs font-semibold"
                  >
                    #{tag}
                  </li>
                ))}
              </ul>
            ) : null}

            <p className="mt-auto flex items-center gap-3 pr-12 pt-1 text-xs font-semibold text-charcoal/60">
              {post.hasPoll ? (
                <span className="rounded-full bg-lilac/70 px-2.5 py-0.5 text-charcoal">
                  Poll
                </span>
              ) : null}
              <span>
                {post.commentCount === 0
                  ? "Be the first to comment"
                  : `${post.commentCount} ${post.commentCount === 1 ? "comment" : "comments"}`}
              </span>
            </p>
          </div>
        </article>
      </Link>
      <div className="absolute bottom-4 right-4">
        <SaveButton postId={post.id} initialSaved={post.isSaved} />
      </div>
    </div>
  );
}
