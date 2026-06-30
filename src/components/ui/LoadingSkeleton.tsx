export function CardSkeleton() {
  return (
    <div className="card p-5 space-y-3">
      <div className="skeleton h-4 w-1/3" />
      <div className="skeleton h-3 w-full" />
      <div className="skeleton h-3 w-4/5" />
      <div className="skeleton h-3 w-2/3" />
    </div>
  );
}

export function StatSkeleton() {
  return (
    <div className="card p-5">
      <div className="skeleton h-3 w-1/2 mb-3" />
      <div className="skeleton h-8 w-1/3" />
    </div>
  );
}

export function TableRowSkeleton({ cols = 4 }: { cols?: number }) {
  return (
    <tr className="border-b border-gray-50">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="skeleton h-3 w-full" />
        </td>
      ))}
    </tr>
  );
}

export function ContentSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="skeleton h-4" style={{ width: `${60 + Math.random() * 40}%` }} />
      ))}
    </div>
  );
}
