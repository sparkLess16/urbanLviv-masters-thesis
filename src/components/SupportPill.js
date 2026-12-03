import "../styles/Support.css";

const people = (count) => `${count} ${count === 1 ? "person" : "people"}`;

const SupportPill = ({ count, long = false }) => {
  if (!count) return null;
  return (
    <span className="sup-pill-blue">
      Supported by {long ? people(count) : count}
    </span>
  );
};

export default SupportPill;
