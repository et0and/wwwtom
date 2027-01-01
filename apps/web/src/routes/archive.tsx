import { PageLayout } from "@tom/ui/PageLayout";
import { Text } from "@tom/ui/text";
import { ArchiveApp } from "~/archive/ArchiveApp";

export default function ArchivePage() {
  return (
    <PageLayout title="Archive" description="Document archive">
      <Text variant="heading" size="lg" as="h1">
        Archive
      </Text>
      <ArchiveApp />
    </PageLayout>
  );
}
