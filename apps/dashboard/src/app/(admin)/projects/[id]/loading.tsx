import {
  FormSkeleton,
  PageHeaderSkeleton,
} from "@/components/shared/Skeletons";

export default function EditProjectLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />
      <FormSkeleton fields={4} withTextarea />
    </div>
  );
}
