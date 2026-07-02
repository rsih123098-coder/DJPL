import { PageHeader } from "@/components/PageHeader";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="오늘의 디깅과 최근 발견을 한눈에"
      />
      <div className="px-8 py-6">
        <div className="rounded-xl border border-border bg-surface/40 p-10 text-center">
          <p className="text-sm text-muted">
            아직 데이터가 없어요. Digging에서 첫 곡을 캡처해 보세요.
          </p>
        </div>
      </div>
    </>
  );
}
