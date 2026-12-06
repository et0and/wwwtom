import { Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { queryClient } from "~/data/query-client";
import { SESSION_QUERY_KEY, signOut } from "~/data/session";
import { MANAGED_BOOKMARKS_QUERY_KEY } from "./api";
import { styles } from "./links.stylex";

export interface LinkSessionBarProps {
  readonly email: string;
}

export function LinkSessionBar(props: LinkSessionBarProps) {
  const signOutMutation = useMutation(() => ({
    mutationFn: signOut,
    onSuccess: () => {
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      queryClient.removeQueries({ queryKey: MANAGED_BOOKMARKS_QUERY_KEY });
    },
  }));

  return (
    <>
      <div {...stylex.attrs(styles.sessionRow)}>
        <Text variant="secondary" size="sm">
          Signed in as {props.email}
        </Text>
        <Button
          variant="secondary"
          size="sm"
          loading={signOutMutation.isPending}
          disabled={signOutMutation.isPending}
          onClick={() => signOutMutation.mutate()}
        >
          Sign out
        </Button>
      </div>
      <Show when={signOutMutation.error}>
        {(error) => (
          <Banner variant="error" title="Could not sign out" description={errorMessage(error())} />
        )}
      </Show>
    </>
  );
}
