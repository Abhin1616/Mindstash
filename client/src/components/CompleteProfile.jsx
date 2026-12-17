import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import api from "../config/api";

const CompleteProfile = ({ programs, setLoggedIn, setCurrentUserId }) => {
    const params = new URLSearchParams(window.location.search);
    const [formData, setFormData] = useState({
        program: "",
        branch: "",
        semester: "",
    });
    const [errors, setErrors] = useState({});
    const [submitting, setSubmitting] = useState(false);
    const navigate = useNavigate();

    const branches = programs.find(p => p.name === formData.program)?.branches || [];
    const semesters = branches.find(b => b.name === formData.branch)?.semesters || 0;
    const semesterOptions = Array.from({ length: semesters }, (_, i) => (i + 1).toString());

    const handleChange = (name, value) => {
        setFormData(prev => ({
            ...prev,
            [name]: value,
            ...(name === "program" ? { branch: "", semester: "" } : {}),
            ...(name === "branch" ? { semester: "" } : {}),
        }));
    };

    const validate = () => {
        const errs = {};
        if (!formData.program) errs.program = "Program is required";
        if (!formData.branch) errs.branch = "Branch is required";
        if (!formData.semester) {
            errs.semester = "Semester is required";
        } else if (
            Number(formData.semester) < 1 ||
            Number(formData.semester) > semesters
        ) {
            errs.semester = `Semester must be between 1 and ${semesters}`;
        }
        setErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate()) return;

        setSubmitting(true);
        try {
            const userId = params.get("userId");
            await api.post(`/complete-profile?userId=${userId}`, formData, { withCredentials: true });
            setLoggedIn(true);
            setCurrentUserId(userId);
            navigate("/", { replace: true });
        } catch (err) {
            console.error("Profile completion failed:", err);
            const msg = err.response?.data?.error || "Failed to complete profile. Please try again.";
            setErrors({ submit: msg });
        } finally {
            setSubmitting(false);
        }
    };

    const select = (label, field, options, disabled) => (
        <div>
            <label htmlFor={`cp-${field}`} className="label">{label}</label>
            <select id={`cp-${field}`} className="input" disabled={disabled} value={formData[field]} onChange={(e) => handleChange(field, e.target.value)}>
                <option value="">Select {label.toLowerCase()}</option>
                {options.map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
            {errors[field] && <p className="text-red-600 dark:text-red-400 text-sm mt-1.5">{errors[field]}</p>}
        </div>
    );

    return (
        <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-10">
            <div className="w-full max-w-sm">
                <div className="text-center mb-6">
                    <h1 className="text-2xl font-semibold">One last step</h1>
                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Tell us your course so we can show the right notes.</p>
                </div>
                <form onSubmit={handleSubmit} noValidate className="surface p-6 space-y-4">
                    {select("Program", "program", programs.map((p) => p.name))}
                    {select("Branch", "branch", branches.map((b) => b.name), !formData.program)}
                    {select("Semester", "semester", semesterOptions, !formData.branch)}
                    {errors.submit && <p className="text-red-600 dark:text-red-400 text-sm" role="alert">{errors.submit}</p>}
                    <button type="submit" disabled={submitting} className="btn-primary w-full !py-2.5">
                        {submitting && <Loader2 size={16} className="animate-spin" />} Finish profile
                    </button>
                </form>
            </div>
        </div>
    );
};

export default CompleteProfile;
