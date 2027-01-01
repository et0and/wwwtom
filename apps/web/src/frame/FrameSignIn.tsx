import { Show } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useMutation } from "@tanstack/solid-query";
import { Banner } from "@tom/ui/banner";
import { Button } from "@tom/ui/button";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import { startSignIn } from "./api";
import { styles } from "./frame.stylex";

export interface FrameSignInProps {
  /** Where GitHub sign-in returns to. Defaults to the frame page. */
  readonly callbackPath?: string;
  /** Explanatory line above the button. Defaults to the frame wording. */
  readonly label?: string;
}

export function FrameSignIn(props: FrameSignInProps = {}) {
  const signInMutation = useMutation(() => ({
    mutationFn: () => startSignIn(props.callbackPath),
  }));

  return (
    <div {...stylex.attrs(styles.stack)}>
      <Text>{props.label ?? "Sign in with GitHub to change what the desk frame shows."}</Text>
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
