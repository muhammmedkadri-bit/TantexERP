import * as LucideIcons from "lucide-react";

export const DynamicIcon = ({ name, className }: { name?: string | null, className?: string }) => {
    if (!name) return <LucideIcons.Tag className={className} />;

    // Güvenli render mantığı
    const IconComponent = (LucideIcons as any)[name] || LucideIcons.Tag;
    return <IconComponent className={className} />;
};
