export default function CategoryCardSkeleton() {
    return (
        <div className="card overflow-hidden animate-pulse" aria-hidden="true">
            <div className="h-28 bg-primary-100" />
            <div className="p-5 space-y-3">
                <div className="h-6 w-1/2 rounded bg-gray-200" />
                <div className="h-3 w-full rounded bg-gray-100" />
                <div className="h-3 w-3/4 rounded bg-gray-100" />
                <div className="h-1.5 w-full rounded bg-gray-100" />
                <div className="flex justify-between pt-3 border-t border-gray-100">
                    <div className="h-3 w-20 rounded bg-gray-100" />
                    <div className="h-3 w-24 rounded bg-gray-200" />
                </div>
            </div>
        </div>
    );
}
