export default function TournamentDetailLoading() {
    return (
        <div
            className="min-h-screen pt-24 pb-20"
            style={{ backgroundColor: 'var(--bg-primary)' }}
            aria-busy="true"
            aria-label="Đang tải chi tiết giải đấu"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
                <div className="flex items-center justify-between">
                    <div className="h-8 w-36 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                    <div className="h-7 w-44 rounded-full" style={{ background: 'var(--card-surface)' }} />
                </div>

                <div className="space-y-3">
                    <div className="flex gap-2">
                        <div className="h-6 w-28 rounded" style={{ background: 'var(--card-surface)' }} />
                        <div className="h-6 w-40 rounded" style={{ background: 'var(--card-surface)' }} />
                    </div>
                    <div className="h-12 w-2/3 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                </div>

                <div
                    className="aspect-[16/7] max-h-[420px] min-h-[220px] w-full rounded-2xl"
                    style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                />

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div
                        className="lg:col-span-2 h-52 rounded-xl"
                        style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                    />
                    <div
                        className="h-52 rounded-xl"
                        style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {[0, 1, 2].map((i) => (
                        <div
                            key={i}
                            className="h-56 rounded-xl"
                            style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}
