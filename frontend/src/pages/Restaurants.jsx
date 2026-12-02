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
  Plus,
  Pencil,
  X,
  MapPin,
  Star,
  Clock,
  UtensilsCrossed,
  ShieldCheck,
  ShieldBan,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import {
  fetchAdminRestaurants,
  createAdminRestaurant,
  updateAdminRestaurant,
  updateAdminRestaurantStatus
} from "../services/adminRestaurantService";

import "./AdminDashboard.css";
import "./Restaurants.css";

const emptyForm = {
  name: "",
  description: "",
  address: "",
  image_url: "",
  rating: "0",
  delivery_time: ""
};

export default function Restaurants() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [restaurants, setRestaurants] = useState([]);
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

  const [showForm, setShowForm] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [updatingRestaurant, setUpdatingRestaurant] = useState(null);

  const loadRestaurants = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const response = await fetchAdminRestaurants({
        page,
        limit: 10,
        search
      });

      setRestaurants(response.data || []);
      setPagination(response.pagination || {
        page,
        limit: 10,
        total: 0,
        totalPages: 0
      });
    } catch (error) {
      console.error("Admin restaurants error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load restaurants."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search]);

  useEffect(() => {
    const timer = setTimeout(() => loadRestaurants(), 350);
    return () => clearTimeout(timer);
  }, [loadRestaurants]);

  function handleLogout() {
    logout();
    toast.success("Logged out successfully.");
    navigate("/login", { replace: true });
  }

  function handleSearchChange(event) {
    setSearch(event.target.value);
    setPage(1);
  }

  function openCreateForm() {
    setEditingRestaurant(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEditForm(restaurant) {
    setEditingRestaurant(restaurant);
    setForm({
      name: restaurant.name || "",
      description: restaurant.description || "",
      address: restaurant.address || "",
      image_url: restaurant.image_url || "",
      rating: String(restaurant.rating ?? 0),
      delivery_time: restaurant.delivery_time || ""
    });
    setShowForm(true);
  }

  function handleFormChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSaveRestaurant(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.address.trim()) {
      toast.error("Restaurant name and address are required.");
      return;
    }

    const rating = Number(form.rating);

    if (!Number.isFinite(rating) || rating < 0 || rating > 5) {
      toast.error("Rating must be between 0 and 5.");
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      address: form.address.trim(),
      image_url: form.image_url.trim(),
      rating,
      delivery_time: form.delivery_time.trim()
    };

    try {
      setSaving(true);

      const response = editingRestaurant
        ? await updateAdminRestaurant(editingRestaurant.id, payload)
        : await createAdminRestaurant(payload);

      toast.success(
        response.message ||
        (editingRestaurant
          ? "Restaurant updated successfully."
          : "Restaurant created successfully.")
      );

      setShowForm(false);
      setEditingRestaurant(null);
      setForm(emptyForm);

      await loadRestaurants(true);
    } catch (error) {
      console.error("Save restaurant error:", error);
      toast.error(
        error.response?.data?.message || "Unable to save restaurant."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleRestaurantStatus(restaurant) {
    const nextStatus = !restaurant.is_active;
    const action = nextStatus ? "activate" : "deactivate";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${restaurant.name}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingRestaurant(String(restaurant.id));

      const response = await updateAdminRestaurantStatus(
        restaurant.id,
        nextStatus
      );

      setRestaurants((current) =>
        current.map((item) =>
          String(item.id) === String(restaurant.id)
            ? { ...item, is_active: nextStatus }
            : item
        )
      );

      toast.success(response.message || "Restaurant status updated.");
    } catch (error) {
      console.error("Restaurant status error:", error);
      toast.error(
        error.response?.data?.message || "Unable to update restaurant status."
      );
    } finally {
      setUpdatingRestaurant(null);
    }
  }

  const totalRestaurants = pagination.total || 0;
  const activeRestaurants = restaurants.filter(
    (item) => item.is_active
  ).length;
  const inactiveRestaurants = restaurants.filter(
    (item) => !item.is_active
  ).length;

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand">
          <span className="admin-brand-icon">
            <ChefHat size={25} />
          </span>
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

        <Link to="/admin/customers" className="admin-nav-item">
          <Users size={19} />
          <span>Customer management</span>
        </Link>

        <Link to="/admin/restaurants" className="admin-nav-item active">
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

      <main className="admin-main restaurants-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-topbar-label">SMARTBITE AI / ADMIN</span>
            <h1>Restaurant Management</h1>
          </div>

          <div className="admin-topbar-actions">
            <span className="admin-live-indicator">
              <span /> Management panel
            </span>

            <button
              className="admin-refresh"
              onClick={() => loadRestaurants(true)}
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
            <p className="admin-eyebrow">RESTAURANT DIRECTORY</p>
            <h2>Manage your restaurants</h2>
            <p>
              Add restaurants, update their details, and manage availability.
            </p>
          </div>
          <div className="admin-welcome-icon">
            <Store size={43} />
          </div>
        </section>

        <section className="admin-stats restaurants-stats">
          <article className="admin-stat-card">
            <div className="admin-stat-icon purple">
              <Store size={21} />
            </div>
            <span>Total restaurants</span>
            <strong>{totalRestaurants}</strong>
            <small>Registered restaurants</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon green">
              <ShieldCheck size={21} />
            </div>
            <span>Active on this page</span>
            <strong>{activeRestaurants}</strong>
            <small>Currently accepting management</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon orange">
              <ShieldBan size={21} />
            </div>
            <span>Inactive on this page</span>
            <strong>{inactiveRestaurants}</strong>
            <small>Currently deactivated</small>
          </article>

          <article className="admin-stat-card">
            <div className="admin-stat-icon blue">
              <UtensilsCrossed size={21} />
            </div>
            <span>Current page</span>
            <strong>{pagination.page || 1}</strong>
            <small>Of {pagination.totalPages || 1} pages</small>
          </article>
        </section>

        <section className="restaurants-panel">
          <div className="restaurants-panel-header">
            <div>
              <h2>Registered restaurants</h2>
              <p>Search, add, edit, and manage restaurant accounts.</p>
            </div>

            <div className="restaurants-toolbar">
              <div className="restaurants-search">
                <Search size={17} />
                <input
                  type="search"
                  placeholder="Search restaurants..."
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

              <button
                className="restaurant-add-button"
                onClick={openCreateForm}
              >
                <Plus size={17} />
                Add restaurant
              </button>
            </div>
          </div>

          {loading ? (
            <div className="restaurants-state">
              <RefreshCw className="admin-spin" size={25} />
              <p>Loading restaurants...</p>
            </div>
          ) : restaurants.length === 0 ? (
            <div className="restaurants-state">
              <Store size={35} />
              <h3>No restaurants found</h3>
              <p>Try changing your search term or add a restaurant.</p>
            </div>
          ) : (
            <>
              <div className="restaurants-table-wrap">
                <table className="restaurants-table">
                  <thead>
                    <tr>
                      <th>Restaurant</th>
                      <th>Address</th>
                      <th>Rating</th>
                      <th>Delivery</th>
                      <th>Food items</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {restaurants.map((restaurant) => (
                      <tr key={restaurant.id}>
                        <td>
                          <div className="restaurant-identity">
                            {restaurant.image_url ? (
                              <img
                                src={restaurant.image_url}
                                alt={restaurant.name}
                                onError={(event) => {
                                  event.currentTarget.style.display = "none";
                                }}
                              />
                            ) : (
                              <div className="restaurant-avatar">
                                <Store size={20} />
                              </div>
                            )}

                            <div>
                              <strong>{restaurant.name}</strong>
                              <span>Restaurant #{restaurant.id}</span>
                            </div>
                          </div>
                        </td>

                        <td>
                          <span className="restaurant-address">
                            <MapPin size={14} />
                            {restaurant.address || "Not provided"}
                          </span>
                        </td>

                        <td>
                          <span className="restaurant-rating">
                            <Star size={15} />
                            {Number(restaurant.rating || 0).toFixed(1)}
                          </span>
                        </td>

                        <td>
                          <span className="restaurant-delivery">
                            <Clock size={14} />
                            {restaurant.delivery_time || "Not set"}
                          </span>
                        </td>

                        <td>
                          <div className="restaurant-food-count">
                            <strong>{restaurant.total_food_items || 0}</strong>
                            <span>
                              {restaurant.available_food_items || 0} available
                            </span>
                          </div>
                        </td>

                        <td>
                          <span className={`restaurant-status ${
                            restaurant.is_active ? "is-active" : "is-inactive"
                          }`}>
                            {restaurant.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>

                        <td>
                          <div className="restaurant-actions">
                            <button
                              className="restaurant-edit-button"
                              onClick={() => openEditForm(restaurant)}
                              title="Edit restaurant"
                            >
                              <Pencil size={15} />
                            </button>

                            <button
                              className={`restaurant-toggle-button ${
                                restaurant.is_active ? "deactivate" : "activate"
                              }`}
                              onClick={() => handleRestaurantStatus(restaurant)}
                              disabled={
                                updatingRestaurant === String(restaurant.id)
                              }
                            >
                              {updatingRestaurant === String(restaurant.id)
                                ? "Updating..."
                                : restaurant.is_active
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

              <div className="restaurants-pagination">
                <span>
                  Showing {restaurants.length} of {totalRestaurants} restaurants
                </span>

                <div>
                  <button
                    onClick={() =>
                      setPage((current) => Math.max(1, current - 1))
                    }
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

      {showForm && (
        <div
          className="restaurant-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <section className="restaurant-modal">
            <header className="restaurant-modal-header">
              <div>
                <span className="admin-eyebrow">RESTAURANT DETAILS</span>
                <h2>
                  {editingRestaurant ? "Edit restaurant" : "Add restaurant"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </header>

            <form onSubmit={handleSaveRestaurant}>
              <div className="restaurant-form-grid">
                <label className="restaurant-form-full">
                  Restaurant name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    placeholder="Enter restaurant name"
                    required
                    maxLength={150}
                  />
                </label>

                <label className="restaurant-form-full">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Describe the restaurant"
                    rows={3}
                  />
                </label>

                <label className="restaurant-form-full">
                  Address *
                  <input
                    name="address"
                    value={form.address}
                    onChange={handleFormChange}
                    placeholder="Enter restaurant address"
                    required
                  />
                </label>

                <label className="restaurant-form-full">
                  Image URL
                  <input
                    name="image_url"
                    type="url"
                    value={form.image_url}
                    onChange={handleFormChange}
                    placeholder="https://example.com/restaurant.jpg"
                  />
                </label>

                <label>
                  Rating (0–5)
                  <input
                    name="rating"
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={form.rating}
                    onChange={handleFormChange}
                  />
                </label>

                <label>
                  Delivery time
                  <input
                    name="delivery_time"
                    value={form.delivery_time}
                    onChange={handleFormChange}
                    placeholder="25-35 min"
                  />
                </label>
              </div>

              <div className="restaurant-form-actions">
                <button
                  type="button"
                  className="restaurant-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="restaurant-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingRestaurant
                      ? "Save changes"
                      : "Create restaurant"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
