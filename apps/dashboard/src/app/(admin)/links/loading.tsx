import {
  FormSkeleton,
  PageHeaderSkeleton,
  PanelSkeleton,
} from "@/components/shared/Skeletons";

export default function LinksLoading() {
  return (
    <div className="space-y-8">
      <PageHeaderSkeleton />
      <PanelSkeleton rows={4} />
      <FormSkeleton fields={4} withTextarea />
    </div>
  );
}
