export default function TournamentsLoading() {
    return (
        <div
            className="min-h-screen pt-28 pb-20"
            style={{ background: 'var(--tournaments-bg)' }}
            aria-busy="true"
            aria-label="Đang tải danh sách giải đấu"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div className="space-y-3">
                        <div className="h-4 w-40 rounded" style={{ background: 'var(--card-sub-surface)' }} />
                        <div className="h-11 w-64 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                    </div>
                    <div className="h-10 w-40 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                </div>

                <div className="flex flex-wrap gap-2">
                    {[0, 1, 2, 3].map((i) => (
                        <div
                            key={i}
                            className="h-9 w-28 rounded-lg"
                            style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                        />
                    ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[0, 1, 2, 3, 4, 5].map((i) => (
                        <div
                            key={i}
                            className="rounded-xl overflow-hidden"
                            style={{ background: 'var(--card-surface)', border: '1.5px solid var(--card-border)' }}
                        >
                            <div className="aspect-[16/9] w-full" style={{ background: 'var(--card-sub-surface)' }} />
                            <div className="p-5 space-y-3">
                                <div className="h-6 w-3/4 rounded" style={{ background: 'var(--card-sub-surface)' }} />
                                <div className="flex items-center justify-between">
                                    <div className="h-5 w-32 rounded" style={{ background: 'var(--card-sub-surface)' }} />
                                    <div className="h-5 w-20 rounded" style={{ background: 'var(--card-sub-surface)' }} />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}
