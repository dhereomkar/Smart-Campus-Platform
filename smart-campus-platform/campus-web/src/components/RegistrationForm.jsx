import { useState } from "react";
import { useRegistrationForm } from "../hooks/useRegistrationForm";
import { campus } from "../config/campus";
import IdCard from "./IdCard";
import Modal from "./Modal";
import "./RegistrationForm.css";

const digitsOnly = (v) => v.replace(/\D/g, "");

const Field = ({ id, label, hint, children }) => (
  <div className="field">
    <label htmlFor={id}>{label}</label>
    {children}
    {hint && <span className="hint">{hint}</span>}
  </div>
);

const RegistrationForm = () => {
  const {
    form,
    setField,
    students,
    recentStudents,
    recentCount,
    loadingStudents,
    submitting,
    showModal,
    setShowModal,
    error,
    handleSubmit,
    handleDelete,
  } = useRegistrationForm();

  const [confirmId, setConfirmId] = useState(null);

  const text = (key, max) => ({
    value: form[key],
    onChange: (e) => setField(key, e.target.value.slice(0, max)),
    required: true,
    maxLength: max,
  });

  return (
    <>
      <header className="topbar">
        <div className="brand">
          <svg viewBox="0 0 64 64" aria-hidden="true">
            <rect x="14" y="16" width="36" height="32" rx="6" />
            <rect x="22" y="26" width="12" height="9" rx="2" />
            <path d="M40 28h4M40 34h4" />
          </svg>
          <span>{campus.name}</span>
        </div>
        <span className="topbar-note">{campus.tagline}</span>
      </header>

      <main className="page">
        <section className="intro">
          <h1>Student registration</h1>
          <p>Fill in your details. Your campus ID card builds as you type.</p>
        </section>

        {error && (
          <p className="banner" role="alert">
            {error}
          </p>
        )}

        <div className="layout">
          <form onSubmit={handleSubmit} className="panel form">
            <fieldset>
              <legend>About you</legend>
              <Field id="name" label="Full name">
                <input id="name" type="text" autoComplete="name" {...text("name", 60)} />
              </Field>
              <Field id="email" label="Email">
                <input id="email" type="email" autoComplete="email" {...text("email", 80)} />
              </Field>
              <Field id="mobile" label="Mobile number" hint="10 digits">
                <input
                  id="mobile"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  pattern="[0-9]{10}"
                  title="Enter a 10-digit mobile number"
                  value={form.mobileNumber}
                  onChange={(e) => setField("mobileNumber", digitsOnly(e.target.value).slice(0, 10))}
                  required
                />
              </Field>
            </fieldset>

            <fieldset>
              <legend>Your studies</legend>
              <Field id="course" label="Course">
                <input id="course" type="text" placeholder="e.g. B.E. Information Technology" {...text("course", 50)} />
              </Field>
              <Field id="education" label="Highest education">
                <input id="education" type="text" placeholder="e.g. HSC, Diploma" {...text("studentClass", 40)} />
              </Field>
              <div className="row">
                <Field id="branch" label="Branch or stream">
                  <input id="branch" type="text" {...text("branch", 40)} />
                </Field>
                <Field id="percentage" label="Percentage">
                  <input
                    id="percentage"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    inputMode="decimal"
                    value={form.percentage}
                    onChange={(e) => setField("percentage", e.target.value.slice(0, 6))}
                    required
                  />
                </Field>
              </div>
            </fieldset>

            <button type="submit" className="submit-button" disabled={submitting}>
              {submitting ? "Registering…" : "Register student"}
            </button>
          </form>

          <aside className="card-col">
            <IdCard form={form} />
          </aside>
        </div>

        <section className="recent" aria-labelledby="recent-title">
          <div className="recent-head">
            <h2 id="recent-title">Recently registered</h2>
            {students.length > 0 && (
              <span className="count">
                Latest {Math.min(recentCount, students.length)} of {students.length}
              </span>
            )}
          </div>

          <div className="table-wrap">
            <table className="user-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Email</th>
                  <th scope="col">Course</th>
                  <th scope="col">Education</th>
                  <th scope="col">Percentage</th>
                  <th scope="col">Branch</th>
                  <th scope="col">Mobile</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {recentStudents.length > 0 ? (
                  recentStudents.map((u) => (
                    <tr key={u.id}>
                      <td data-label="Name">{u.name}</td>
                      <td data-label="Email">{u.email}</td>
                      <td data-label="Course">{u.course}</td>
                      <td data-label="Education">{u.studentClass}</td>
                      <td data-label="Percentage">{u.percentage}%</td>
                      <td data-label="Branch">{u.branch}</td>
                      <td data-label="Mobile">{u.mobileNumber}</td>
                      <td className="actions">
                        {confirmId === u.id ? (
                          <>
                            <button
                              className="delete-button is-confirm"
                              onClick={() => {
                                handleDelete(u.id);
                                setConfirmId(null);
                              }}
                            >
                              Confirm delete
                            </button>
                            <button className="ghost-button" onClick={() => setConfirmId(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            className="delete-button"
                            onClick={() => setConfirmId(u.id)}
                            aria-label={`Delete ${u.name}`}
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="no-students">
                      {loadingStudents
                        ? "Loading students…"
                        : "No students yet. Register the first one using the form above."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {showModal && (
        <Modal
          title="Registration saved"
          message="The student is now on the campus list."
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
};

export default RegistrationForm;
