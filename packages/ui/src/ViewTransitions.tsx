import { useBeforeLeave } from "@solidjs/router";
import type { JSX } from "@solidjs/web";

interface ViewTransitionsProps {
  children: JSX.Element;
}

const isHistoryDelta = (target: string | number): target is number => Number.isInteger(target);

export function ViewTransitions(props: ViewTransitionsProps): JSX.Element {
  let isRetrying = false;

  useBeforeLeave((event) => {
    if (isRetrying || event.defaultPrevented) return;
    if (isHistoryDelta(event.to)) return;
    if (!document.startViewTransition) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (event.from.pathname + event.from.search === event.to.split("#")[0]) return;

    event.preventDefault();
    document.startViewTransition(() => {
      isRetrying = true;
      event.retry();
      isRetrying = false;
    });
  });

  return props.children;
}
