import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPostDetail } from "@/lib/post";
import { SaveButton } from "../../save-button";
import { Comments } from "./comments";
import { PhotoGallery } from "./photo-gallery";
import { Poll } from "./poll";

export const metadata = {
  title: "Post · closet",
};

export default function PostPage({
  params,
}: PageProps<"/community/post/[id]">) {
  return (
    <div className="min-h-screen bg-cream text-charcoal">
      <header className="border-b border-charcoal/10">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-5">
          <Link
            href="/community"
            className="text-xl font-semibold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            closet
          </Link>
          <Link
            href="/community"
            className="rounded-full border border-charcoal/30 px-4 py-2 text-sm font-semibold transition hover:bg-charcoal/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal"
          >
            Back to feed
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-10 md:py-14">
        {/* The post id is only known per request, so it's read inside Suspense. */}
        <Suspense fallback={<PostSkeleton />}>
          {params.then(({ id }) => (
            <PostSection postId={id} />
          ))}
        </Suspense>
      </main>
    </div>
  );
}

async function PostSection({ postId }: { postId: string }) {
  await connection();
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const post = await getPostDetail(postId, user.id);
  if (!post) {
    notFound();
  }

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_1fr] md:items-start lg:gap-14">
      <PhotoGallery
        imageUrls={post.imageUrls}
        occasionLabel={post.occasionLabel}
        authorUsername={post.author.username}
      />

      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
              <Link
                href={`/community/u/${post.author.username}`}
                className="flex flex-wrap items-baseline gap-x-2 rounded hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal"
              >
                <span className="font-semibold">{post.author.displayName}</span>
                <span className="text-charcoal/50">
                  @{post.author.username}
                </span>
              </Link>
              <span className="text-charcoal/40" aria-hidden="true">
                ·
              </span>
              <span className="text-charcoal/50">{post.postedAgo}</span>
            </p>
            <SaveButton
              postId={post.id}
              initialSaved={post.isSaved}
              variant="full"
            />
          </div>
          <h1 className="whitespace-pre-line font-display text-2xl leading-snug md:text-3xl">
            {post.caption}
          </h1>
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
        </div>

        {post.poll ? <Poll postId={post.id} poll={post.poll} /> : null}

        <div className="rounded-3xl border border-charcoal/10 bg-white/70 p-6 shadow-sm md:p-8">
          <Comments
            postId={post.id}
            threads={post.threads}
            commentCount={post.commentCount}
          />
        </div>
      </div>
    </div>
  );
}

function PostSkeleton() {
  return (
    <div
      className="grid animate-pulse gap-10 md:grid-cols-[1fr_1fr] lg:gap-14"
      aria-busy="true"
      aria-label="Loading post"
    >
      <div className="aspect-[4/5] rounded-3xl bg-charcoal/10" />
      <div className="flex flex-col gap-4">
        <div className="h-3 w-1/3 rounded-full bg-charcoal/10" />
        <div className="h-6 w-full rounded-full bg-charcoal/10" />
        <div className="h-6 w-2/3 rounded-full bg-charcoal/10" />
        <div className="mt-6 h-48 rounded-3xl bg-charcoal/10" />
      </div>
    </div>
  );
}
