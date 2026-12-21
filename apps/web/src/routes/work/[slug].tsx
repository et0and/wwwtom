import { Errored, Match, Switch, createMemo } from "solid-js";
import { useParams } from "@solidjs/router";
import { httpHeader } from "@solidjs/web";
import { useQuery } from "@tanstack/solid-query";
import { fetchWorkBySlug } from "~/server/adapter";
import { PUBLIC_PAGE_CACHE_CONTROL, PUBLIC_PAGE_CDN_CACHE_CONTROL } from "@tom/constants/cache";
import { PageLayout } from "@tom/ui/PageLayout";
import { Text } from "@tom/ui/text";
import { errorMessage } from "@tom/utils/http";
import {
  ArenaSourceLink,
  DetailError,
  DetailLoading,
  DetailNotFound,
} from "~/content/DetailStates";
import { ContentBlocks } from "~/content/ContentBlocks";

export default function WorkPage() {
  const params = useParams();
  const slug = createMemo(() => params.slug);

  httpHeader("Cache-Control", PUBLIC_PAGE_CACHE_CONTROL);
  httpHeader("CDN-Cache-Control", PUBLIC_PAGE_CDN_CACHE_CONTROL);

  const workQuery = useQuery(() => ({
    queryKey: ["work", slug()],
    queryFn: () => {
      const currentSlug = slug();
      if (!currentSlug) return Promise.resolve(null);
      return fetchWorkBySlug(currentSlug);
    },
    deferStream: true,
    gcTime: 1000 * 60,
  }));

  return (
    <Errored
      fallback={(error) => (
        <DetailError kind="work" message={errorMessage(error(), "Load failed")} />
      )}
    >
      <Switch fallback={<DetailNotFound kind="work" slug={slug()} />}>
        <Match when={workQuery.isPending}>
          <DetailLoading />
        </Match>
        <Match when={workQuery.data} keyed>
          {(work) => (
            <PageLayout
              title={work.title}
              description={work.summary ?? ""}
              canonical={`https://tom.so/work/${slug()}`}
              jsonLd={{
                "@context": "https://schema.org",
                "@type": "CreativeWork",
                name: work.title,
                description: work.summary ?? "",
                url: `https://tom.so/work/${slug()}`,
                author: { "@type": "Person", name: "Tom Hackshaw" },
              }}
            >
              <article>
                <Text variant="heading" size="lg" as="h1">
                  {work.title}
                </Text>
                <div>
                  <Text>{work.summary ?? ""}</Text>
                </div>
                <div>
                  <ArenaSourceLink arenaSlug={work.arenaSlug} />
                </div>
                <div>
                  <ContentBlocks blocks={work.blocks} />
                </div>
              </article>
            </PageLayout>
          )}
        </Match>
      </Switch>
    </Errored>
  );
}
