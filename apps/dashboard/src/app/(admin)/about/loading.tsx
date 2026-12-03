import {
  FormSkeleton,
  PageHeaderSkeleton,
  PanelSkeleton,
} from "@/components/shared/Skeletons";

export default function AboutLoading() {
  return (
    <div className="space-y-8">
      <PageHeaderSkeleton />
      <FormSkeleton fields={4} withTextarea />
      <PanelSkeleton rows={3} />
    </div>
  );
}
