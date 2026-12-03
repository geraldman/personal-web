import {
  PageHeaderSkeleton,
  PanelSkeleton,
  StatTilesSkeleton,
} from "@/components/shared/Skeletons";

export default function OverviewLoading() {
  return (
    <div className="space-y-8">
      <PageHeaderSkeleton withAction />
      <StatTilesSkeleton count={5} />
      <PanelSkeleton rows={3} />
      <PanelSkeleton rows={3} />
    </div>
  );
}
