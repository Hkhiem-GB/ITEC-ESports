import ScrollReveal from '@/components/ui/ScrollReveal'
import SectionLabel from '@/components/ui/SectionLabel'
import EsportsBackdrop from '@/components/ui/EsportsBackdrop'

const PLATFORM_FEATURES = [
    {
        icon: '⚡',
        title: 'Cập nhật thời gian thực',
        desc: 'Tỷ số từng trận đấu, thứ hạng Sinh tồn và điểm hạ gục được đồng bộ tức thì lên hệ thống.',
    },
    {
        icon: '🗺️',
        title: 'Đa dạng bộ môn & chế độ',
        desc: 'Hỗ trợ chuyên sâu Garena Free Fire VN (Sinh tồn & Tử chiến BO) và mở rộng Liên Quân Mobile.',
    },
    {
        icon: '📊',
        title: 'Bảng xếp hạng tự động',
        desc: 'Tự động quy đổi điểm hạng (Top 1 = 12 điểm...) cộng điểm kill để tổng hợp BXH chính xác.',
    },
    {
        icon: '🛡️',
        title: 'Quản trị phân quyền rõ ràng',
        desc: 'Đăng nhập Google an toàn với phân quyền Admin, Member BTC và User theo dõi giải đấu.',
    },
]

export default function AboutSection() {
    return (
        <section
            id="about"
            className="section-padding relative overflow-hidden"
            style={{ background: 'var(--bg-secondary)' }}
            aria-label="Giới thiệu trang web sự kiện"
        >
            <EsportsBackdrop variant="tactical" />
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <ScrollReveal>
                    <div className="text-center mb-14">
                        <SectionLabel text="Giới thiệu" className="justify-center" />
                        <h2
                            className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-tight"
                            style={{ color: 'var(--text-primary)' }}
                        >
                            CỔNG SỰ KIỆN{' '}
                            <span style={{ color: 'var(--red)' }}>ITEC ESPORTS</span>
                        </h2>
                        <p
                            className="mt-4 max-w-2xl mx-auto text-base leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            Nền tảng tổ chức, theo dõi và điều hành các giải đấu Esports nội bộ &amp; liên trường của CLB. Mọi thông tin trận đấu, lịch trình, tỷ số và bảng xếp hạng được chuẩn hóa minh bạch ngay trên một trang web duy nhất.
                        </p>
                    </div>
                </ScrollReveal>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {PLATFORM_FEATURES.map((item, i) => (
                        <ScrollReveal key={item.title} direction="up" delay={i * 90}>
                            <div
                                className="h-full p-6 rounded-lg card-hover"
                                style={{
                                    background: 'var(--bg-card)',
                                    border: '1px solid var(--border)',
                                }}
                            >
                                <div className="text-3xl mb-4" aria-hidden="true">
                                    {item.icon}
                                </div>
                                <h3
                                    className="font-display font-bold text-lg mb-2"
                                    style={{ color: 'var(--text-primary)' }}
                                >
                                    {item.title}
                                </h3>
                                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                                    {item.desc}
                                </p>
                            </div>
                        </ScrollReveal>
                    ))}
                </div>
            </div>
        </section>
    )
}
