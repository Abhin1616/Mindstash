import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// Reset scroll on every page change so a new page never opens half-way down.
export default function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname]);
    return null;
}
