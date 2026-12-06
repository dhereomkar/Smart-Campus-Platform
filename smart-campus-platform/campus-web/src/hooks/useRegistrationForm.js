import { useState, useEffect, useCallback } from "react";
import { fetchStudents, registerStudent, deleteStudent } from "../api/studentService";

const EMPTY = {
  name: "",
  email: "",
  mobileNumber: "",
  course: "",
  studentClass: "",
  branch: "",
  percentage: "",
};

const RECENT_COUNT = 5;

export const useRegistrationForm = () => {
  const [form, setForm] = useState(EMPTY);
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const loadStudents = useCallback(async () => {
    try {
      setStudents(await fetchStudents());
      setError("");
    } catch {
      setError(
        "Can't reach the server. Check that the backend is running and VITE_API_URL points to it."
      );
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await registerStudent(form);
      setForm(EMPTY);
      await loadStudents();
      setShowModal(true);
    } catch {
      setError("Registration failed. Check your details and try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteStudent(id);
      await loadStudents();
    } catch {
      setError("Couldn't delete that student. Try again.");
    }
  };

  // newest first
  const recentStudents = [...students].reverse().slice(0, RECENT_COUNT);

  return {
    form,
    setField,
    students,
    recentStudents,
    recentCount: RECENT_COUNT,
    loadingStudents,
    submitting,
    showModal,
    setShowModal,
    error,
    handleSubmit,
    handleDelete,
  };
};
