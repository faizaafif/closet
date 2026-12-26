"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { compressImage, MAX_INPUT_BYTES } from "@/lib/images";
import {
  MAX_CAPTION_LENGTH,
  MAX_IMAGES,
  MAX_POLL_OPTION_LENGTH,
  MAX_POLL_OPTIONS,
  MAX_TAGS,
  MIN_POLL_OPTIONS,
  OCCASIONS,
  POST_IMAGE_BUCKET,
  isOccasion,
  normalizeTag,
} from "@/lib/posts";

type SelectedImage = {
  id: string;
  blob: Blob;
  extension: "webp" | "jpg";
  previewUrl: string; // temporary blob: URL so we can show it before upload
};

type FormErrors = {
  images?: string;
  caption?: string;
  occasion?: string;
  tags?: string;
  poll?: string;
  form?: string;
};

const focusRing =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-charcoal";

export function NewPostForm() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [images, setImages] = useState<SelectedImage[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [caption, setCaption] = useState("");
  const [occasion, setOccasion] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitStatus, setSubmitStatus] = useState<string | null>(null);
  const [hasPoll, setHasPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState<string[]>(["", ""]);

  const isSubmitting = submitStatus !== null;
  const busy = isSubmitting || isProcessing;

  // Free the temporary preview URLs when leaving the page.
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  useEffect(() => {
    return () => {
      imagesRef.current.forEach((image) =>
        URL.revokeObjectURL(image.previewUrl),
      );
    };
  }, []);

  // ---------- Photos ----------

  const handleFilesSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ""; // allow picking the same file again later
    if (files.length === 0) return;

    const room = MAX_IMAGES - images.length;
    const accepted = files.slice(0, room);
    let problem: string | undefined =
      files.length > room
        ? `You can add up to ${MAX_IMAGES} photos.`
        : undefined;

    setIsProcessing(true);
    const added: SelectedImage[] = [];
    for (const file of accepted) {
      if (!file.type.startsWith("image/")) {
        problem = "Only image files can be added.";
        continue;
      }
      if (file.size > MAX_INPUT_BYTES) {
        problem = "That photo is over 20 MB. Try a smaller one.";
        continue;
      }
      try {
        const { blob, extension } = await compressImage(file);
        added.push({
          id: crypto.randomUUID(),
          blob,
          extension,
          previewUrl: URL.createObjectURL(blob),
        });
      } catch {
        // e.g. HEIC photos in browsers that can't read them
        problem = "Couldn't read that photo. Try a JPG or PNG.";
      }
    }
    setIsProcessing(false);

    if (added.length > 0) {
      setImages((current) => [...current, ...added]);
      setActiveIndex(images.length); // show the first newly added photo
    }
    setErrors((current) => ({ ...current, images: problem }));
  };

  const removeImage = (id: string) => {
    const image = images.find((item) => item.id === id);
    if (image) URL.revokeObjectURL(image.previewUrl);
    const remaining = images.filter((item) => item.id !== id);
    setImages(remaining);
    setActiveIndex((index) =>
      Math.min(index, Math.max(remaining.length - 1, 0)),
    );
  };

  // ---------- Tags ----------

  const addTag = (raw: string) => {
    const tag = normalizeTag(raw);
    setTagInput("");
    if (!tag || tags.includes(tag)) return;
    if (tags.length >= MAX_TAGS) {
      setErrors((current) => ({ ...current, tags: `Up to ${MAX_TAGS} tags.` }));
      return;
    }
    setTags((current) => [...current, tag]);
    setErrors((current) => ({ ...current, tags: undefined }));
  };

  const handleTagKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault(); // Enter would otherwise submit the form
      addTag(tagInput);
    } else if (
      event.key === "Backspace" &&
      tagInput === "" &&
      tags.length > 0
    ) {
      setTags((current) => current.slice(0, -1));
    }
  };

  // ---------- Submit ----------

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // A tag typed but not yet confirmed with Enter still counts.
    const pendingTag = normalizeTag(tagInput);
    const finalTags =
      pendingTag && !tags.includes(pendingTag) && tags.length < MAX_TAGS
        ? [...tags, pendingTag]
        : tags;

    const trimmedCaption = caption.trim();
    const nextErrors: FormErrors = {};
    if (images.length === 0) nextErrors.images = "Add at least one photo.";
    if (!trimmedCaption)
      nextErrors.caption = "Ask a question or describe the look.";
    else if (trimmedCaption.length > MAX_CAPTION_LENGTH)
      nextErrors.caption = `Keep it under ${MAX_CAPTION_LENGTH} characters.`;
    if (!isOccasion(occasion)) nextErrors.occasion = "Pick an occasion.";

    const finalPollOptions = pollOptions.map((option) => option.trim());
    if (hasPoll) {
      const lowered = finalPollOptions.map((option) => option.toLowerCase());
      if (finalPollOptions.some((option) => !option))
        nextErrors.poll = "Fill in every option, or remove the empty ones.";
      else if (new Set(lowered).size !== lowered.length)
        nextErrors.poll = "Each option needs to be different.";
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const supabase = createSupabaseBrowserClient();
    const uploadedPaths: string[] = [];
    let createdPostId: string | null = null;

    try {
      setSubmitStatus("Checking your session…");
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      // 1. Upload each photo into the user's own folder.
      for (const [index, image] of images.entries()) {
        setSubmitStatus(`Uploading photo ${index + 1} of ${images.length}…`);
        const path = `${user.id}/${crypto.randomUUID()}.${image.extension}`;
        const { error } = await supabase.storage
          .from(POST_IMAGE_BUCKET)
          .upload(path, image.blob, {
            contentType: image.blob.type,
            cacheControl: "31536000", // files never change, cache for a year
          });
        if (error) throw error;
        uploadedPaths.push(path);
      }

      // 2. Save the post. RLS checks it's really this user's post.
      setSubmitStatus("Sharing your post…");
      const { data: post, error } = await supabase
        .from("posts")
        .insert({
          caption: trimmedCaption,
          occasion,
          tags: finalTags,
          image_paths: uploadedPaths,
        })
        .select("id") // return the new post's id, needed for the poll
        .single();
      if (error) throw error;
      createdPostId = post.id;

      // 3. Save the poll options, if there's a poll.
      if (hasPoll) {
        const { error: pollError } = await supabase.from("poll_options").insert(
          finalPollOptions.map((label, position) => ({
            post_id: post.id,
            position,
            label,
          })),
        );
        if (pollError) throw pollError;
      }

      router.push("/community");
      router.refresh();
    } catch {
      // Don't leave a half-finished post or orphaned photos behind.
      if (createdPostId) {
        await supabase.from("posts").delete().eq("id", createdPostId);
      }
      if (uploadedPaths.length > 0) {
        await supabase.storage.from(POST_IMAGE_BUCKET).remove(uploadedPaths);
      }
      setErrors({ form: "Couldn't share your post. Please try again." });
      setSubmitStatus(null);
    }
  };

  const activeImage = images[activeIndex];

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-8 md:grid-cols-[1fr_1.05fr] md:items-start"
    >
      {/* ---------- Left: photos ---------- */}
      <section aria-labelledby="photos-heading" className="flex flex-col gap-4">
        <h2 id="photos-heading" className="sr-only">
          Photos
        </h2>

        <div className="relative overflow-hidden rounded-3xl bg-lilac/60 p-4 shadow-sm">
          {activeImage ? (
            // Next's <Image> can't optimise temporary blob: URLs, so a plain img is right here.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={activeImage.previewUrl}
              alt={`Photo ${activeIndex + 1} preview`}
              className="aspect-[4/5] w-full rounded-2xl bg-cream object-cover"
            />
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={busy}
              aria-describedby={errors.images ? "images-error" : "images-hint"}
              className={`flex aspect-[4/5] w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-charcoal/25 bg-cream/70 text-charcoal/70 transition hover:bg-cream ${focusRing}`}
            >
              <span className="font-display text-2xl text-charcoal">
                Add photos
              </span>
              <span className="text-sm">
                {isProcessing ? "Preparing photos…" : "Clothing first."}
              </span>
            </button>
          )}
        </div>

        {images.length > 0 ? (
          <ul className="grid grid-cols-4 gap-3" aria-label="Selected photos">
            {images.map((image, index) => (
              <li key={image.id} className="relative">
                <button
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Show photo ${index + 1}`}
                  aria-pressed={index === activeIndex}
                  className={`block w-full overflow-hidden rounded-xl ring-2 transition ${
                    index === activeIndex ? "ring-charcoal" : "ring-transparent"
                  } ${focusRing}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.previewUrl}
                    alt=""
                    className="aspect-square w-full object-cover"
                  />
                </button>
                <button
                  type="button"
                  onClick={() => removeImage(image.id)}
                  disabled={isSubmitting}
                  aria-label={`Remove photo ${index + 1}`}
                  className={`absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-charcoal text-xs text-cream shadow ${focusRing}`}
                >
                  ×
                </button>
              </li>
            ))}
            {images.length < MAX_IMAGES ? (
              <li>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={busy}
                  aria-label="Add more photos"
                  className={`flex aspect-square w-full items-center justify-center rounded-xl border-2 border-dashed border-charcoal/25 text-2xl text-charcoal/60 transition hover:bg-charcoal/5 ${focusRing}`}
                >
                  {isProcessing ? "…" : "+"}
                </button>
              </li>
            ) : null}
          </ul>
        ) : null}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFilesSelected}
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
        />

        {errors.images ? (
          <p id="images-error" className="text-xs text-peach" role="alert">
            {errors.images}
          </p>
        ) : (
          <p id="images-hint" className="text-xs text-charcoal/60">
            Up to {MAX_IMAGES} photos.
          </p>
        )}
      </section>

      {/* ---------- Right: details ---------- */}
      <section
        aria-label="Post details"
        className="flex flex-col gap-6 rounded-3xl border border-charcoal/10 bg-white/70 p-6 shadow-sm md:p-8"
      >
        <div className="flex flex-col gap-2">
          <label htmlFor="caption" className="text-sm font-semibold">
            Styling question
          </label>
          <textarea
            id="caption"
            value={caption}
            onChange={(event) => setCaption(event.target.value)}
            rows={5}
            maxLength={MAX_CAPTION_LENGTH}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.caption)}
            aria-describedby={
              errors.caption ? "caption-error caption-count" : "caption-count"
            }
            placeholder="How would you style these wide-leg trousers for the office?"
            className={`w-full resize-y rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-3 text-sm leading-6 ${focusRing}`}
          />
          <div className="flex items-start justify-between gap-4">
            {errors.caption ? (
              <p id="caption-error" className="text-xs text-peach" role="alert">
                {errors.caption}
              </p>
            ) : (
              <span />
            )}
            <span
              id="caption-count"
              className="shrink-0 text-xs text-charcoal/50"
            >
              {caption.length}/{MAX_CAPTION_LENGTH}
            </span>
          </div>
        </div>

        <fieldset
          className="flex flex-col gap-3"
          aria-describedby={errors.occasion ? "occasion-error" : undefined}
        >
          <legend className="mb-3 text-sm font-semibold">Occasion</legend>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map((item) => (
              <label
                key={item.value}
                className="cursor-pointer rounded-full border border-charcoal/20 px-4 py-2 text-sm transition hover:bg-charcoal/5 has-[:checked]:border-charcoal has-[:checked]:bg-charcoal has-[:checked]:text-cream has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-charcoal"
              >
                <input
                  type="radio"
                  name="occasion"
                  value={item.value}
                  checked={occasion === item.value}
                  onChange={() => {
                    setOccasion(item.value);
                    setErrors((current) => ({
                      ...current,
                      occasion: undefined,
                    }));
                  }}
                  disabled={isSubmitting}
                  className="sr-only"
                />
                {item.label}
              </label>
            ))}
          </div>
          {errors.occasion ? (
            <p id="occasion-error" className="text-xs text-peach" role="alert">
              {errors.occasion}
            </p>
          ) : null}
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor="tag-input" className="text-sm font-semibold">
            Tags{" "}
            <span className="font-normal text-charcoal/50">(optional)</span>
          </label>
          <div
            className={`flex flex-wrap items-center gap-2 rounded-2xl border border-charcoal/20 bg-cream/70 px-3 py-2 focus-within:outline focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-charcoal`}
          >
            {tags.map((tag) => (
              <span
                key={tag}
                className="flex items-center gap-1 rounded-full bg-sage/80 py-1 pl-3 pr-1 text-xs font-semibold"
              >
                #{tag}
                <button
                  type="button"
                  onClick={() =>
                    setTags((current) => current.filter((t) => t !== tag))
                  }
                  disabled={isSubmitting}
                  aria-label={`Remove tag ${tag}`}
                  className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-charcoal/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-charcoal"
                >
                  ×
                </button>
              </span>
            ))}
            {tags.length < MAX_TAGS ? (
              <input
                id="tag-input"
                value={tagInput}
                onChange={(event) => setTagInput(event.target.value)}
                onKeyDown={handleTagKeyDown}
                onBlur={() => tagInput && addTag(tagInput)}
                disabled={isSubmitting}
                aria-describedby={errors.tags ? "tags-error" : "tags-hint"}
                placeholder={
                  tags.length === 0 ? "linen, thrifted, y2k" : "Add another"
                }
                className="min-w-32 flex-1 bg-transparent py-1 text-sm focus:outline-none"
              />
            ) : null}
          </div>
          {errors.tags ? (
            <p id="tags-error" className="text-xs text-peach" role="alert">
              {errors.tags}
            </p>
          ) : (
            <p id="tags-hint" className="text-xs text-charcoal/60">
              Press Enter or comma to add. Up to {MAX_TAGS}.
            </p>
          )}
        </div>

        <fieldset
          className="flex flex-col gap-3"
          aria-describedby={errors.poll ? "poll-error" : undefined}
        >
          <legend className="sr-only">Poll</legend>
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="text-sm font-semibold">
              Add a poll{" "}
              <span className="font-normal text-charcoal/50">(optional)</span>
            </span>
            <input
              type="checkbox"
              checked={hasPoll}
              onChange={(event) => {
                setHasPoll(event.target.checked);
                setErrors((current) => ({ ...current, poll: undefined }));
              }}
              disabled={isSubmitting}
              className="peer sr-only"
            />
            {/* Toggle switch drawn from the hidden checkbox's state */}
            <span
              aria-hidden="true"
              className="relative h-6 w-11 shrink-0 rounded-full bg-charcoal/20 transition peer-checked:bg-charcoal peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-charcoal after:absolute after:left-1 after:top-1 after:h-4 after:w-4 after:rounded-full after:bg-cream after:transition peer-checked:after:translate-x-5"
            />
          </label>

          {hasPoll ? (
            <div className="flex flex-col gap-2">
              <p className="text-xs text-charcoal/60">
                Your styling question is the poll question. People see results
                after they vote.
              </p>
              {pollOptions.map((option, index) => (
                <div key={index} className="flex items-center gap-2">
                  <label htmlFor={`poll-option-${index}`} className="sr-only">
                    Option {index + 1}
                  </label>
                  <input
                    id={`poll-option-${index}`}
                    value={option}
                    onChange={(event) =>
                      setPollOptions((current) =>
                        current.map((value, i) =>
                          i === index ? event.target.value : value,
                        ),
                      )
                    }
                    maxLength={MAX_POLL_OPTION_LENGTH}
                    disabled={isSubmitting}
                    placeholder={
                      index === 0
                        ? "e.g. Sneakers"
                        : index === 1
                          ? "e.g. Loafers"
                          : `Option ${index + 1}`
                    }
                    className={`w-full rounded-2xl border border-charcoal/20 bg-cream/70 px-4 py-2.5 text-sm ${focusRing}`}
                  />
                  {pollOptions.length > MIN_POLL_OPTIONS ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPollOptions((current) =>
                          current.filter((_, i) => i !== index),
                        )
                      }
                      disabled={isSubmitting}
                      aria-label={`Remove option ${index + 1}`}
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-charcoal/60 hover:bg-charcoal/5 ${focusRing}`}
                    >
                      ×
                    </button>
                  ) : null}
                </div>
              ))}
              {pollOptions.length < MAX_POLL_OPTIONS ? (
                <button
                  type="button"
                  onClick={() => setPollOptions((current) => [...current, ""])}
                  disabled={isSubmitting}
                  className={`self-start rounded-full px-3 py-1.5 text-sm font-semibold text-charcoal/70 hover:bg-charcoal/5 ${focusRing}`}
                >
                  + Add option
                </button>
              ) : null}
              {errors.poll ? (
                <p id="poll-error" className="text-xs text-peach" role="alert">
                  {errors.poll}
                </p>
              ) : null}
            </div>
          ) : null}
        </fieldset>

        {errors.form ? (
          <p className="rounded-2xl bg-peach/20 px-4 py-3 text-sm" role="alert">
            {errors.form}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={busy}
          className={`rounded-full bg-charcoal px-6 py-3 text-sm font-semibold text-cream transition hover:bg-charcoal/90 disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`}
        >
          {submitStatus ?? "Share post"}
        </button>
        <p className="sr-only" aria-live="polite">
          {submitStatus ?? ""}
        </p>
      </section>
    </form>
  );
}
