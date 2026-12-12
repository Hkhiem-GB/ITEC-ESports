export default function ManageLoading() {
    return (
        <div
            className="min-h-screen pt-28 pb-20"
            style={{ backgroundColor: 'var(--bg-primary)' }}
            aria-busy="true"
            aria-label="Đang tải trang quản lý"
        >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8 animate-pulse">
                <div className="h-8 w-28 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                <div className="space-y-3">
                    <div className="h-6 w-28 rounded" style={{ background: 'var(--card-surface)' }} />
                    <div className="h-11 w-72 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                </div>
                <div className="flex gap-3">
                    <div className="h-10 w-36 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                    <div className="h-10 w-44 rounded-lg" style={{ background: 'var(--card-surface)' }} />
                </div>
                <div
                    className="h-80 rounded-xl"
                    style={{ background: 'var(--card-surface)', border: '1px solid var(--card-border)' }}
                />
            </div>
        </div>
    )
}
