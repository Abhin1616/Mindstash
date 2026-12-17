import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark } from "lucide-react";
import api from "../config/api";
import MaterialRow from "../components/MaterialRow";

export default function Saved() {
    const [items, setItems] = useState(null);
    const [error, setError] = useState(false);

    useEffect(() => {
        api.get("/saved", { withCredentials: true })
            .then((res) => setItems(res.data.materials || []))
            .catch(() => setError(true));
    }, []);

    return (
        <div className="max-w-3xl mx-auto pt-8">
            <h1 className="text-2xl font-semibold">Saved notes</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-1">Your personal stash. Tap the bookmark on any note to add it here.</p>
            <div className="mt-6 border-t border-gray-300/70 dark:border-white/10">
                {error ? (
                    <p className="py-10 text-center text-gray-600 dark:text-gray-400">Couldn't load your saved notes. Try again in a moment.</p>
                ) : items === null ? (
                    [0, 1, 2].map((i) => <div key={i} className="py-4"><div className="skeleton h-5 w-2/3 mb-2" /><div className="skeleton h-3 w-1/3" /></div>)
                ) : items.length === 0 ? (
                    <div className="py-14 text-center">
                        <Bookmark className="mx-auto text-gray-400 mb-3" size={32} />
                        <p className="font-medium">Nothing saved yet</p>
                        <Link to="/" className="btn-primary mt-4">Find notes</Link>
                    </div>
                ) : (
                    items.map((m) => <MaterialRow key={m._id} material={m} />)
                )}
            </div>
        </div>
    );
}
