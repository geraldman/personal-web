"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type {
  CategoryRow,
  ProjectCategory,
  ProjectRow,
  ProjectStatus,
  SkillRow,
} from "@/lib/cms-types";
import {
  createProject,
  deleteProject,
  updateProject,
} from "@/lib/actions/projects";
import { MediaUploader } from "@/components/shared/MediaUploader";
import { RevalidateBanner } from "@/components/shared/RevalidateBanner";
import { GalleryUploader } from "@/components/projects/GalleryUploader";
import { StackPicker } from "@/components/projects/StackPicker";
import { Select } from "@/components/shared/Select";
import { Spinner } from "@/components/shared/Spinner";

interface ProjectFormProps {
  mode: "create" | "edit";
  initialProject?: ProjectRow | null;
  initialSkillKeys?: string[];
  allSkills: SkillRow[];
  categories: CategoryRow[];
  defaultSortOrder?: number;
}

const INPUT_CLASS =
  "min-h-[42px] w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]";

export function ProjectForm({
  mode,
  initialProject,
  initialSkillKeys = [],
  allSkills,
  categories,
  defaultSortOrder = 0,
}: ProjectFormProps) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [title, setTitle] = useState(initialProject?.title ?? "");
  const [id, setId] = useState(initialProject?.id ?? "");
  const [slugTouched, setSlugTouched] = useState(isEdit);
  const [category, setCategory] = useState<ProjectCategory>(
    initialProject?.category ?? categories[0]?.slug ?? "",
  );
  const [status, setStatus] = useState<ProjectStatus>(
    (initialProject?.status as ProjectStatus) ?? "in-progress",
  );
  const [description, setDescription] = useState(initialProject?.description ?? "");
  const [previewImage, setPreviewImage] = useState(initialProject?.preview_image ?? "");
  const [previewImages, setPreviewImages] = useState<string[]>(
    initialProject?.preview_images ?? [],
  );
  const [previewGif, setPreviewGif] = useState(initialProject?.preview_gif ?? "");
  const [previewVideo, setPreviewVideo] = useState(initialProject?.preview_video ?? "");
  const [skillKeys, setSkillKeys] = useState<string[]>(initialSkillKeys);
  const [githubUrl, setGithubUrl] = useState(initialProject?.github_url ?? "");
  const [liveUrl, setLiveUrl] = useState(initialProject?.live_url ?? "");
  const [writeupUrl, setWriteupUrl] = useState(initialProject?.writeup_url ?? "");
  const [devpostUrl, setDevpostUrl] = useState(initialProject?.devpost_url ?? "");
  const [sortOrder, setSortOrder] = useState(
    initialProject?.sort_order ?? defaultSortOrder,
  );
  const [isPublished, setIsPublished] = useState(initialProject?.is_published ?? false);

  const [submitting, setSubmitting] = useState<"save" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const busy = submitting !== null;

  const categoryOptions = categories.map((c) => ({ value: c.slug, label: c.label }));
  if (
    initialProject?.category &&
    !categories.some((c) => c.slug === initialProject.category)
  ) {
    categoryOptions.push({
      value: initialProject.category,
      label: initialProject.category,
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (categories.length === 0) {
      setError("Create a category on /projects#categories before saving.");
      return;
    }
    setSubmitting("save");
    setError(null);
    setSavedMsg(null);

    try {
      const payload = {
        id,
        title,
        description,
        category,
        status,
        preview_image: previewImage || null,
        preview_images: previewImages,
        preview_gif: previewGif || null,
        preview_video: previewVideo || null,
        github_url: githubUrl || null,
        live_url: liveUrl || null,
        writeup_url: writeupUrl || null,
        devpost_url: devpostUrl || null,
        sort_order: sortOrder,
        is_published: isPublished,
        skill_keys: skillKeys,
      };

      const res = isEdit ? await updateProject(payload) : await createProject(payload);
      if (!res.ok) {
        setError(res.error);
        return;
      }

      if (res.revalidateWarning) setWarning(res.revalidateWarning);

      if (!isEdit) {
        router.push(`/projects/${res.data.id}`);
        router.refresh();
      } else {
        setSavedMsg("Project saved.");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleDelete() {
    if (!initialProject) return;
    if (!window.confirm(`Delete project "${initialProject.title}" permanently?`)) return;
    setSubmitting("delete");
    setError(null);
    try {
      const res = await deleteProject(initialProject.id);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete project.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <RevalidateBanner warning={warning} onDismiss={() => setWarning(null)} />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              if (!isEdit && !slugTouched) {
                setId(
                  next
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-+|-+$/g, ""),
                );
              }
            }}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Slug (id)
          </label>
          <input
            type="text"
            required
            readOnly={isEdit}
            value={id}
            onChange={(e) => {
              setSlugTouched(true);
              setId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
            }}
            className={`${INPUT_CLASS} font-mono text-xs`}
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label className="block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
              Category
            </label>
            <Link
              href="/projects#categories"
              className="text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]"
            >
              Manage →
            </Link>
          </div>
          <Select
            surface="surface"
            ariaLabel="Project category"
            value={category}
            onChange={(val) => setCategory(val as ProjectCategory)}
            disabled={categoryOptions.length === 0}
            placeholder="No categories available"
            options={categoryOptions}
          />
          {categories.length === 0 && (
            <p className="mt-1.5 text-xs text-[var(--color-warning)]">
              No project categories exist yet. Create a category on{" "}
              <Link
                href="/projects#categories"
                className="underline hover:text-[var(--color-text-primary)]"
              >
                /projects#categories
              </Link>{" "}
              first.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Status
          </label>
          <Select
            surface="surface"
            ariaLabel="Project status"
            value={status}
            onChange={(val) => setStatus(val as ProjectStatus)}
            options={[
              { value: "live", label: "live" },
              { value: "in-progress", label: "in-progress" },
              { value: "archived", label: "archived" },
            ]}
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
          Description
        </label>
        <textarea
          required
          rows={8}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-[var(--color-border-hover)]"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <MediaUploader
          slot="project-image"
          entitySlug={id || "project"}
          value={previewImage}
          onChange={setPreviewImage}
          label="Cover Image (Optional, 1920px WebP)"
        />
        <MediaUploader
          slot="project-gif"
          entitySlug={id || "project"}
          value={previewGif}
          onChange={setPreviewGif}
          label="Hover GIF (Optional, max 10 MB)"
        />
      </div>

      <MediaUploader
        slot="project-video"
        entitySlug={id || "project"}
        value={previewVideo}
        onChange={setPreviewVideo}
        label="Preview Video (Optional MP4/WebM, autoplays when visible, max 20 MB)"
      />

      <GalleryUploader
        entitySlug={id || "project"}
        images={previewImages}
        onChange={setPreviewImages}
      />

      <StackPicker
        allSkills={allSkills}
        selectedKeys={skillKeys}
        onChange={setSkillKeys}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            GitHub URL
          </label>
          <input
            type="text"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Live URL
          </label>
          <input
            type="text"
            value={liveUrl}
            onChange={(e) => setLiveUrl(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Writeup URL
          </label>
          <input
            type="text"
            value={writeupUrl}
            onChange={(e) => setWriteupUrl(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Devpost URL
          </label>
          <input
            type="text"
            value={devpostUrl}
            onChange={(e) => setDevpostUrl(e.target.value)}
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-6">
        <div className="w-36">
          <label className="mb-1.5 block text-xs uppercase tracking-wider text-[var(--color-text-secondary)]">
            Sort Order
          </label>
          <input
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
            className={INPUT_CLASS}
          />
        </div>

        <label className="mt-5 flex items-center gap-2 text-sm text-[var(--color-text-secondary)]">
          <input
            type="checkbox"
            checked={isPublished}
            onChange={(e) => setIsPublished(e.target.checked)}
          />
          Published on live site
        </label>
      </div>

      {error && <p className="text-sm text-[var(--color-danger)]">{error}</p>}
      {savedMsg && <p className="text-sm text-[var(--color-success)]">{savedMsg}</p>}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
        {isEdit ? (
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border)] px-4 text-sm text-[var(--color-danger)] hover:border-[var(--color-danger)] disabled:opacity-50"
          >
            {submitting === "delete" && <Spinner size="xs" />}
            <span>{submitting === "delete" ? "Deleting..." : "Delete Project"}</span>
          </button>
        ) : (
          <span />
        )}

        <button
          type="submit"
          disabled={busy || categories.length === 0}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-md border border-[var(--color-border-hover)] bg-[var(--color-surface-hover)] px-5 text-sm font-medium text-[var(--color-text-primary)] disabled:opacity-50"
        >
          {submitting === "save" && <Spinner size="xs" />}
          <span>{submitting === "save" ? "Saving..." : isEdit ? "Save Changes" : "Create Project"}</span>
        </button>
      </div>
    </form>
  );
}
