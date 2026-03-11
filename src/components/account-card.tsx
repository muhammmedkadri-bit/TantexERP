"use client";

import { motion } from "framer-motion";
import { Building2, Wallet } from "lucide-react";

interface AccountCardProps {
    id: string;
    name: string;
    type: string;
    currency: string;
    balance: number;
    gradient: string;
    isSelected?: boolean;
    onClick?: () => void;
}

const gradients = {
    purple: "from-purple-500 via-purple-600 to-indigo-600",
    orange: "from-orange-500 via-red-500 to-pink-600",
    green: "from-emerald-500 via-teal-500 to-cyan-600",
    blue: "from-blue-500 via-blue-600 to-indigo-700",
};

export function AccountCard({
    name,
    type,
    currency,
    balance,
    gradient,
    isSelected,
    onClick,
}: AccountCardProps) {
    const gradientClass = gradients[gradient as keyof typeof gradients] || gradients.purple;

    return (
        <motion.div
            whileHover={{ scale: 1.02, y: -4 }}
            whileTap={{ scale: 0.98 }}
            onClick={onClick}
            className={`
                relative min-w-[320px] h-48 p-6 rounded-2xl cursor-pointer
                bg-gradient-to-br ${gradientClass}
                shadow-xl hover:shadow-2xl transition-shadow
                ${isSelected ? 'ring-4 ring-white/50' : ''}
            `}
        >
            {/* Card Background Pattern */}
            <div className="absolute inset-0 rounded-2xl overflow-hidden opacity-10">
                <div className="absolute -right-10 -top-10 w-40 h-40 bg-white rounded-full" />
                <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-white rounded-full" />
            </div>

            {/* Card Content */}
            <div className="relative z-10 h-full flex flex-col justify-between text-white">
                <div className="flex items-start justify-between">
                    <div>
                        <p className="text-sm font-medium opacity-90">{type === "CASH" ? "Kasa" : "Banka"}</p>
                        <h3 className="text-xl font-bold mt-1">{name}</h3>
                    </div>
                    <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
                        {type === "CASH" ? (
                            <Wallet className="size-5" />
                        ) : (
                            <Building2 className="size-5" />
                        )}
                    </div>
                </div>

                <div>
                    <p className="text-sm opacity-75 mb-1">Güncel Bakiye</p>
                    <p className="text-3xl font-bold tracking-tight">
                        {new Intl.NumberFormat('tr-TR', {
                            style: 'currency',
                            currency: currency,
                            minimumFractionDigits: 2,
                        }).format(balance)}
                    </p>
                </div>
            </div>
        </motion.div>
    );
}
