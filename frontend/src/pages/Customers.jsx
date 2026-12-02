import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ChefHat,
  LayoutDashboard,
  ShoppingBag,
  Users,
  Store,
  LogOut,
  RefreshCw,
  Search,
  Eye,
  X,
  Mail,
  Phone,
  CalendarDays,
  IndianRupee,
  Package,
  MapPin,
  UserRound,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  ShieldBan
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import {
  fetchAdminCustomers,
  fetchAdminCustomerById,
  fetchAdminCustomerOrders,
  updateAdminCustomerStatus
} from "../services/adminCustomerService";

import "./Customers.css";

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(Number(value || 0));

const formatDate = (value) => {
  if (!value) return "Not available";

  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short"
  });
};

const readableStatus = (status) =>
  String(status || "").replaceAll("_", " ");

export default function Customers() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [updatingCustomer, setUpdatingCustomer] = useState(null);

  const loadCustomers = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await fetchAdminCustomers({
        page,
        limit: 10,
        search
      });

      setCustomers(response.data || []);
      setPagination(response.pagination || {
        page,
        limit: 10,
        total: 0,
        totalPages: 0
      });
    } catch (error) {
      console.error("Admin customers error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load customers."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(() => loadCustomers(), 350);
    return () => clearTimeout(timer);
  }, [loadCustomers]);

  async function openCustomerDetails(customerId) {
    try {
      setDetailsLoading(true);
      setSelectedCustomer(null);
      setCustomerOrders([]);

      const [profileResponse, ordersResponse] = await Promise.all([
        fetchAdminCustomerById(customerId),
        fetchAdminCustomerOrders(customerId)
      ]);

      setSelectedCustomer(profileResponse.data);
      setCustomerOrders(ordersResponse.data || []);
    } catch (error) {
      console.error("Customer details error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load customer details."
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  async function handleCustomerStatus(customer) {
    const nextStatus = !customer.is_active;
    const action = nextStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${customer.full_name}'s account?`
    );

    if (!confirmed) return;

    try {
      setUpdatingCustomer(String(customer.id));

      const response = await updateAdminCustomerStatus(
        customer.id,
        nextStatus
      );

      setCustomers((current) =>
        current.map((item) =>
          String(item.id) === String(customer.id)
            ? { ...item, is_active: nextStatus }
            : item
        )
      );

      setSelectedCustomer((current) =>
        current && String(current.id) === String(customer.id)
          ? { ...current, is_active: nextStatus }
          : current
      );

      toast.success(response.message || "Customer status updated.");
    } catch (error) {
      console.error("Customer status error:", error);
      toast.error(
        error.response?.data?.message || "Unable to update customer status."
      );
    } finally {
      setUpdatingCustomer(null);
    }
  }

  function handleLogout() {
    logout();
    toast.success("Logged out successfully.");
    navigate("/login", { replace: true });
  }

  function handleSearchChange(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  const totalCustomers = pagination.total || 0;
  const activeCustomers = customers.filter((item) => item.is_active).length;
  const inactiveCustomers = customers.filter((item) => !item.is_active).length;

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span className="admin-brand-icon"><ChefHat size={25} /></span>
          <span>SmartBite <strong>AI</strong></span>
        </Link>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <Link to="/admin" className="admin-nav-item">
          <LayoutDashboard size={19} />
          <span>Dashboard</span>
        </Link>

        <Link to="/admin#admin-orders" className="admin-nav-item">
          <ShoppingBag size={19} />
          <span>Order management</span>
        </Link>

        <Link to="/admin/customers" className="admin-nav-item active">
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

      <main className="admin-main customers-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">SMARTBITE AI / ADMIN</span>
            <h1>Customer Management</h1>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-live-indicator">
              <span /> Management panel
            </span>

            <button
              className="admin-refresh"
              onClick={() => loadCustomers(true)}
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
            <p className="admin-eyebrow">CUSTOMER DIRECTORY</p>
            <h2>Manage your customers</h2>
            <p>View customer profiles, track orders, and manage account access.</p>
          </div>
          <div className="admin-welcome-icon">
            <Users size={43} />
          </div>
        </section>

        <section className="admin-stats customers-stats">
          <article className="admin-stat-card">
            <div className="admin-stat-icon purple"><Users size={21} /></div>
            <span>Total customers</span>
            <strong>{totalCustomers}</strong>
            <small>Registered customer accounts</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon blue"><ShieldCheck size={21} /></div>
            <span>Active on this page</span>
            <strong>{activeCustomers}</strong>
            <small>Currently active accounts</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon orange"><ShieldBan size={21} /></div>
            <span>Inactive on this page</span>
            <strong>{inactiveCustomers}</strong>
            <small>Currently deactivated accounts</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon green"><Package size={21} /></div>
            <span>Current page</span>
            <strong>{pagination.page || 1}</strong>
            <small>Of {pagination.totalPages || 1} pages</small>
          </article>
        </section>

        <section className="customers-panel">
          <div className="customers-panel-header">
            <div>
              <h2>Registered customers</h2>
              <p>Search and manage customer accounts.</p>
            </div>

            <div className="customers-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search name, email or phone..."
                value={search}
                onChange={handleSearchChange}
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="customers-state">
              <RefreshCw className="admin-spin" size={25} />
              <p>Loading customers...</p>
            </div>
          ) : customers.length === 0 ? (
            <div className="customers-state">
              <Users size={34} />
              <h3>No customers found</h3>
              <p>Try changing your search term.</p>
            </div>
          ) : (
            <>
              <div className="customers-table-wrap">
                <table className="customers-table">
                  <thead>
                    <tr>
                      <th>Customer</th>
                      <th>Contact</th>
                      <th>Orders</th>
                      <th>Joined</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {customers.map((customer) => (
                      <tr key={customer.id}>
                        <td>
                          <div className="customer-identity">
                            <div className="customer-avatar">
                              {(customer.full_name || "C")
                                .charAt(0)
                                .toUpperCase()}
                            </div>
                            <div>
                              <strong>{customer.full_name}</strong>
                              <span>Customer #{customer.id}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <div className="customer-contact">
                            <span><Mail size={13} /> {customer.email}</span>
                            <span><Phone size={13} /> {customer.phone || "No phone"}</span>
                          </div>
                        </td>

                        <td>
                          <span className="customer-order-count">
                            {customer.total_orders || 0}
                          </span>
                        </td>

                        <td>{formatDate(customer.created_at)}</td>

                        <td>
                          <span className={`customer-status ${
                            customer.is_active ? "is-active" : "is-inactive"
                          }`}>
                            {customer.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="customer-actions">
                            <button
                              className="customer-view-button"
                              onClick={() => openCustomerDetails(customer.id)}
                              title="View customer"
                            >
                              <Eye size={16} />
                            </button>

                            <button
                              className={`customer-toggle-button ${
                                customer.is_active ? "deactivate" : "activate"
                              }`}
                              onClick={() => handleCustomerStatus(customer)}
                              disabled={updatingCustomer === String(customer.id)}
                            >
                              {updatingCustomer === String(customer.id)
                                ? "Updating..."
                                : customer.is_active
                                  ? "Deactivate"
                                  : "Activate"}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="customers-pagination">
                <span>
                  Showing {customers.length} of {totalCustomers} customers
                </span>

                <div>
                  <button
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={page <= 1}
                  >
                    <ChevronLeft size={16} />
                    Previous
                  </button>

                  <strong>
                    {pagination.page || page} / {pagination.totalPages || 1}
                  </strong>

                  <button
                    onClick={() =>
                      setPage((current) =>
                        Math.min(pagination.totalPages || 1, current + 1)
                      )
                    }
                    disabled={page >= (pagination.totalPages || 1)}
                  >
                    Next
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </main>

      {(detailsLoading || selectedCustomer) && (
        <div
          className="customer-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedCustomer(null);
              setDetailsLoading(false);
            }
          }}
        >
          <section className="customer-modal">
            <header className="customer-modal-header">
              <div>
                <span className="admin-eyebrow">CUSTOMER PROFILE</span>
                <h2>Customer details</h2>
              </div>
              <button
                onClick={() => {
                  setSelectedCustomer(null);
                  setDetailsLoading(false);
                }}
                aria-label="Close details"
              >
                <X size={21} />
              </button>
            </header>

            {detailsLoading ? (
              <div className="customers-state">
                <RefreshCw className="admin-spin" size={25} />
                <p>Loading customer profile and order history...</p>
              </div>
            ) : selectedCustomer && (
              <div className="customer-modal-content">
                <div className="customer-detail-heading">
                  <div className="customer-detail-avatar">
                    {(selectedCustomer.full_name || "C")
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div>
                    <h3>{selectedCustomer.full_name}</h3>
                    <span>Customer #{selectedCustomer.id}</span>
                    <div>
                      <span className={`customer-status ${
                        selectedCustomer.is_active ? "is-active" : "is-inactive"
                      }`}>
                        {selectedCustomer.is_active ? "Active account" : "Inactive account"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="customer-detail-grid">
                  <div>
                    <Mail size={16} />
                    <span>Email</span>
                    <strong>{selectedCustomer.email}</strong>
                  </div>
                  <div>
                    <Phone size={16} />
                    <span>Phone</span>
                    <strong>{selectedCustomer.phone || "Not provided"}</strong>
                  </div>
                  <div>
                    <CalendarDays size={16} />
                    <span>Joined</span>
                    <strong>{formatDate(selectedCustomer.created_at)}</strong>
                  </div>
                  <div>
                    <Package size={16} />
                    <span>Total orders</span>
                    <strong>{selectedCustomer.total_orders || 0}</strong>
                  </div>
                  <div>
                    <IndianRupee size={16} />
                    <span>Total spent</span>
                    <strong>{money(selectedCustomer.total_spent)}</strong>
                  </div>
                  <div>
                    <UserRound size={16} />
                    <span>Account role</span>
                    <strong>{selectedCustomer.role}</strong>
                  </div>
                </div>

                <div className="customer-modal-action">
                  <button
                    className={`customer-toggle-button ${
                      selectedCustomer.is_active ? "deactivate" : "activate"
                    }`}
                    disabled={updatingCustomer === String(selectedCustomer.id)}
                    onClick={() => handleCustomerStatus(selectedCustomer)}
                  >
                    {selectedCustomer.is_active
                      ? "Deactivate account"
                      : "Activate account"}
                  </button>
                </div>

                <div className="customer-order-history">
                  <h3>Order history ({customerOrders.length})</h3>

                  {customerOrders.length === 0 ? (
                    <p className="customer-no-orders">This customer has no orders yet.</p>
                  ) : (
                    customerOrders.map((order) => (
                      <article className="customer-order-card" key={order.id}>
                        <div className="customer-order-card-top">
                          <strong>Order #{order.id}</strong>
                          <span className={`customer-order-status status-${order.status}`}>
                            {readableStatus(order.status)}
                          </span>
                        </div>

                        <div className="customer-order-meta">
                          <span>{formatDate(order.created_at)}</span>
                          <strong>{money(order.total_amount)}</strong>
                        </div>

                        <div className="customer-order-address">
                          <MapPin size={14} />
                          {order.delivery_address || "No delivery address"}
                        </div>

                        <div className="customer-order-items">
                          {(order.items || []).map((item) => (
                            <div key={item.id}>
                              <span>{item.food_name} × {item.quantity}</span>
                              <strong>{money(item.line_total)}</strong>
                            </div>
                          ))}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
