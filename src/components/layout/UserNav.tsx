'use client';

import { useState, useRef, useEffect } from "react";
import { User, LogOut, ChevronDown, LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { signout } from "@/app/auth/actions";

interface UserNavProps {
    userEmail: string;
    userName?: string;
    avatarUrl?: string;
    isAdmin?: boolean;
}

export default function UserNav({ userEmail, userName, avatarUrl, isAdmin }: UserNavProps) {
    const [isOpen, setIsOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    // Close menu when clicking outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const displayName = userName || userEmail?.split('@')[0] || 'Usuario';

    return (
        <div className="relative" ref={menuRef}>
            {/* Trigger Button */}
            <button
                onClick={() => setIsOpen(!isOpen)}
                aria-label="Opciones de la cuenta"
                aria-expanded={isOpen}
                className="flex items-center gap-3 group"
            >
                <div className="text-right hidden sm:block">
                    <span className="block text-sm font-bold text-foreground max-w-[150px] truncate">{displayName}</span>
                </div>
                <div className="h-10 w-10 rounded-full flex items-center justify-center border border-border relative overflow-hidden bg-secondary">
                    {avatarUrl ? (
                        <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                    ) : (
                        <User className="w-5 h-5 text-brand" />
                    )}
                </div>
                <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown Menu */}
            {isOpen && (
                <div className="absolute right-0 top-full mt-4 w-64 bg-card border border-border rounded-md shadow-sm p-2 z-50 overflow-hidden">
                    {/* Mobile Info (visible in dropdown to reinforce) */}
                    <div className="px-4 py-3 border-b border-border mb-2">
                        <span className="block text-xs font-bold text-foreground truncate">{userEmail}</span>
                        <span className="block text-xs text-brand font-semibold mt-0.5">
                            {isAdmin ? 'Administrador' : 'Miembro'}
                        </span>
                    </div>

                    <div className="space-y-1">
                        <Link href="/account/contact" className="block rounded-md px-4 py-2.5 text-sm font-semibold hover:bg-secondary" onClick={() => setIsOpen(false)}>
                            Nombre y teléfono
                        </Link>
                        <Link
                            href="/dashboard"
                            className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary rounded-md text-sm font-semibold text-foreground"
                            onClick={() => setIsOpen(false)}
                        >
                            <LayoutDashboard className="w-4 h-4 text-brand" />
                            Mis reservas
                        </Link>

                        {isAdmin && (
                            <Link
                                href="/admin"
                                className="flex items-center gap-3 px-4 py-2.5 hover:bg-secondary rounded-md text-sm font-semibold text-foreground"
                                onClick={() => setIsOpen(false)}
                            >
                                <LayoutDashboard className="w-4 h-4 text-brand" />
                                Administración
                            </Link>
                        )}

                        {/* Sign Out Action */}
                        <form action={signout}>
                            <button className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-danger/10 rounded-md text-sm font-semibold text-danger text-left">
                                <LogOut className="w-4 h-4" />
                                Cerrar Sesión
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
