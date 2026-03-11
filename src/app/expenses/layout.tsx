export default function ExpensesLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="space-y-6">
            <div className="animate-in fade-in duration-500 underline-offset-4">
                {children}
            </div>
        </div>
    );
}
