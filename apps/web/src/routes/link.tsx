import { PageLayout } from "@tom/ui/PageLayout";
import { LinkControl } from "~/links/LinkControl";

export default function LinkPage() {
  return (
    <PageLayout title="Bookmarks" description="Manage bookmarks">
      <LinkControl />
    </PageLayout>
  );
}
