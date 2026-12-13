export default function QuizCardSkeleton() {
    return (
        <div className="card overflow-hidden animate-pulse" aria-hidden="true">
            <div className="bg-primary-100" style={{ aspectRatio: '16 / 9' }} />
            <div className="p-4 space-y-3">
                <div className="h-5 w-2/3 rounded bg-gray-200" />
                <div className="h-3 w-full rounded bg-gray-100" />
                <div className="h-3 w-4/5 rounded bg-gray-100" />
                <div className="flex justify-between pt-3 border-t border-gray-100">
                    <div className="h-3 w-20 rounded bg-gray-100" />
                    <div className="h-3 w-16 rounded bg-gray-200" />
                </div>
            </div>
        </div>
    );
}
