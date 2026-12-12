import type { Config } from 'tailwindcss'

const config: Config = {
    content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
    darkMode: 'class',  // toggle bằng class
    theme: {
        extend: {
            colors: {
                brand: {
                    red:      '#E53E3E',  // đỏ chủ đạo
                    'red-dark': '#C53030',
                    black:    '#0A0A0A',
                    white:    '#FAFAFA',
                },
            },
            fontFamily: {
                display: ['Rajdhani', 'sans-serif'], // tiêu đề esports
                body:    ['Inter', 'sans-serif'],
            },
            animation: {
                'fade-up':   'fadeUp 0.6s ease forwards',
                'fade-left': 'fadeLeft 0.6s ease forwards',
                'fade-right':'fadeRight 0.6s ease forwards',
            },
            keyframes: {
                fadeUp: {
                    '0%':   { opacity: '0', transform: 'translateY(40px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                fadeLeft: {
                    '0%':   { opacity: '0', transform: 'translateX(-40px)' },
                    '100%': { opacity: '1', transform: 'translateX(0)' },
                },
                fadeRight: {
                    '0%':   { opacity: '0', transform: 'translateX(40px)' },
                    '100%': { opacity: '1', transform: 'translateX(0)' },
                },
            },
        },
    },
    plugins: [],
}
export default config