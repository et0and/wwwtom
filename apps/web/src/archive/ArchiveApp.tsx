import { Errored, For, Loading, Show, createSignal, onSettled } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation, useQuery } from "@tanstack/solid-query";
import { HttpStatus } from "@tom/constants/http";
import type { ArchiveDocument } from "@tom/schemas/archive";
import { HttpError } from "@tom/types/errors";
import { Banner } from "@tom/ui/banner";
import { Button, LinkButton } from "@tom/ui/button";
import { Field } from "@tom/ui/field";
import { Input } from "@tom/ui/input";
import { Loader } from "@tom/ui/loader";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { queryClient } from "~/data/query-client";
import { FRAME_SESSION_QUERY_KEY } from "~/frame/api";
import { FrameLoadError } from "~/frame/FrameLoadError";
import { FrameSessionBar } from "~/frame/FrameSessionBar";
import { FrameSignIn } from "~/frame/FrameSignIn";
import {
  ARCHIVE_DOCUMENTS_QUERY_KEY,
  ARCHIVE_STATS_QUERY_KEY,
  ARCHIVE_TAGS_QUERY_KEY,
  deleteDocument,
  fileUrl,
  listDocuments,
  listTags,
  loadArchiveSession,
  loadStats,
  updateDocument,
  uploadDocument,
} from "./api";
import { styles } from "./archive.stylex";

const invalidateArchive = (): void => {
  void queryClient.invalidateQueries({ queryKey: ARCHIVE_DOCUMENTS_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: ARCHIVE_TAGS_QUERY_KEY });
  void queryClient.invalidateQueries({ queryKey: ARCHIVE_STATS_QUERY_KEY });
};

// oxlint-disable-next-line anti-slop/no-unknown-parameters -- Solid's Errored hands back unknown; the instanceof check is the parse
const isForbidden = (error: unknown): boolean =>
  error instanceof HttpError && error.status === HttpStatus.Forbidden;

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
};

const splitTags = (value: string): Array<string> =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "");

export function ArchiveApp() {
  const [isHydrated, setIsHydrated] = createSignal(false);
  onSettled(() => {
    setIsHydrated(true);
  });

  return (
    <Show when={isHydrated()} fallback={<Loader />}>
      <ArchiveContent />
    </Show>
  );
}

function ArchiveContent() {
  const sessionQuery = useQuery(() => ({
    queryKey: FRAME_SESSION_QUERY_KEY,
    queryFn: loadArchiveSession,
    retry: false,
  }));

  return (
    <div {...stylex.attrs(styles.stack)}>
      <Loading fallback={<Loader />}>
        <Errored
          fallback={(error) => (
            <FrameLoadError
              title="Could not load your session"
              message={errorMessage(error())}
              onRetry={() => void sessionQuery.refetch()}
            />
          )}
        >
          <Show
            when={sessionQuery.data}
            fallback={
              <FrameSignIn
                callbackPath="/archive"
                label="Sign in with GitHub to open the document archive."
              />
            }
          >
            {(session) => <SignedInArchive email={session().user.email} />}
          </Show>
        </Errored>
      </Loading>
    </div>
  );
}

