'use client'

import { useState } from 'react'
import Image from 'next/image'
import { GAME_OPTIONS, TOURNAMENT_MODES } from '@/lib/constants'
import CustomSelect, { type SelectOption } from '@/components/ui/CustomSelect'
import { useToast } from '@/components/ui/ToastProvider'
import VideoEmbedPlayer from '@/components/ui/VideoEmbedPlayer'
import { parseVideoSource } from '@/lib/video'
import { TournamentStatusBadge } from './StatusBadge'
import type { GameName, TournamentDTO, TournamentMode, TournamentStatus } from '@/lib/types'

interface TournamentFormModalProps {
    open: boolean
    initial?: TournamentDTO | null
    onClose: () => void
    onSaved: (tournament: TournamentDTO) => void
}

const TOURNAMENT_STATUS_OPTIONS: Array<SelectOption<TournamentStatus>> = [
    { value: 'upcoming', label: 'Sắp diễn ra', dotColor: '#FACC15' },
    { value: 'ongoing', label: 'Đang diễn ra', dotColor: '#22C55E' },
    { value: 'completed', label: 'Đã xong', dotColor: '#71717A' },
]

export default function TournamentFormModal({
    open,
    initial,
    onClose,
    onSaved,
}: TournamentFormModalProps) {
    const isEdit = Boolean(initial)
    const toast = useToast()
    const defaultGame: GameName = initial?.game || 'Garena Free Fire VN'

    const [game, setGame] = useState<GameName>(defaultGame)
    const [title, setTitle] = useState(initial?.title || '')
    const [format, setFormat] = useState(initial?.format || 'Squad 4v4')
    const [mode, setMode] = useState<TournamentMode>(initial?.mode || 'survival')
    const [status, setStatus] = useState<TournamentStatus>(initial?.status || 'upcoming')
    const [themeImage, setThemeImage] = useState(
        initial ? initial.themeImage || initial.bannerImage || '' : ''
    )
    const [videoUrl, setVideoUrl] = useState(initial?.videoUrl || '')
    const [description, setDescription] = useState(initial?.description || '')
    const [uploading, setUploading] = useState(false)
    const [previewError, setPreviewError] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')

    if (!open) return null

    const handleGameChange = (nextGame: GameName) => {
        setGame(nextGame)
        if (nextGame === 'Liên Quân Mobile') {
            setMode('clash_squad')
            if (!isEdit) setFormat('5v5 Đối kháng')
        }
    }

    const handleUploadToImgBB = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        e.target.value = ''
        if (!file) return
        if (!file.type.startsWith('image/')) {
            const msg = 'Chỉ hỗ trợ định dạng file ảnh.'
            setError(msg)
            toast.error('Upload ảnh thất bại', msg)
            return
        }
        if (file.size > 10 * 1024 * 1024) {
            const msg = 'Ảnh tải lên tối đa 10MB.'
            setError(msg)
            toast.error('Upload ảnh thất bại', msg)
            return
        }

        setUploading(true)
        setError('')
        try {
            const formData = new FormData()
            formData.append('image', file)
            const res = await fetch('/api/upload/imgbb', {
                method: 'POST',
                body: formData,
            })
            const data = (await res.json()) as { url?: string; error?: string }
            if (!res.ok || !data.url) {
                const msg = data.error || 'Tải ảnh thất bại.'
                setError(msg)
                toast.error('Upload ảnh thất bại', msg)
                return
            }
            setThemeImage(data.url)
            setPreviewError(false)
            toast.success('Tải ảnh thành công')
        } catch {
            const msg = 'Lỗi kết nối khi tải ảnh.'
            setError(msg)
            toast.error('Upload ảnh thất bại', msg)
        } finally {
            setUploading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!title.trim() || !format.trim()) {
            const msg = 'Vui lòng nhập đầy đủ Tên giải đấu và Thể thức.'
            setError(msg)
            toast.error('Thiếu thông tin', msg)
            return
        }

        setSaving(true)
        setError('')
        try {
            const endpoint = isEdit && initial ? `/api/tournaments/${initial._id}` : '/api/tournaments'
            const method = isEdit ? 'PATCH' : 'POST'
            const imageVal = themeImage.trim()
            const res = await fetch(endpoint, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    title: title.trim(),
                    game,
                    format: format.trim(),
                    mode: game === 'Liên Quân Mobile' ? 'clash_squad' : mode,
                    status,
                    themeImage: imageVal,
                    bannerImage: imageVal,
                    videoUrl: videoUrl.trim(),
                    description: description.trim(),
                }),
            })
            const data = (await res.json()) as { tournament?: TournamentDTO; error?: string }
            if (!res.ok || !data.tournament) {
                const msg = data.error || 'Không thể lưu giải đấu.'
                setError(msg)
                toast.error('Lưu giải đấu thất bại', msg)
                setSaving(false)
                return
            }
            toast.success(
                isEdit ? 'Cập nhật giải đấu thành công' : 'Tạo giải đấu thành công',
                data.tournament.title
            )
            onSaved(data.tournament)
        } catch {
            const msg = 'Lỗi kết nối máy chủ.'
            setError(msg)
            toast.error('Lỗi hệ thống', msg)
        } finally {
            setSaving(false)
        }
    }

    const inputClass =
        'w-full px-3.5 py-2 rounded-lg text-sm outline-none transition-colors'
    const inputStyle = {
        backgroundColor: 'var(--bg-primary)',
        border: '1px solid var(--border-hover)',
        color: 'var(--text-primary)',
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto backdrop-blur-sm"
            style={{ background: 'var(--modal-overlay)' }}
        >
            <div
                className="w-full max-w-5xl rounded-xl p-6 shadow-2xl my-6 max-h-[92vh] overflow-y-auto"
                style={{
                    background: 'var(--modal-surface)',
                    border: '1px solid var(--card-border)',
                    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 30px var(--red-glow)',
                }}
            >
                <div
                    className="flex items-center justify-between mb-5 pb-3"
                    style={{ borderBottom: '1px solid var(--border)' }}
                >
                    <h2
                        className="font-display font-bold text-2xl uppercase"
                        style={{ color: 'var(--text-primary)' }}
                    >
                        {isEdit ? 'Chỉnh sửa giải đấu' : 'Tạo giải đấu mới'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-2.5 py-1 rounded text-sm cursor-pointer"
                        style={{ color: 'var(--text-secondary)' }}
                    >
                        ✕
                    </button>
                </div>

                {error && (
                    <div
                        className="mb-4 px-4 py-2.5 rounded-lg text-sm"
                        style={{
                            backgroundColor: 'var(--red-glow)',
                            border: '1px solid var(--red)',
                            color: 'var(--red)',
                        }}
                    >
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit}>
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        {/* ── Cột trái: Thông tin giải đấu ── */}
                        <div className="lg:col-span-7 space-y-4">
                            {/* Chọn Game */}
                            <div>
                                <label
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    Tên game *
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {GAME_OPTIONS.map((opt) => {
                                        const active = game === opt.value
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                onClick={() => handleGameChange(opt.value)}
                                                className="p-2.5 rounded-lg text-left transition-all cursor-pointer"
                                                style={{
                                                    backgroundColor: active ? 'var(--red-glow)' : 'var(--bg-primary)',
                                                    border: `1px solid ${active ? 'var(--red)' : 'var(--border-hover)'}`,
                                                }}
                                            >
                                                <div className="flex items-center justify-between gap-2">
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <Image
                                                            src={opt.logo}
                                                            alt={opt.label}
                                                            width={28}
                                                            height={28}
                                                            className="w-7 h-7 rounded-md object-cover shrink-0"
                                                        />
                                                        <span
                                                            className="font-display font-bold text-base truncate"
                                                            style={{ color: 'var(--text-primary)' }}
                                                        >
                                                            {opt.label}
                                                        </span>
                                                    </div>
                                                    {!opt.ready && (
                                                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-semibold uppercase shrink-0">
                                                            Mở rộng
                                                        </span>
                                                    )}
                                                </div>
                                                {opt.note && (
                                                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                                        {opt.note}
                                                    </p>
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>

                            {/* Tên giải đấu */}
                            <div>
                                <label
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    Tên giải đấu *
                                </label>
                                <input
                                    type="text"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Nhập tên giải đấu"
                                    className={inputClass}
                                    style={inputStyle}
                                    required
                                />
                            </div>

                            {/* Thể thức + Trạng thái (CustomSelect) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        className="block text-sm font-medium mb-1.5"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        Thể thức *
                                    </label>
                                    <input
                                        type="text"
                                        value={format}
                                        onChange={(e) => setFormat(e.target.value)}
                                        placeholder="Squad 4v4 / Solo / BO5"
                                        className={inputClass}
                                        style={inputStyle}
                                        required
                                    />
                                </div>

                                <div>
                                    <label
                                        className="block text-sm font-medium mb-1.5"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        Trạng thái *
                                    </label>
                                    <CustomSelect
                                        value={status}
                                        options={TOURNAMENT_STATUS_OPTIONS}
                                        onChange={setStatus}
                                        ariaLabel="Trạng thái giải đấu"
                                    />
                                </div>
                            </div>

                            {/* Chế độ (Sinh tồn / Tử chiến) */}
                            {game === 'Garena Free Fire VN' && (
                                <div>
                                    <label
                                        className="block text-sm font-medium mb-1.5"
                                        style={{ color: 'var(--text-secondary)' }}
                                    >
                                        Chế độ *
                                    </label>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {TOURNAMENT_MODES.map((m) => {
                                            const active = mode === m.value
                                            return (
                                                <button
                                                    key={m.value}
                                                    type="button"
                                                    onClick={() => setMode(m.value)}
                                                    className="p-2.5 rounded-lg text-left cursor-pointer"
                                                    style={{
                                                        backgroundColor: active ? 'var(--red-glow)' : 'var(--bg-primary)',
                                                        border: `1px solid ${active ? 'var(--red)' : 'var(--border-hover)'}`,
                                                    }}
                                                >
                                                    <div
                                                        className="font-display font-bold text-sm uppercase"
                                                        style={{ color: 'var(--text-primary)' }}
                                                    >
                                                        {m.label}
                                                    </div>
                                                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                                                        {m.desc}
                                                    </div>
                                                </button>
                                            )
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* Thông tin chi tiết giải đấu (rộng rãi) */}
                            <div>
                                <label
                                    className="block text-sm font-medium mb-1.5"
                                    style={{ color: 'var(--text-secondary)' }}
                                >
                                    Thông tin giải đấu
                                </label>
                                <textarea
                                    rows={4}
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    placeholder="Nhập luật thi đấu, thời gian check-in, cơ cấu giải thưởng và các lưu ý cho tuyển thủ..."
                                    className={`${inputClass} resize-y min-h-[110px]`}
                                    style={inputStyle}
                                />
                            </div>
                        </div>

                        {/* ── Cột phải: Ảnh Theme + Preview + Link Video ── */}
                        <div
                            className="lg:col-span-5 flex flex-col justify-between p-4 rounded-xl space-y-4"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                border: '1px solid var(--border)',
                            }}
                        >
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <label
                                        className="text-sm font-semibold"
                                        style={{ color: 'var(--text-primary)' }}
                                    >
                                        Ảnh Theme
                                    </label>
                                    <label
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-display font-bold uppercase text-white cursor-pointer"
                                        style={{
                                            backgroundColor: '#16A34A',
                                            opacity: uploading ? 0.7 : 1,
                                        }}
                                    >
                                        {uploading ? 'Đang tải...' : 'Tải ảnh'}
                                        <input
                                            type="file"
                                            accept="image/*"
                                            disabled={uploading}
                                            className="hidden"
                                            onChange={(e) => void handleUploadToImgBB(e)}
                                        />
                                    </label>
                                </div>

                                <input
                                    type="text"
                                    value={themeImage}
                                    onChange={(e) => {
                                        setThemeImage(e.target.value)
                                        setPreviewError(false)
                                    }}
                                    placeholder="Nhập đường dẫn ảnh hoặc nhấn Tải ảnh"
                                    className={inputClass}
                                    style={inputStyle}
                                />

                                {/* Preview ảnh */}
                                <div>
                                    <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--text-muted)' }}>
                                        Preview ảnh
                                    </div>
                                    <div
                                        className="relative aspect-[16/9] w-full rounded-lg overflow-hidden flex items-center justify-center"
                                        style={{
                                            backgroundColor: 'var(--bg-primary)',
                                            border: '1px solid var(--border-hover)',
                                        }}
                                    >
                                        {themeImage.trim() && !previewError ? (
                                            <>
                                                <img
                                                    src={themeImage.trim()}
                                                    alt="Preview ảnh Theme"
                                                    onError={() => setPreviewError(true)}
                                                    className="w-full h-full object-cover"
                                                />
                                                <div
                                                    className="absolute inset-0 pointer-events-none"
                                                    style={{
                                                        background:
                                                            'linear-gradient(180deg, rgba(0,0,0,0.2) 0%, transparent 45%, rgba(0,0,0,0.7) 100%)',
                                                    }}
                                                />
                                                <div className="absolute top-2.5 right-2.5">
                                                    <TournamentStatusBadge status={status} />
                                                </div>
                                                <div className="absolute bottom-2.5 left-3 right-3">
                                                    <div className="font-display font-bold text-base text-white truncate">
                                                        {title.trim() || 'Tên giải đấu'}
                                                    </div>
                                                    <div className="text-[11px] text-zinc-300 truncate">
                                                        {game} • {format || 'Thể thức'}
                                                    </div>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="text-center px-4">
                                                <div className="text-2xl mb-1">🖼️</div>
                                                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                                                    {previewError
                                                        ? 'Không tải được ảnh xem trước từ đường dẫn này.'
                                                        : 'Chưa có ảnh Theme. Nhấn "Tải ảnh" để tải lên.'}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                {/* Link Video ngay dưới preview ảnh */}
                                <div className="pt-1 space-y-3">
                                    <div>
                                        <label
                                            className="block text-sm font-medium mb-1.5"
                                            style={{ color: 'var(--text-secondary)' }}
                                        >
                                            Link Video (tùy chọn)
                                        </label>
                                        <input
                                            type="text"
                                            value={videoUrl}
                                            onChange={(e) => setVideoUrl(e.target.value)}
                                            placeholder="Dán link YouTube (watch, live, shorts) hoặc URL file MP4"
                                            className={inputClass}
                                            style={inputStyle}
                                        />
                                    </div>

                                    {/* Preview video */}
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <span
                                                className="text-xs font-medium"
                                                style={{ color: 'var(--text-muted)' }}
                                            >
                                                Preview video
                                            </span>
                                            {videoUrl.trim() && (() => {
                                                const parsed = parseVideoSource(videoUrl)
                                                if (!parsed) return null
                                                return (
                                                    <span
                                                        className="text-[10px] font-display font-bold uppercase px-2 py-0.5 rounded"
                                                        style={{
                                                            backgroundColor:
                                                                parsed.kind === 'youtube'
                                                                    ? 'rgba(239, 68, 68, 0.14)'
                                                                    : 'rgba(34, 197, 94, 0.14)',
                                                            color:
                                                                parsed.kind === 'youtube'
                                                                    ? 'var(--red)'
                                                                    : '#22C55E',
                                                        }}
                                                    >
                                                        {parsed.kind === 'youtube'
                                                            ? 'YouTube Embed'
                                                            : 'Video trực tiếp'}
                                                    </span>
                                                )
                                            })()}
                                        </div>
                                        <div
                                            className="relative aspect-[16/9] w-full rounded-lg overflow-hidden flex items-center justify-center"
                                            style={{
                                                backgroundColor: 'var(--bg-primary)',
                                                border: '1px solid var(--border-hover)',
                                            }}
                                        >
                                            {videoUrl.trim() ? (
                                                <VideoEmbedPlayer
                                                    url={videoUrl}
                                                    title={title.trim() || 'Preview video giải đấu'}
                                                    compact
                                                />
                                            ) : (
                                                <div className="text-center px-4">
                                                    <div className="text-2xl mb-1">🎬</div>
                                                    <p
                                                        className="text-xs"
                                                        style={{ color: 'var(--text-muted)' }}
                                                    >
                                                        Chưa có link video. Dán link YouTube hoặc MP4 để xem trước.
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div
                        className="flex items-center justify-end gap-3 pt-4 mt-5"
                        style={{ borderTop: '1px solid var(--border)' }}
                    >
                        <button type="button" onClick={onClose} className="btn-outline py-2 px-5 text-sm">
                            Hủy
                        </button>
                        <button
                            type="submit"
                            disabled={saving || uploading}
                            className="btn-primary py-2 px-6 text-sm"
                        >
                            {saving ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Tạo giải đấu'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    )
}
