import {
  FormSkeleton,
  PageHeaderSkeleton,
} from "@/components/shared/Skeletons";

export default function EditCertificateLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />
      <FormSkeleton fields={6} withTextarea />
    </div>
  );
}
