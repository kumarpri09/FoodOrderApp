import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChefHat,
  User,
  Mail,
  Phone,
  LogOut,
  ShoppingBag,
  RefreshCw,
  Package
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import { fetchMyOrders } from "../services/orderService";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value || 0));

const formatDate = (value) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });

export default function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [orderError, setOrderError] = useState("");

  async function loadOrders() {
    try {
      setLoadingOrders(true);
      setOrderError("");

      const response = await fetchMyOrders();
      setOrders(response.data || []);
    } catch (error) {
      console.error("Order history error:", error);

      setOrderError(
        error.response?.data?.message ||
        "Unable to load your orders."
      );
    } finally {
      setLoadingOrders(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  function handleLogout() {
    logout();
    toast.success("You have been logged out");
    navigate("/login", { replace: true });
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-nav">
        <Link to="/" className="auth-brand">
          <ChefHat size={28} />
          SmartBite <span>AI</span>
        </Link>

        <button onClick={handleLogout} className="logout-button">
          <LogOut size={17} />
          Logout
        </button>
      </header>

      <main className="dashboard-content">
        <div className="dashboard-welcome">
          <span className="dashboard-eyebrow">CUSTOMER ACCOUNT</span>
          <h1>Hello, {user?.full_name || "Customer"}!</h1>
          <p>Welcome to your SmartBite AI dashboard.</p>
        </div>

        <div className="dashboard-grid">
          <section className="dashboard-card">
            <div className="dashboard-card-heading">
              <User size={22} />
              <h2>Personal information</h2>
            </div>

            <div className="profile-detail">
              <span>Full name</span>
              <strong>{user?.full_name}</strong>
            </div>

            <div className="profile-detail">
              <span>Email address</span>
              <strong>{user?.email}</strong>
            </div>

            <div className="profile-detail">
              <span>Phone number</span>
              <strong>{user?.phone || "Not provided"}</strong>
            </div>

            <div className="profile-detail">
              <span>Account role</span>
              <strong>{user?.role}</strong>
            </div>
          </section>

          <section className="dashboard-card dashboard-order-card">
            <ShoppingBag size={35} />
            <h2>Your orders</h2>
            <p>
              {orders.length} {orders.length === 1 ? "order" : "orders"} placed
              with SmartBite AI.
            </p>
            <Link to="/" className="dashboard-order-link">
              Explore food
            </Link>
          </section>
        </div>

        <section className="orders-history">
          <div className="orders-history-heading">
            <div>
              <span className="dashboard-eyebrow">YOUR ACTIVITY</span>
              <h2>Order history</h2>
            </div>

            <button
              className="orders-refresh-button"
              onClick={loadOrders}
              disabled={loadingOrders}
            >
              <RefreshCw size={16} className={loadingOrders ? "spin" : ""} />
              Refresh
            </button>
          </div>

          {loadingOrders ? (
            <div className="orders-empty">
              <RefreshCw className="spin" />
              <p>Loading your orders...</p>
            </div>
          ) : orderError ? (
            <div className="orders-empty">
              <p>{orderError}</p>
              <button className="orders-refresh-button" onClick={loadOrders}>
                Try again
              </button>
            </div>
          ) : orders.length === 0 ? (
            <div className="orders-empty">
              <Package size={42} />
              <h3>No orders yet</h3>
              <p>Your placed orders will appear here.</p>
              <Link to="/" className="dashboard-order-link">
                Start ordering
              </Link>
            </div>
          ) : (
            <div className="orders-list">
              {orders.map((order) => (
                <article className="order-history-card" key={order.id}>
                  <div className="order-history-top">
                    <div>
                      <span className="order-id-label">ORDER #{order.id}</span>
                      <p>{formatDate(order.created_at)}</p>
                    </div>
                    <span className={`order-status status-${order.status}`}>
                      {String(order.status).replaceAll("_", " ")}
                    </span>
                  </div>

                  <div className="order-history-items">
                    {(order.items || []).map((item) => (
                      <div key={item.id}>
                        <span>{item.food_name} × {item.quantity}</span>
                        <strong>{money(item.line_total)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="order-history-bottom">
                    <span>Delivery: {order.delivery_address}</span>
                    <strong>{money(order.total_amount)}</strong>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <Link to="/" className="dashboard-home">
          ← Return to SmartBite homepage
        </Link>
      </main>
    </div>
  );
}
