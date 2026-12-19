// True when a request failed because the server is not answering, as opposed to the server
// answering with an error. While Render's free plan wakes a sleeping server, its proxy replies
// 502/503/504 without CORS headers, so the browser reports it as a CORS or network error with
// no response at all. Both cases look like this.
export const isServerDown = (err) => {
    if (!err) return false;
    if (err.code === "ECONNABORTED" || err.code === "ERR_NETWORK") return true;
    const status = err.response?.status;
    if (!err.response) return true;
    return status === 502 || status === 503 || status === 504;
};
