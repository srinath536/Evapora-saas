"use client";

import Link from "next/link";
import { useContext } from "react";
import { AuthContext } from "./AuthProvider";
import { auth } from "../lib/firebaseClient";
import { signOut } from "firebase/auth";
import { useRouter } from "next/navigation";
import "../styles/globals.css";
import "../styles/navbar.css";

export default function Navbar() {
  const { user } = useContext(AuthContext);
  const router = useRouter();

  const handleLogout = async () => {
    await signOut(auth);  
    router.push("/"); // Redirect to home
  };

  return (
    <nav className="navbar">
      <Link href="/" className="logo">
        Evapora
      </Link>

      <div className="nav-right">
        {!user && <Link href="/login" className="nav-btn">Login</Link>}
        {user && (
          <>
            <Link href="/dashboard" className="nav-btn">Dashboard</Link>
            <button onClick={handleLogout} className="logout-btn">
              Logout
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
