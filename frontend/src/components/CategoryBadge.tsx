import { createElement } from 'react';
import { lucideIconByName } from '../utils/icons.ts';

const dimensionMap = {
    sm: { box: 'h-8 w-8', icon: 14 },
    md: { box: 'h-9 w-9', icon: 16 },
    lg: { box: 'h-12 w-12', icon: 22 },
};

interface Props { name?: string | null | undefined; icon?: string | null | undefined; color?: string | null | undefined; size?: keyof typeof dimensionMap }

const CategoryBadge = ({ name, icon, color, size = 'md' }: Props) => {
    const Icon = lucideIconByName(icon);
    const { box, icon: iconSize } = dimensionMap[size];
    const baseColor = color || '#64748B';

    return (
        <div className="flex items-center gap-3 min-w-0">
            <div
                className={`${box} rounded-lg flex items-center justify-center shrink-0`}
                style={{ backgroundColor: baseColor + '1A' }}
            >
                {createElement(Icon, { size: iconSize, style: { color: baseColor } })}
            </div>
            {name && <span className="font-medium text-slate-900 truncate">{name}</span>}
        </div>
    );
};

export default CategoryBadge;
