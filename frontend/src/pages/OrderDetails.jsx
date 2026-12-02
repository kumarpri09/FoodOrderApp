import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  RefreshCw,
  Truck,
  XCircle
} from "lucide-react";

import { fetchOrderById } from "../services/orderService";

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
    dateStyle: "long",
    timeStyle: "short"
  });
};

const steps = [
  { id: "placed", label: "Order Placed", description: "We received your order.", icon: Package },
  { id: "confirmed", label: "Confirmed", description: "Your order has been confirmed.", icon: CheckCircle2 },
  { id: "preparing", label: "Preparing", description: "Your food is being prepared.", icon: Clock },
  { id: "out_for_delivery", label: "Out for Delivery", description: "Your order is on its way.", icon: Truck },
  { id: "delivered", label: "Delivered", description: "Your order has been delivered.", icon: CheckCircle2 }
];

const statusLabels = {
  placed: "Order Placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  out_for_delivery: "Out for Delivery",
  delivered: "Delivered",
  cancelled: "Cancelled"
};

export default function OrderDetails() {
  const { id } = useParams();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOrder() {
    try {
      setLoading(true);
      setError("");

      const response = await fetchOrderById(id);

      if (!response.success || !response.data) {
        throw new Error(response.message || "Unable to retrieve this order");
      }

      setOrder(response.data);
    } catch (err) {
      console.error("Order details error:", err);

      setError(
        err.response?.data?.message ||
        err.message ||
        "Unable to load order details."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOrder();
  }, [id]);

  const currentStep = order
    ? steps.findIndex((step) => step.id === order.status)
    : -1;

  return (
    <main className="order-details-page">
      <header className="order-details-header">
        <Link to="/my-orders" className="orders-back">
          <ArrowLeft size={18} />
          Back to My Orders
        </Link>

        <Link to="/dashboard" className="orders-back">
          My account
        </Link>
      </header>

      {loading ? (
        <div className="orders-empty">
          <RefreshCw size={32} className="spin" />
          <h3>Loading order details</h3>
          <p>Please wait while we retrieve your order.</p>
        </div>
      ) : error ? (
        <div className="orders-empty">
          <Package size={42} />
          <h3>Unable to load order</h3>
          <p>{error}</p>
          <button
            type="button"
            className="orders-refresh-button"
            onClick={loadOrder}
          >
            <RefreshCw size={16} />
            Try again
          </button>
          <p>
            <Link to="/my-orders">Return to your orders</Link>
          </p>
        </div>
      ) : order ? (
        <>
          <section className="order-details-intro">
            <span className="dashboard-eyebrow">SMARTBITE AI</span>
            <h1>Order Details</h1>
            <p>Review your order and follow its current status.</p>
          </section>

          <section className="order-details-card">
            <div className="order-details-title">
              <div>
                <span className="order-id-label">ORDER #{order.id}</span>
                <p>
                  <CalendarDays size={15} />
                  {formatDate(order.created_at)}
                </p>
              </div>

              <span className={`order-status status-${order.status}`}>
                {statusLabels[order.status] || order.status}
              </span>
            </div>

            <div className="order-tracking">
              <h2>Order tracking</h2>

              {order.status === "cancelled" ? (
                <div className="order-cancelled">
                  <XCircle size={30} />
                  <div>
                    <strong>Order cancelled</strong>
                    <p>This order has been cancelled.</p>
                  </div>
                </div>
              ) : (
                <div className="tracking-timeline">
                  {steps.map((step, index) => {
                    const StepIcon = step.icon;
                    const completed = index <= currentStep;
                    const active = index === currentStep;

                    return (
                      <div
                        className={`tracking-step ${completed ? "completed" : ""} ${active ? "active" : ""}`}
                        key={step.id}
                      >
                        <div className="tracking-marker">
                          <StepIcon size={19} />
                        </div>

                        <div className="tracking-step-content">
                          <strong>{step.label}</strong>
                          <p>
                            {active
                              ? "Current order status"
                              : step.description}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="order-details-section">
              <h2>Items in your order</h2>

              {(order.items || []).map((item) => (
                <div className="order-detail-item" key={item.id}>
                  <div>
                    <strong>{item.food_name}</strong>
                    <p>
                      {money(item.unit_price)} × {item.quantity}
                    </p>
                  </div>
                  <strong>{money(item.line_total)}</strong>
                </div>
              ))}
            </div>

            <div className="order-details-section">
              <h2>Delivery information</h2>

              <div className="order-address-box">
                <MapPin size={20} />
                <div>
                  <strong>Delivery address</strong>
                  <p>{order.delivery_address}</p>
                </div>
              </div>
            </div>

            <div className="order-details-section">
              <h2>Payment summary</h2>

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
            </div>
          </section>

          <div className="order-details-footer">
            <Link to="/my-orders" className="orders-refresh-button">
              <ArrowLeft size={16} />
              Back to all orders
            </Link>

            <button
              type="button"
              className="orders-refresh-button"
              onClick={loadOrder}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Refresh status
            </button>
          </div>
        </>
      ) : null}
    </main>
  );
}
