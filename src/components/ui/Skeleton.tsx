import './Skeleton.css';

export function Skeleton({ className, height = 20 }: { className?: string; height?: number }) {
  return <div className={`skeleton skeleton-block ${className || ''}`} style={{ height }} />;
}

export function SkeletonCard() {
  return (
    <div className="glass skeleton-card">
      <Skeleton height={120} className="skeleton-img" />
      <div style={{ padding: 16 }}>
        <Skeleton height={16} />
        <Skeleton height={12} className="mt-2" />
      </div>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton-table">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={48} />
      ))}
    </div>
  );
}
