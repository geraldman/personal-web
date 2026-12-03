import {
  PageHeaderSkeleton,
  PanelSkeleton,
  TableSkeleton,
} from "@/components/shared/Skeletons";

export default function SkillsLoading() {
  return (
    <div className="space-y-8">
      <PageHeaderSkeleton />
      <TableSkeleton columns={6} rows={6} withToolbar />
      <PanelSkeleton rows={3} />
    </div>
  );
}
