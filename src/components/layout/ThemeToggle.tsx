'use client';

import { Moon, Sun } from 'lucide-react';

export const themeKey = 'miravalle-theme';

export default function ThemeToggle() {
    function toggleTheme() {
        const root = document.documentElement;
        const theme = root.dataset.theme === 'light' ? 'dark' : 'light';
        root.dataset.theme = theme;
        try {
            localStorage.setItem(themeKey, theme);
        } catch {
            // The current tab can still switch themes.
        }
    }

    return (
        <button type="button" onClick={toggleTheme}
            className="theme-toggle fixed right-4 bottom-4 z-50 inline-flex min-h-11 items-center gap-2 rounded-md border border-border bg-card px-3 text-sm font-semibold text-foreground shadow-sm hover:bg-secondary">
            <span className="theme-to-light inline-flex items-center gap-2"><Sun size={17} aria-hidden="true" /> Tema claro</span>
            <span className="theme-to-dark inline-flex items-center gap-2"><Moon size={17} aria-hidden="true" /> Tema oscuro</span>
        </button>
    );
}
