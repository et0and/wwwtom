import { Show, createSignal } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import type { ManagedBookmark } from "@tom/schemas/bookmarks";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Dialog } from "@tom/ui/dialog";
import { Input } from "@tom/ui/input";
import { Switch } from "@tom/ui/switch";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { invalidateBookmarkViews, previewBookmark, updateBookmark } from "./api";
import { parseTagInput } from "./filter";
import { styles } from "./links.stylex";

const MAX_TAGS = 8;

type EditBookmarkDialogProps = {
  bookmark: ManagedBookmark;
  onClose: () => void;
};

export function EditBookmarkDialog(props: EditBookmarkDialogProps) {
  const [url, setUrl] = createSignal(props.bookmark.url);
  const [title, setTitle] = createSignal(props.bookmark.title);
  const [description, setDescription] = createSignal(props.bookmark.description ?? "");
  const [tags, setTags] = createSignal(props.bookmark.tags.join(", "));
  const [isPublic, setIsPublic] = createSignal(props.bookmark.isPublic);
  const [isPinned, setIsPinned] = createSignal(props.bookmark.isPinned);
  const [isArchived, setIsArchived] = createSignal(props.bookmark.archivedAt !== null);

  const previewMutation = useMutation(() => ({
    mutationFn: () => previewBookmark(url().trim()),
    onSuccess: (preview) => {
      if (preview.title.length > 0) setTitle(preview.title);
      if (preview.description !== null) setDescription(preview.description);
    },
  }));

  const updateMutation = useMutation(() => ({
    mutationFn: () =>
      updateBookmark(props.bookmark.id, {
        url: url().trim(),
        title: title().trim(),
        description: description().trim() === "" ? null : description().trim(),
        tags: parseTagInput(tags()),
        isPublic: isPublic(),
        isPinned: isPinned(),
        archived: isArchived(),
      }),
    onSuccess: async () => {
      await invalidateBookmarkViews();
      props.onClose();
    },
  }));

  const tagCount = (): number => parseTagInput(tags()).length;
  const isComplete = (): boolean => url().trim().length > 0 && title().trim().length > 0;
  const canSubmit = (): boolean => isComplete() && tagCount() <= MAX_TAGS;

  return (
    <Dialog.Root
      defaultOpen
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Dialog size="lg" style={styles.dialog}>
        <Dialog.Title>Edit bookmark</Dialog.Title>
        <Show when={updateMutation.error}>
          {(error) => (
            <Banner
              variant="error"
              title="Could not save the bookmark"
              description={errorMessage(error())}
            />
          )}
        </Show>
        <Show when={previewMutation.error}>
          {(error) => (
            <Banner
              variant="error"
              title="Could not fetch the page details"
              description={errorMessage(error())}
            />
          )}
        </Show>
        <Input
          label="URL"
          type="url"
          placeholder="https://example.com"
          value={url()}
          onInput={(event) => setUrl(event.currentTarget.value)}
        />
        <div {...stylex.attrs(styles.previewRow)}>
          <Button
            size="sm"
            variant="secondary"
            loading={previewMutation.isPending}
            disabled={url().trim().length === 0 || previewMutation.isPending}
            onClick={() => previewMutation.mutate()}
          >
            Fetch details
          </Button>
          <Text variant="secondary" size="sm" as="span">
            Fills the title and description from the page.
          </Text>
        </div>
        <Input
          label="Title"
          value={title()}
          onInput={(event) => setTitle(event.currentTarget.value)}
        />
        <label {...stylex.attrs(styles.field)}>
          <Text variant="secondary" size="sm" as="span">
            Description
          </Text>
          <textarea
            maxlength={500}
            value={description()}
            onInput={(event) => setDescription(event.currentTarget.value)}
            {...stylex.attrs(styles.textarea)}
          />
        </label>
        <Input
          label="Tags"
          description="Comma-separated, up to 8."
          error={tagCount() > MAX_TAGS ? "Use 8 tags or fewer." : undefined}
          value={tags()}
          onInput={(event) => setTags(event.currentTarget.value)}
        />
        <Switch label="Public" checked={isPublic()} onCheckedChange={setIsPublic} />
        <Switch label="Pinned" checked={isPinned()} onCheckedChange={setIsPinned} />
        <Switch label="Archived" checked={isArchived()} onCheckedChange={setIsArchived} />
        <div {...stylex.attrs(styles.dialogActions)}>
          <Button variant="secondary" onClick={props.onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={updateMutation.isPending}
            disabled={!canSubmit() || updateMutation.isPending}
            onClick={() => updateMutation.mutate()}
          >
            Save changes
          </Button>
        </div>
      </Dialog>
    </Dialog.Root>
  );
}
