import { useEffect, useState } from "react";
import api from "../config/api";
import { humanizeRuleId } from "./materialMeta";

// Report reasons are stored as ids ("only_edu"). Fetch the rule list once and show its titles instead.
let cache = null;
let inflight = null;

export default function useRuleTitles() {
    const [rules, setRules] = useState(cache || []);

    useEffect(() => {
        if (cache) return;
        inflight = inflight || api.get("/rules").then((r) => (cache = r.data || [])).catch(() => []);
        let live = true;
        inflight.then((data) => live && setRules(data));
        return () => { live = false; };
    }, []);

    return (id) => rules.find((r) => r.id === id)?.title || humanizeRuleId(id);
}
