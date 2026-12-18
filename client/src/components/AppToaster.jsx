import { useEffect } from "react";
import { Toaster, useToasterStore, toast as hot } from "react-hot-toast";

// Never show more than this many toasts at once; the oldest is dismissed first.
const MAX_VISIBLE = 3;

export default function AppToaster() {
    const { toasts } = useToasterStore();

    useEffect(() => {
        toasts
            .filter((t) => t.visible)
            .slice(MAX_VISIBLE) // newest first, so this is the oldest overflow
            .forEach((t) => hot.dismiss(t.id));
    }, [toasts]);

    return (
        <Toaster
            position="top-center"
            gutter={8}
            containerStyle={{ top: 68 }} // sits below the navbar instead of covering it
            toastOptions={{
                duration: 3000,
                style: {
                    background: "var(--toast-bg)",
                    color: "var(--toast-fg)",
                    border: "1px solid var(--toast-border)",
                    boxShadow: "var(--toast-shadow)",
                    borderRadius: "10px",
                    padding: "10px 14px",
                    fontSize: "14px",
                    fontWeight: 500,
                    lineHeight: 1.4,
                    maxWidth: "420px",
                },
                success: { iconTheme: { primary: "#1a7f56", secondary: "#ffffff" } },
                error: { duration: 4500, iconTheme: { primary: "#dc2626", secondary: "#ffffff" } },
            }}
        />
    );
}
