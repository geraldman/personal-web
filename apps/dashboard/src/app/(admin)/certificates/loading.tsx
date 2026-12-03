import {
  PageHeaderSkeleton,
  TableSkeleton,
} from "@/components/shared/Skeletons";

export default function CertificatesLoading() {
  return (
    <div className="space-y-6">
      <PageHeaderSkeleton withAction />
      <TableSkeleton columns={8} rows={4} withToolbar />
    </div>
  );
}
