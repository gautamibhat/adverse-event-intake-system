import { Link } from 'react-router-dom';

export default function LandingOptionCard({ description, label, to }) {
  return (
    <Link className="landing-option card" to={to}>
      <span>{label}</span>
      <small>{description}</small>
    </Link>
  );
}
