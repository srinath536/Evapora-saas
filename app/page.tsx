import "../styles/landing.css";
import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="landing-container">
      <h1 className="landing-title">Evapora</h1>
      <p className="landing-subtitle">
        Secure file sharing that disappears in time.
      </p>
      <Link href="/login">
        <button className="get-started-btn">Get Started</button>
      </Link>
    </div>
  );
}
