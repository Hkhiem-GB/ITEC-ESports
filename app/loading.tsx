export default function RootLoading() {
    return (
        <div
            className="min-h-screen pt-28 pb-20 px-4 sm:px-6 lg:px-8"
            style={{ backgroundColor: 'var(--bg-primary)' }}
            aria-busy="true"
            aria-label="Đang tải trang"
        >
            <div className="max-w-7xl mx-auto space-y-8 animate-pulse">
                <div className="h-10 w-64 rounded-xl" style={{ background: 'var(--card-surface)' }} />
                <div className="h-64 rounded-2xl" style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }} />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[0, 1, 2].map((item) => (
                        <div
                            key={item}
                            className="h-56 rounded-xl"
                            style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}
