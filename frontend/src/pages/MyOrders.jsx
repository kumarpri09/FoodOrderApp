import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Package,
  RefreshCw,
  ShoppingBag,
  MapPin,
  CalendarDays
} from "lucide-react";

import { fetchMyOrders } from "../services/orderService";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2
  }).format(Number(value || 0));

const formatDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
};

const statusLabels = {
  placed: "Order Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

export default function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrders() {
    try {
      setLoading(true);
      setError("");

      const response = await fetchMyOrders();

      if (!response.success) {
        throw new Error(response.message || "Unable to load orders");
      }

      setOrders(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      console.error("My orders error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load your orders. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrders();
  }, []);

  return (
    <main className="orders-history orders-history-page">
      <div className="orders-history-header">
        <Link to="/" className="orders-back">
          <ArrowLeft size={18} />
          Back to menu
        </Link>

        <Link to="/dashboard" className="orders-back">
          My account
        </Link>
      </div>

      <section className="orders-page-intro">
        <span className="dashboard-eyebrow">SMARTBITE AI</span>
        <h1>My Orders</h1>
        <p>
          View your previous orders, check their status and track your purchases.
        </p>
      </section>

      <div className="orders-history-heading">
        <div>
          <h2>Order history</h2>
          <p>
            {orders.length} {orders.length === 1 ? "order" : "orders"} found
          </p>
        </div>

        <button
          type="button"
          className="orders-refresh-button"
          onClick={loadOrders}
          disabled={loading}
        >
          <RefreshCw
            size={16}
            className={loading ? "spin" : ""}
          />
          {loading ? "Loading..." : "Refresh"}
        </button>
      </div>

      {loading ? (
        <div className="orders-empty">
          <RefreshCw size={32} className="spin" />
          <h3>Loading your orders</h3>
          <p>Please wait while we retrieve your order history.</p>
        </div>
      ) : error ? (
        <div className="orders-empty">
          <Package size={42} />
          <h3>Unable to load orders</h3>
          <p>{error}</p>
          <button
            type="button"
            className="orders-refresh-button"
            onClick={loadOrders}
          >
            <RefreshCw size={16} />
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="orders-empty">
          <ShoppingBag size={45} />
          <h3>No orders yet</h3>
          <p>Your placed orders will appear here.</p>
          <Link to="/" className="dashboard-order-link">
            Explore restaurants
          </Link>
        </div>
      ) : (
        <div className="orders-list">
          {orders.map((order) => (
            <article className="order-history-card" key={order.id}>
              <div className="order-history-top">
                <div>
                  <span className="order-id-label">
                    ORDER #{order.id}
                  </span>

                  <p className="order-date">
                    <CalendarDays size={14} />
                    {formatDate(order.created_at)}
                  </p>
                </div>

                <span
                  className={`order-status status-${order.status}`}
                >
                  {statusLabels[order.status] || order.status}
                </span>
              </div>

              <div className="order-history-items">
                {(order.items || []).map((item) => (
                  <div key={item.id}>
                    <span>
                      {item.food_name} × {item.quantity}
                    </span>
                    <strong>{money(item.line_total)}</strong>
                  </div>
                ))}
              </div>

              <div className="order-delivery-address">
                <MapPin size={16} />
                <div>
                  <span>Delivery address</span>
                  <p>{order.delivery_address}</p>
                </div>
              </div>

              <div className="order-price-summary">
                <div>
                  <span>Subtotal</span>
                  <strong>{money(order.subtotal)}</strong>
                </div>

                <div>
                  <span>Delivery fee</span>
                  <strong>{money(order.delivery_fee)}</strong>
                </div>

                <div className="order-total-row">
                  <span>Total amount</span>
                  <strong>{money(order.total_amount)}</strong>
                </div>
              </div>

              <div className="order-card-actions">
                <Link to={`/orders/${order.id}`} className="order-details-link">
                  View order details
                  <ArrowLeft size={15} className="order-details-arrow" />
                </Link>
              </div>

              <div className="order-card-actions">
                <Link to={`/orders/${order.id}`} className="order-details-link">
                  View order details
                  <ArrowLeft size={15} className="order-details-arrow" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}

      <Link to="/" className="dashboard-home">
        <ArrowLeft size={16} />
        Return to SmartBite homepage
      </Link>
    </main>
  );
}