function SignedInArchive(props: { email: string }) {
  const [search, setSearch] = createSignal("");
  const [tag, setTag] = createSignal<string | null>(null);
  const [page, setPage] = createSignal(1);

  const documentsQuery = useQuery(() => ({
    queryKey: [...ARCHIVE_DOCUMENTS_QUERY_KEY, search(), tag(), page()],
    queryFn: () => listDocuments({ q: search(), tag: tag() ?? undefined, page: page() }),
    retry: false,
  }));
  const tagsQuery = useQuery(() => ({
    queryKey: ARCHIVE_TAGS_QUERY_KEY,
    queryFn: listTags,
    retry: false,
  }));
  const statsQuery = useQuery(() => ({
    queryKey: ARCHIVE_STATS_QUERY_KEY,
    queryFn: loadStats,
    retry: false,
  }));

  const changeSearch = (value: string): void => {
    setSearch(value);
    setPage(1);
  };

  const changeTag = (value: string | null): void => {
    setTag(value);
    setPage(1);
  };

  return (
    <>
      <FrameSessionBar email={props.email} />

      <UploadForm />

      <div {...stylex.attrs(styles.section)}>
        <Text variant="heading" as="h2">
          Documents
        </Text>

        <Loading fallback={<Loader />}>
          <Errored
            fallback={(error) =>
              isForbidden(error()) ? null : (
                <FrameLoadError
                  title="Could not load archive stats"
                  message={errorMessage(error())}
                  onRetry={() => void statsQuery.refetch()}
                />
              )
            }
          >
            <Show when={statsQuery.data}>
              {(stats) => (
                <Text variant="secondary" size="sm">
                  {stats().documents} {stats().documents === 1 ? "document" : "documents"} ·{" "}
                  {stats().tags} {stats().tags === 1 ? "tag" : "tags"} ·{" "}
                  {formatBytes(stats().totalBytes)} total
                </Text>
              )}
            </Show>
          </Errored>
        </Loading>

        <Input
          label="Search documents"
          type="search"
          name="archive-search"
          placeholder="Title, filename, correspondent, notes…"
          value={search()}
          onInput={(event) => changeSearch(event.currentTarget.value)}
          style={styles.field}
        />

        <Loading fallback={<Loader />}>
          <Errored
            fallback={(error) =>
              isForbidden(error()) ? null : (
                <FrameLoadError
                  title="Could not load tags"
                  message={errorMessage(error())}
                  onRetry={() => void tagsQuery.refetch()}
                />
              )
            }
          >
            <Show when={tagsQuery.data}>
              {(tags) => (
                <div {...stylex.attrs(styles.chips)}>
                  <Button
                    size="sm"
                    variant={tag() === null ? "primary" : "secondary"}
                    aria-pressed={tag() === null ? "true" : "false"}
                    onClick={() => changeTag(null)}
                  >
                    All tags
                  </Button>
                  <For each={tags()}>
                    {(summary) => (
                      <Button
                        size="sm"
                        variant={tag() === summary.name ? "primary" : "secondary"}
                        aria-pressed={tag() === summary.name ? "true" : "false"}
                        onClick={() => changeTag(tag() === summary.name ? null : summary.name)}
                      >
                        {summary.name} ({summary.count})
                      </Button>
                    )}
                  </For>
                </div>
              )}
            </Show>
          </Errored>
        </Loading>

        <Loading fallback={<Loader />}>
          <Errored
            fallback={(error) =>
              isForbidden(error()) ? (
                <Banner
                  variant="alert"
                  title="Not an admin"
                  description="You are signed in, but this account is not an admin, so the archive is unavailable."
                />
              ) : (
                <FrameLoadError
                  title="Could not load documents"
                  message={errorMessage(error())}
                  onRetry={() => void documentsQuery.refetch()}
                />
              )
            }
          >
            <Show when={documentsQuery.data}>
              {(list) => (
                <>
                  <Show
                    when={list().docs.length > 0}
                    fallback={
                      <Text variant="secondary" size="sm">
                        No documents match.
                      </Text>
                    }
                  >
                    <ul {...stylex.attrs(styles.documentList)}>
                      <For each={list().docs}>{(doc) => <DocumentRow doc={doc} />}</For>
                    </ul>
                  </Show>
                  <div {...stylex.attrs(styles.pagination)}>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!list().hasPrevPage}
                      onClick={() => setPage(page() - 1)}
                    >
                      Previous
                    </Button>
                    <Text variant="secondary" size="sm" as="span">
                      Page {list().page} of {Math.max(list().totalPages, 1)}
                    </Text>
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={!list().hasNextPage}
                      onClick={() => setPage(page() + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </>
              )}
            </Show>
          </Errored>
        </Loading>
      </div>
    </>
  );
}

function UploadForm() {
  const [file, setFile] = createSignal<File | null>(null);
  const [title, setTitle] = createSignal("");
  const [correspondent, setCorrespondent] = createSignal("");
  const [documentDate, setDocumentDate] = createSignal("");
  const [tags, setTags] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [notice, setNotice] = createSignal<string | null>(null);
  const [formError, setFormError] = createSignal<string | null>(null);
  const [fileInput, setFileInput] = createSignal<HTMLInputElement | undefined>(undefined);

  const uploadMutation = useMutation(() => ({
    mutationFn: uploadDocument,
    onSuccess: (doc) => {
      invalidateArchive();
      setNotice(`Uploaded ${doc.title}.`);
      setFile(null);
      setTitle("");
      setCorrespondent("");
      setDocumentDate("");
      setTags("");
      setNotes("");
      const input = fileInput();
      if (input !== undefined) input.value = "";
    },
  }));

  const submit = (): void => {
    const chosen = file();
    if (chosen === null) {
      setFormError("Choose a file to upload.");
      return;
    }
    setFormError(null);
    setNotice(null);
    uploadMutation.reset();
    const formData = new FormData();
    formData.append("file", chosen);
    if (title().trim() !== "") formData.append("title", title().trim());
    if (correspondent().trim() !== "") formData.append("correspondent", correspondent().trim());
    if (documentDate() !== "") formData.append("documentDate", documentDate());
    if (tags().trim() !== "") formData.append("tags", tags().trim());
    if (notes().trim() !== "") formData.append("notes", notes().trim());
    uploadMutation.mutate(formData);
  };

  return (
    <div {...stylex.attrs(styles.section)}>
      <Text variant="heading" as="h2">
        Upload
      </Text>
      <Show when={uploadMutation.error}>
        {(error) => (
          <Banner
            variant="error"
            title="Could not upload the document"
            description={errorMessage(error())}
          />
        )}
      </Show>
      <Show when={formError()}>
        {(message) => <Banner variant="error" title="Could not upload" description={message()} />}
      </Show>
      <Show when={notice()}>
        {(message) => (
          <Banner variant="default" title="Document uploaded" description={message()} />
        )}
      </Show>
      <form
        {...stylex.attrs(styles.form)}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <Input
          label="File"
          type="file"
          name="archive-file"
          ref={(element: HTMLInputElement) => {
            setFileInput(element);
          }}
          onChange={(event) => setFile(event.currentTarget.files?.[0] ?? null)}
          disabled={uploadMutation.isPending}
          style={styles.field}
        />
        <Input
          label="Title"
          type="text"
          name="archive-title"
          placeholder="Defaults to the filename"
          value={title()}
          onInput={(event) => setTitle(event.currentTarget.value)}
          disabled={uploadMutation.isPending}
          style={styles.field}
        />
        <Input
          label="Correspondent"
          type="text"
          name="archive-correspondent"
          value={correspondent()}
          onInput={(event) => setCorrespondent(event.currentTarget.value)}
          disabled={uploadMutation.isPending}
          style={styles.field}
        />
        <Input
          label="Document date"
          type="date"
          name="archive-document-date"
          value={documentDate()}
          onInput={(event) => setDocumentDate(event.currentTarget.value)}
          disabled={uploadMutation.isPending}
          style={styles.field}
        />
        <Input
          label="Tags"
          type="text"
          name="archive-tags"
          placeholder="Comma-separated, e.g. tax, 2026"
          value={tags()}
          onInput={(event) => setTags(event.currentTarget.value)}
          disabled={uploadMutation.isPending}
          style={styles.field}
        />
        <Field label="Notes" controlId="archive-notes">
          <textarea
            id="archive-notes"
            name="archive-notes"
            value={notes()}
            onInput={(event) => setNotes(event.currentTarget.value)}
            disabled={uploadMutation.isPending}
            {...stylex.attrs(styles.textarea)}
          />
        </Field>
        <Button
          type="submit"
          variant="primary"
          loading={uploadMutation.isPending}
          disabled={uploadMutation.isPending}
        >
          Upload document
        </Button>
      </form>
    </div>
  );
}

function DocumentRow(props: { doc: ArchiveDocument }) {
  const [confirmingDelete, setConfirmingDelete] = createSignal(false);
  const [editing, setEditing] = createSignal(false);
  const [editTitle, setEditTitle] = createSignal("");
  const [editCorrespondent, setEditCorrespondent] = createSignal("");
  const [editDate, setEditDate] = createSignal("");
  const [editTags, setEditTags] = createSignal("");
  const [editNotes, setEditNotes] = createSignal("");

  const deleteMutation = useMutation(() => ({
    mutationFn: () => deleteDocument(props.doc.id),
    onSuccess: () => {
      invalidateArchive();
    },
  }));

  const updateMutation = useMutation(() => ({
    mutationFn: () =>
      updateDocument(props.doc.id, {
        title: editTitle().trim(),
        correspondent: editCorrespondent().trim() === "" ? null : editCorrespondent().trim(),
        documentDate: editDate() === "" ? null : editDate(),
        notes: editNotes().trim() === "" ? null : editNotes().trim(),
        tags: splitTags(editTags()),
      }),
    onSuccess: () => {
      invalidateArchive();
      setEditing(false);
    },
  }));

  const startEditing = (): void => {
    setEditTitle(props.doc.title);
    setEditCorrespondent(props.doc.correspondent ?? "");
    setEditDate(props.doc.documentDate ?? "");
    setEditTags(props.doc.tags.join(", "));
    setEditNotes(props.doc.notes ?? "");
    updateMutation.reset();
    setEditing(true);
  };

  const meta = (): string =>
    [
      props.doc.filename,
      props.doc.documentDate ?? props.doc.createdAt.slice(0, 10),
      ...(props.doc.correspondent === null ? [] : [props.doc.correspondent]),
      formatBytes(props.doc.size),
    ].join(" · ");

  return (
    <li {...stylex.attrs(styles.document)}>
      <div {...stylex.attrs(styles.documentHeader)}>
        <Text bold>{props.doc.title}</Text>
        <Text variant="secondary" size="sm" as="span">
          {meta()}
        </Text>
      </div>

      <Show when={props.doc.tags.length > 0}>
        <div {...stylex.attrs(styles.chips)}>
          <For each={props.doc.tags}>
            {(name) => <span {...stylex.attrs(styles.tag)}>{name}</span>}
          </For>
        </div>
      </Show>

      <Show when={props.doc.notes}>
        {(notes) => (
          <Text variant="secondary" size="sm">
            {notes()}
          </Text>
        )}
      </Show>

      <Show when={deleteMutation.error}>
        {(error) => (
          <Banner
            variant="error"
            title="Could not delete the document"
            description={errorMessage(error())}
          />
        )}
      </Show>
      <Show when={updateMutation.error}>
        {(error) => (
          <Banner
            variant="error"
            title="Could not save the document"
            description={errorMessage(error())}
          />
        )}
      </Show>

      <Show
        when={editing()}
        fallback={
          <div {...stylex.attrs(styles.actions)}>
            <LinkButton size="sm" variant="secondary" href={fileUrl(props.doc.id, true)} external>
              Open
            </LinkButton>
            <LinkButton size="sm" variant="secondary" href={fileUrl(props.doc.id)}>
              Download
            </LinkButton>
            <Button size="sm" variant="secondary" onClick={startEditing}>
              Edit
            </Button>
            <Show
              when={confirmingDelete()}
              fallback={
                <Button
                  size="sm"
                  variant="secondary-destructive"
                  onClick={() => setConfirmingDelete(true)}
                >
                  Delete
                </Button>
              }
            >
              <Text variant="secondary" size="sm" as="span">
                Delete this document?
              </Text>
              <Button
                size="sm"
                variant="destructive"
                loading={deleteMutation.isPending}
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate()}
              >
                Confirm delete
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={deleteMutation.isPending}
                onClick={() => setConfirmingDelete(false)}
              >
                Cancel
              </Button>
            </Show>
          </div>
        }
      >
        <form
          {...stylex.attrs(styles.form)}
          onSubmit={(event) => {
            event.preventDefault();
            updateMutation.mutate();
          }}
        >
          <Input
            label="Title"
            type="text"
            value={editTitle()}
            onInput={(event) => setEditTitle(event.currentTarget.value)}
            disabled={updateMutation.isPending}
            style={styles.field}
          />
          <Input
            label="Correspondent"
            type="text"
            value={editCorrespondent()}
            onInput={(event) => setEditCorrespondent(event.currentTarget.value)}
            disabled={updateMutation.isPending}
            style={styles.field}
          />
          <Input
            label="Document date"
            type="date"
            value={editDate()}
            onInput={(event) => setEditDate(event.currentTarget.value)}
            disabled={updateMutation.isPending}
            style={styles.field}
          />
          <Input
            label="Tags"
            type="text"
            placeholder="Comma-separated"
            value={editTags()}
            onInput={(event) => setEditTags(event.currentTarget.value)}
            disabled={updateMutation.isPending}
            style={styles.field}
          />
          <Field label="Notes" controlId={`archive-notes-${props.doc.id}`}>
            <textarea
              id={`archive-notes-${props.doc.id}`}
              value={editNotes()}
              onInput={(event) => setEditNotes(event.currentTarget.value)}
              disabled={updateMutation.isPending}
              {...stylex.attrs(styles.textarea)}
            />
          </Field>
          <div {...stylex.attrs(styles.actions)}>
            <Button
              type="submit"
              size="sm"
              variant="primary"
              loading={updateMutation.isPending}
              disabled={updateMutation.isPending || editTitle().trim() === ""}
            >
              Save
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={updateMutation.isPending}
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </Show>
    </li>
  );
}
