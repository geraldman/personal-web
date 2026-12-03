import {
  FormSkeleton,
  PageHeaderSkeleton,
  PanelSkeleton,
} from "@/components/shared/Skeletons";

export default function AboutSectionDetailLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />
      <FormSkeleton fields={4} withTextarea />
      <PanelSkeleton rows={3} />
    </div>
  );
}
