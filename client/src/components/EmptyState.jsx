export default function EmptyState({ icon: Icon, title, children }) {
    return (
        <div className="max-w-sm mx-auto text-center py-20">
            {Icon && (
                <span className="mx-auto mb-4 grid place-items-center h-11 w-11 rounded-full bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400">
                    <Icon size={20} />
                </span>
            )}
            <h2 className="font-medium">{title}</h2>
            {children && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{children}</p>}
        </div>
    );
}
