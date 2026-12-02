



import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChefHat, User, Mail, Phone, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: ""
  });

  const [submitting, setSubmitting] = useState(false);

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.password.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return;
    }

    try {
      setSubmitting(true);

      await register({
        ...form,
        phone: form.phone.trim() || undefined
      });

      toast.success("Account created successfully!");
      navigate("/dashboard", { replace: true });
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Registration failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <Link to="/" className="auth-brand">
          <ChefHat size={30} />
          SmartBite <span>AI</span>
        </Link>

        <h1>Create your account</h1>
        <p>Join SmartBite AI and discover delicious food.</p>

        <form onSubmit={handleSubmit}>
          <label>Full name</label>
          <div className="auth-input">
            <User size={18} />
            <input
              name="full_name"
              placeholder="Your full name"
              value={form.full_name}
              onChange={handleChange}
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          <label>Email address</label>
          <div className="auth-input">
            <Mail size={18} />
            <input
              type="email"
              name="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <label>Phone number</label>
          <div className="auth-input">
            <Phone size={18} />
            <input
              type="tel"
              name="phone"
              placeholder="Phone number (optional)"
              value={form.phone}
              onChange={handleChange}
              maxLength={20}
            />
          </div>

          <label>Password</label>
          <div className="auth-input">
            <Lock size={18} />
            <input
              type="password"
              name="password"
              placeholder="Minimum 8 characters"
              value={form.password}
              onChange={handleChange}
              minLength={8}
              maxLength={72}
              required
            />
          </div>

          <button
            className="auth-submit"
            disabled={submitting}
          >
            {submitting ? "Creating account..." : "Create account"}
          </button>
        </form>

        <div className="auth-switch">
          Already have an account?
          <Link to="/login"> Sign in</Link>
        </div>

        <Link to="/" className="auth-home">Back to home</Link>
      </div>
    </div>
  );
}
