import hot from "react-hot-toast";

// Wraps react-hot-toast so the same message always reuses one toast.
// Clicking "Save" five times refreshes a single toast instead of stacking five.
const idFor = (message) => (typeof message === "string" ? message : undefined);
const withId = (fn) => (message, options) => fn(message, { id: idFor(message), ...options });

export const toast = Object.assign(withId(hot), {
    success: withId(hot.success),
    error: withId(hot.error),
    loading: hot.loading,
    dismiss: hot.dismiss,
    remove: hot.remove,
});

export default toast;
