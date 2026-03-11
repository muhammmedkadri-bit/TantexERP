export default function CreditCardsPage() {
    return (
        <div className="w-full p-6 min-h flex items-center justify-center">
            <div className="max-w-md w-full text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                {/* Icon/Illustration */}
                <div className="mx-auto w-24 h-24 bg-muted rounded-2xl flex items-center justify-center shadow-sm border">
                    <svg
                        className="w-12 h-12 text-muted-foreground"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <rect x="2" y="5" width="20" height="14" rx="2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        <line x1="2" y1="10" x2="22" y2="10" strokeWidth="2" />
                    </svg>
                </div>

                {/* Heading */}
                <div className="space-y-2">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        Kredi Kartı Yönetimi
                    </h1>
                    <p className="text-muted-foreground text-sm leading-relaxed">
                        Ticari kredi kartlarınızı takip edin, limit kontrolü yapın ve harcama raporları oluşturun.
                        <br />
                        <span className="font-semibold text-muted-foreground">Çok Yakında!</span>
                    </p>
                </div>

                {/* Disabled Button */}
                <button
                    disabled
                    className="inline-flex items-center gap-2 px-6 py-3 bg-muted text-muted-foreground rounded-lg cursor-not-allowed opacity-60 transition-all"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Kart Ekle
                </button>

                {/* Feature Preview */}
                <div className="pt-4 border-t border-border/50">
                    <p className="text-xs text-muted-foreground/70 mb-3 uppercase tracking-wider font-semibold">
                        Gelecek Özellikler
                    </p>
                    <div className="grid grid-cols-2 gap-3 text-left">
                        <div className="bg-muted/30 rounded-lg p-3 space-y-1">
                            <div className="text-xs font-semibold text-foreground">Limit Takibi</div>
                            <div className="text-[10px] text-muted-foreground">Anlık limit kullanımı</div>
                        </div>
                        <div className="bg-muted/30 rounded-lg p-3 space-y-1">
                            <div className="text-xs font-semibold text-foreground">Taksit Planı</div>
                            <div className="text-[10px] text-muted-foreground">Otomatik taksit analizi</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
