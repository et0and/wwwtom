import { Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { startSignIn } from "~/data/session";
import { styles } from "./links.stylex";

export function LinkSignIn() {
  const signInMutation = useMutation(() => ({ mutationFn: () => startSignIn("/link") }));

  return (
    <div {...stylex.attrs(styles.stack)}>
      <Text variant="heading" size="lg" as="h1">
        Bookmarks
      </Text>
      <Text>Sign in with GitHub to manage bookmarks.</Text>
      <Show when={signInMutation.error}>
        {(error) => (
          <Banner variant="error" title="Sign-in failed" description={errorMessage(error())} />
        )}
      </Show>
      <Button
        variant="primary"
        loading={signInMutation.isPending}
        disabled={signInMutation.isPending}
        onClick={() => signInMutation.mutate()}
      >
        Sign in with GitHub
      </Button>
    </div>
  );
}
