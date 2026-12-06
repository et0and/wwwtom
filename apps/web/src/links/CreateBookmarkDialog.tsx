import { Show, createSignal } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Dialog } from "@tom/ui/dialog";
import { Input } from "@tom/ui/input";
import { Switch } from "@tom/ui/switch";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { createBookmark, invalidateBookmarkViews, previewBookmark } from "./api";
import { parseTagInput } from "./filter";
import { styles } from "./links.stylex";

const MAX_TAGS = 8;

export function CreateBookmarkDialog(props: { onClose: () => void }) {
  const [url, setUrl] = createSignal("");
  const [title, setTitle] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [tags, setTags] = createSignal("");
  const [isPublic, setIsPublic] = createSignal(false);
  const [isPinned, setIsPinned] = createSignal(false);

  const previewMutation = useMutation(() => ({
    mutationFn: () => previewBookmark(url().trim()),
    onSuccess: (preview) => {
      if (preview.title.length > 0) setTitle(preview.title);
      if (preview.description !== null) setDescription(preview.description);
    },
  }));

  const createMutation = useMutation(() => ({
    mutationFn: () =>
      createBookmark({
        url: url().trim(),
        title: title().trim(),
        description: description().trim() === "" ? null : description().trim(),
        tags: parseTagInput(tags()),
        isPublic: isPublic(),
        isPinned: isPinned(),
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
        <Dialog.Title>New bookmark</Dialog.Title>
        <Show when={createMutation.error}>
          {(error) => (
            <Banner
              variant="error"
              title="Could not create the bookmark"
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
        <div {...stylex.attrs(styles.dialogActions)}>
          <Button variant="secondary" onClick={props.onClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            loading={createMutation.isPending}
            disabled={!canSubmit() || createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            Create
          </Button>
        </div>
      </Dialog>
    </Dialog.Root>
  );
}
