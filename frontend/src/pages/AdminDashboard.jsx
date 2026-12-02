import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChefHat,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Store,
  IndianRupee,
  Clock3,
  CheckCircle2,
  RefreshCw,
  Search,
  LogOut,
  Package,
  MapPin,
  Phone,
  Mail,
  User,
  CalendarDays,
  ArrowUpRight
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import {
  fetchAllAdminOrders,
  updateAdminOrderStatus
} from "../services/adminOrderService";

import "./AdminDashboard.css";

const transitions = {
  placed: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["out_for_delivery", "cancelled"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: []
};

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "Date unavailable";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
};

const readableStatus = (status) =>
  String(status || "").replaceAll("_", " ");

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [updatingOrder, setUpdatingOrder] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const loadOrders = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      setError("");

      const response = await fetchAllAdminOrders();
      setOrders(response.data || []);
    } catch (err) {
      console.error("Admin orders error:", err);

      const message =
        err.response?.data?.message ||
        "Unable to load orders. Please try again.";

      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const stats = useMemo(() => {
    const totalRevenue = orders.reduce(
      (sum, order) => sum + Number(order.total_amount || 0),
      0
    );

    const activeOrders = orders.filter((order) =>
      ["placed", "confirmed", "preparing", "out_for_delivery"].includes(
        order.status
      )
    ).length;

    const deliveredOrders = orders.filter(
      (order) => order.status === "delivered"
    ).length;

    return {
      total: orders.length,
      revenue: totalRevenue,
      active: activeOrders,
      delivered: deliveredOrders
    };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const term = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus =
        statusFilter === "all" || order.status === statusFilter;

      const searchableText = [
        order.id,
        order.customer_name,
        order.customer_email,
        order.customer_phone,
        order.delivery_address,
        ...(order.items || []).map((item) => item.food_name)
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!term || searchableText.includes(term));
    });
  }, [orders, search, statusFilter]);

  async function handleStatusChange(orderId, nextStatus) {
    const order = orders.find((item) => String(item.id) === String(orderId));

    if (!order || !transitions[order.status]?.includes(nextStatus)) {
      toast.error("This status transition is not allowed.");
      return;
    }

    try {
      setUpdatingOrder(orderId);

      await updateAdminOrderStatus(orderId, nextStatus);

      setOrders((currentOrders) =>
        currentOrders.map((item) =>
          String(item.id) === String(orderId)
            ? { ...item, status: nextStatus, updated_at: new Date().toISOString() }
            : item
        )
      );

      toast.success(`Order #${orderId} updated to ${readableStatus(nextStatus)}.`);
    } catch (err) {
      console.error("Order status update error:", err);

      toast.error(
        err.response?.data?.message || "Unable to update order status."
      );
    } finally {
      setUpdatingOrder(null);
    }
  }

  function handleLogout() {
    logout();
    toast.success("Logged out successfully.");
    navigate("/login", { replace: true });
  }

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span className="admin-brand-icon"><ChefHat size={25} /></span>
          <span>SmartBite <strong>AI</strong></span>
        </Link>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <div className="admin-nav-item active">
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </div>

        <a href="#admin-orders" className="admin-nav-item">
          <ShoppingBag size={19} />
          <span>Order management</span>
        </a>

        <Link to="/admin/customers" className="admin-nav-item">
          <Users size={19} />
          <span>Customer management</span>
        </Link>

        <Link to="/admin/restaurants" className="admin-nav-item">
          <Store size={19} />
          <span>Restaurant management</span>
        </Link>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {(user?.full_name || "A").charAt(0).toUpperCase()}
            </div>
            <div className="admin-profile-info">
              <strong>{user?.full_name || "Administrator"}</strong>
              <span>Administrator</span>
            </div>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">SMARTBITE AI / ADMIN</span>
            <h1>Dashboard</h1>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-live-indicator">
              <span /> Management panel
            </span>
            <button
              className="admin-refresh"
              onClick={() => loadOrders(true)}
              disabled={loading || refreshing}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "admin-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        <section className="admin-welcome">
          <div>
            <p className="admin-eyebrow">OVERVIEW</p>
            <h2>Welcome back, {user?.full_name?.split(" ")[0] || "Admin"}!</h2>
            <p>Here's what's happening with your food orders.</p>
          </div>
          <div className="admin-welcome-icon">
            <ChefHat size={46} />
          </div>
        </section>

        <section className="admin-stats">
          <article className="admin-stat-card">
            <div className="admin-stat-icon purple"><ShoppingBag size={21} /></div>
            <span>Total orders</span>
            <strong>{stats.total}</strong>
            <small>All recorded orders</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon orange"><IndianRupee size={21} /></div>
            <span>Order value</span>
            <strong>{money(stats.revenue)}</strong>
            <small>Sum of order totals</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon blue"><Clock3 size={21} /></div>
            <span>Active orders</span>
            <strong>{stats.active}</strong>
            <small>Orders not yet completed</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon green"><CheckCircle2 size={21} /></div>
            <span>Delivered</span>
            <strong>{stats.delivered}</strong>
            <small>Successfully delivered</small>
          </article>
        </section>

        <section className="admin-orders-section" id="admin-orders">
          <div className="admin-section-heading">
            <div>
              <p className="admin-eyebrow">ORDER OPERATIONS</p>
              <h2>All orders</h2>
              <p>Review customer orders and manage their progress.</p>
            </div>
            <span className="admin-order-count">
              {filteredOrders.length} shown
            </span>
          </div>

          <div className="admin-order-toolbar">
            <div className="admin-search">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search order, customer, email or food..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              className="admin-filter"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              aria-label="Filter orders by status"
            >
              <option value="all">All statuses</option>
              <option value="placed">Placed</option>
              <option value="confirmed">Confirmed</option>
              <option value="preparing">Preparing</option>
              <option value="out_for_delivery">Out for delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {loading ? (
            <div className="admin-state">
              <RefreshCw size={30} className="admin-spin" />
              <p>Loading order management...</p>
            </div>
          ) : error ? (
            <div className="admin-state">
              <Package size={34} />
              <h3>Unable to load orders</h3>
              <p>{error}</p>
              <button onClick={() => loadOrders()} className="admin-primary-button">
                Try again
              </button>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="admin-state">
              <Package size={38} />
              <h3>No orders found</h3>
              <p>Try changing your search or status filter.</p>
            </div>
          ) : (
            <div className="admin-order-list">
              {filteredOrders.map((order) => {
                const nextStatuses = transitions[order.status] || [];
                const isUpdating = String(updatingOrder) === String(order.id);

                return (
                  <article className="admin-order-card" key={order.id}>
                    <div className="admin-order-card-header">
                      <div>
                        <span className="admin-order-number">ORDER #{order.id}</span>
                        <span className="admin-order-date">
                          <CalendarDays size={14} />
                          {formatDate(order.created_at)}
                        </span>
                      </div>

                      <span className={`admin-status status-${order.status}`}>
                        {readableStatus(order.status)}
                      </span>
                    </div>

                    <div className="admin-order-card-body">
                      <div className="admin-customer-block">
                        <h3><User size={17} /> Customer</h3>
                        <strong>{order.customer_name || "Unknown customer"}</strong>
                        <span><Mail size={14} /> {order.customer_email || "No email"}</span>
                        <span><Phone size={14} /> {order.customer_phone || "No phone"}</span>
                      </div>

                      <div className="admin-items-block">
                        <h3><ShoppingBag size={17} /> Items ordered</h3>
                        {(order.items || []).map((item) => (
                          <div className="admin-item-row" key={item.id}>
                            <span>{item.food_name} <small>× {item.quantity}</small></span>
                            <strong>{money(item.line_total)}</strong>
                          </div>
                        ))}
                        <div className="admin-order-total">
                          <span>Subtotal</span>
                          <strong>{money(order.subtotal)}</strong>
                        </div>
                        <div className="admin-order-total">
                          <span>Delivery fee</span>
                          <strong>{money(order.delivery_fee)}</strong>
                        </div>
                        <div className="admin-order-total grand-total">
                          <span>Total amount</span>
                          <strong>{money(order.total_amount)}</strong>
                        </div>
                      </div>

                      <div className="admin-delivery-block">
                        <h3><MapPin size={17} /> Delivery address</h3>
                        <p>{order.delivery_address || "No address provided"}</p>
                        <span className="admin-user-id">Customer ID: {order.user_id}</span>
                      </div>
                    </div>

                    <div className="admin-order-card-footer">
                      <div className="admin-current-status">
                        Current status:
                        <strong>{readableStatus(order.status)}</strong>
                      </div>

                      <div className="admin-status-control">
                        <label htmlFor={`status-${order.id}`}>Update status</label>
                        <select
                          id={`status-${order.id}`}
                          value=""
                          disabled={isUpdating || nextStatuses.length === 0}
                          onChange={(event) => {
                            const value = event.target.value;
                            if (value) handleStatusChange(order.id, value);
                          }}
                        >
                          <option value="">
                            {isUpdating
                              ? "Updating..."
                              : nextStatuses.length
                                ? "Choose next status"
                                : "No further changes"}
                          </option>
                          {nextStatuses.map((status) => (
                            <option value={status} key={status}>
                              {readableStatus(status)}
                            </option>
                          ))}
                        </select>
                        {isUpdating && <RefreshCw size={16} className="admin-spin" />}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <footer className="admin-footer">
          <span>SmartBite AI Admin Panel</span>
          <Link to="/">View customer website <ArrowUpRight size={14} /></Link>
        </footer>
      </main>
    </div>
  );
}
