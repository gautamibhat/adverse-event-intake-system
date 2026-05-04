export default {
    darkMode: 'class',
    content: ['./index.html', './src/**/*.{js,jsx}'],
    theme: {
        extend: {
            colors: {
                background: 'rgb(var(--rgb-background) / <alpha-value>)',
                foreground: 'rgb(var(--rgb-foreground) / <alpha-value>)',
                card: 'rgb(var(--rgb-card) / <alpha-value>)',
                'card-foreground': 'rgb(var(--rgb-card-foreground) / <alpha-value>)',
                muted: 'rgb(var(--rgb-muted) / <alpha-value>)',
                'muted-foreground': 'rgb(var(--rgb-muted-foreground) / <alpha-value>)',
                border: 'rgb(var(--rgb-border) / <alpha-value>)',
                input: 'rgb(var(--rgb-input) / <alpha-value>)',
                sidebar: 'rgb(var(--rgb-sidebar-bg) / <alpha-value>)',
                'sidebar-text': 'rgb(var(--rgb-sidebar-text) / <alpha-value>)',
                primary: 'rgb(var(--rgb-primary) / <alpha-value>)',
                'primary-foreground': 'rgb(var(--rgb-primary-foreground) / <alpha-value>)',
                app: 'rgb(var(--rgb-background) / <alpha-value>)',
                surface: 'rgb(var(--rgb-card) / <alpha-value>)',
                text: 'rgb(var(--rgb-foreground) / <alpha-value>)',
            },
        },
    },
    plugins: [],
};
