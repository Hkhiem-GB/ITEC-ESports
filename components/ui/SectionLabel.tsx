interface SectionLabelProps {
    text: string
    className?: string
}

export default function SectionLabel({ text, className = '' }: SectionLabelProps) {
    return (
        <div
            className={`inline-flex items-center gap-2 mb-4 ${className}`}
        >
      <span
          className="w-6 h-[2px] rounded"
          style={{ background: 'var(--red)' }}
      />
            <span
                className="font-display font-semibold text-xs tracking-[0.25em] uppercase"
                style={{ color: 'var(--red)' }}
            >
        {text}
      </span>
            <span
                className="w-6 h-[2px] rounded"
                style={{ background: 'var(--red)' }}
            />
        </div>
    )
}