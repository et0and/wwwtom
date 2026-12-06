import { Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import type { ManagedBookmark } from "@tom/schemas/bookmarks";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Dialog } from "@tom/ui/dialog";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { deleteBookmark, invalidateBookmarkViews } from "./api";
import { styles } from "./links.stylex";

type DeleteBookmarkDialogProps = {
  bookmark: ManagedBookmark;
  onClose: () => void;
};

export function DeleteBookmarkDialog(props: DeleteBookmarkDialogProps) {
  const deleteMutation = useMutation(() => ({
    mutationFn: () => deleteBookmark(props.bookmark.id),
    onSuccess: async () => {
      await invalidateBookmarkViews();
      props.onClose();
    },
  }));

  return (
    <Dialog.Root
      role="alertdialog"
      defaultOpen
      onOpenChange={(open) => {
        if (!open) props.onClose();
      }}
    >
      <Dialog size="sm" style={styles.dialog}>
        <Dialog.Title>Delete bookmark?</Dialog.Title>
        <Dialog.Description>
          <Text as="span">{props.bookmark.title} will be removed permanently.</Text>
        </Dialog.Description>
        <Show when={deleteMutation.error}>
          {(error) => (
            <Banner
              variant="error"
              title="Could not delete the bookmark"
              description={errorMessage(error())}
            />
          )}
        </Show>
        <div {...stylex.attrs(styles.dialogActions)}>
          <Button variant="secondary" onClick={props.onClose}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            loading={deleteMutation.isPending}
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </Dialog.Root>
  );
}
