import * as Icons from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export const lucideIconByName = (iconName?: string | null): LucideIcon => {
    if (!iconName) return Icons.Tag;
    const pascal = iconName
        .split('-')
        .map((s) => s.charAt(0).toUpperCase() + s.slice(1))
        .join('');
    const icon = Icons[pascal as keyof typeof Icons];
    return typeof icon === 'function' ? icon as LucideIcon : Icons.Tag;
};
