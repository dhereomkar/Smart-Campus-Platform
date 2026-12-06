import { campus } from "../config/campus";

const initialsOf = (name) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

const IdCard = ({ form }) => {
  const initials = initialsOf(form.name);
  const show = (value, fallback) => value || fallback;

  return (
    <figure className="id-card" aria-label="Live preview of your student ID card">
      <span className="id-slot" aria-hidden="true" />
      <header className="id-head">
        <span className="id-campus">{campus.name}</span>
        <span className="id-year">
          {campus.cardTitle} {campus.academicYear}
        </span>
      </header>

      <div className="id-body">
        <div className="id-photo" aria-hidden="true">
          {initials || "?"}
        </div>
        <div className="id-ident">
          <p className={form.name ? "id-name" : "id-name is-empty"}>
            {show(form.name, "Your name")}
          </p>
          <p className="id-course">{show(form.course, "Your course")}</p>
        </div>
      </div>

      <dl className="id-facts">
        <div>
          <dt>Branch</dt>
          <dd>{show(form.branch, "–")}</dd>
        </div>
        <div>
          <dt>Education</dt>
          <dd>{show(form.studentClass, "–")}</dd>
        </div>
        <div>
          <dt>Score</dt>
          <dd>{form.percentage ? `${form.percentage}%` : "–"}</dd>
        </div>
      </dl>

      <div className="id-foot">
        <div className="id-contact">
          <span>{show(form.email, "email@campus.edu")}</span>
          <span>{show(form.mobileNumber, "Mobile number")}</span>
        </div>
        <svg className="id-chip" viewBox="0 0 48 38" aria-hidden="true">
          <rect x="1" y="1" width="46" height="36" rx="7" />
          <path d="M1 13h14v12H1M47 13H33v12h14M15 1v36M33 1v36M15 19h18" />
        </svg>
      </div>
      <p className="id-note">ID number is assigned once you register.</p>
    </figure>
  );
};

export default IdCard;
