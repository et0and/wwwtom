import { Errored, Loading, Show, createSignal, onSettled } from "solid-js";
import * as stylex from "@stylexjs/stylex";
import { useQuery } from "@tanstack/solid-query";
import { Banner } from "@tom/ui/banner";
import { Loader } from "@tom/ui/loader";
import { errorMessage } from "@tom/utils/http";
import { SESSION_QUERY_KEY, loadSession } from "~/data/session";
import { BookmarkTable } from "./BookmarkTable";
import { LinkSessionBar } from "./LinkSessionBar";
import { LinkSignIn } from "./LinkSignIn";
import { MANAGED_BOOKMARKS_QUERY_KEY, loadManagedBookmarks } from "./api";
import { styles } from "./links.stylex";

export function LinkControl() {
  const [isHydrated, setIsHydrated] = createSignal(false);
  onSettled(() => {
    setIsHydrated(true);
  });

  return (
    <Show when={isHydrated()} fallback={<Loader />}>
      <LinkControlContent />
    </Show>
  );
}

function LinkControlContent() {
  const sessionQuery = useQuery(() => ({
    queryKey: SESSION_QUERY_KEY,
    queryFn: loadSession,
    retry: false,
  }));

  return (
    <div {...stylex.attrs(styles.manager)}>
      <Loading fallback={<Loader />}>
        <Errored
          fallback={(error) => (
            <Banner
              variant="error"
              title="Could not load your session"
              description={errorMessage(error())}
              action={
                <Banner.Action variant="secondary" onClick={() => void sessionQuery.refetch()}>
                  Retry
                </Banner.Action>
              }
            />
          )}
        >
          <Show when={sessionQuery.data} fallback={<LinkSignIn />}>
            {(session) => <SignedInBookmarks email={session().user.email} />}
          </Show>
        </Errored>
      </Loading>
    </div>
  );
}

function SignedInBookmarks(props: { email: string }) {
  const bookmarksQuery = useQuery(() => ({
    queryKey: MANAGED_BOOKMARKS_QUERY_KEY,
    queryFn: loadManagedBookmarks,
    retry: false,
  }));

  return (
    <>
      <LinkSessionBar email={props.email} />
      <Loading fallback={<Loader />}>
        <Errored
          fallback={(error) => (
            <Banner
              variant="error"
              title="Could not load bookmarks"
              description={errorMessage(error())}
              action={
                <Banner.Action variant="secondary" onClick={() => void bookmarksQuery.refetch()}>
                  Retry
                </Banner.Action>
              }
            />
          )}
        >
          <Show when={bookmarksQuery.data}>
            {(list) => <BookmarkTable bookmarks={list().bookmarks} truncated={list().truncated} />}
          </Show>
        </Errored>
      </Loading>
    </>
  );
}
