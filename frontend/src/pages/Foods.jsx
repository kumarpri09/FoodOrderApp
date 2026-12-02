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
  Trash2,
  X,
  UtensilsCrossed,
  ShieldCheck,
  ShieldBan,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon
} from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../context/AuthContext";
import {
  fetchAdminFoods,
  fetchAdminFoodOptions,
  createAdminFood,
  updateAdminFood,
  updateAdminFoodStatus,
  deleteAdminFood
} from "../services/adminFoodService";

import "./AdminDashboard.css";
import "./Foods.css";

const emptyForm = {
  restaurant_id: "",
  category_id: "",
  name: "",
  description: "",
  price: "",
  image_url: "",
  is_vegetarian: false,
  calories: "",
  preparation_time: ""
};

export default function Foods() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [foods, setFoods] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingFood, setUpdatingFood] = useState(null);
  const [deletingFood, setDeletingFood] = useState(null);

  const [search, setSearch] = useState("");
  const [restaurantFilter, setRestaurantFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [availabilityFilter, setAvailabilityFilter] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 0
  });

  const [showForm, setShowForm] = useState(false);
  const [editingFood, setEditingFood] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const loadOptions = useCallback(async () => {
    const response = await fetchAdminFoodOptions();

    setRestaurants(response.data?.restaurants || []);
    setCategories(response.data?.categories || []);
  }, []);

  const loadFoods = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const [foodResponse] = await Promise.all([
        fetchAdminFoods({
          page,
          limit: 10,
          search,
          restaurant_id: restaurantFilter,
          category_id: categoryFilter,
          is_available: availabilityFilter
        }),
        restaurants.length === 0 && categories.length === 0
          ? loadOptions()
          : Promise.resolve()
      ]);

      setFoods(foodResponse.data || []);
      setPagination(foodResponse.pagination || {
        page,
        limit: 10,
        total: 0,
        totalPages: 0
      });
    } catch (error) {
      console.error("Admin foods error:", error);
      toast.error(
        error.response?.data?.message || "Unable to load food items."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [
    page,
    search,
    restaurantFilter,
    categoryFilter,
    availabilityFilter,
    restaurants.length,
    categories.length,
    loadOptions
  ]);

  useEffect(() => {
    const timer = setTimeout(() => loadFoods(), 300);
    return () => clearTimeout(timer);
  }, [loadFoods]);

  function handleLogout() {
    logout();
    toast.success("Logged out successfully.");
    navigate("/login", { replace: true });
  }

  function openCreateForm() {
    setEditingFood(null);
    setForm({
      ...emptyForm,
      restaurant_id: restaurants[0] ? String(restaurants[0].id) : "",
      category_id: categories[0] ? String(categories[0].id) : ""
    });
    setShowForm(true);
  }

  function openEditForm(food) {
    setEditingFood(food);
    setForm({
      restaurant_id: String(food.restaurant_id ?? ""),
      category_id: String(food.category_id ?? ""),
      name: food.name || "",
      description: food.description || "",
      price: String(food.price ?? ""),
      image_url: food.image_url || "",
      is_vegetarian: Boolean(food.is_vegetarian),
      calories: food.calories == null ? "" : String(food.calories),
      preparation_time:
        food.preparation_time == null
          ? ""
          : String(food.preparation_time)
    });
    setShowForm(true);
  }

  function handleFormChange(event) {
    const { name, value, type, checked } = event.target;

    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value
    }));
  }

  async function handleSaveFood(event) {
    event.preventDefault();

    if (
      !form.restaurant_id ||
      !form.category_id ||
      !form.name.trim() ||
      form.price === ""
    ) {
      toast.error("Restaurant, category, food name, and price are required.");
      return;
    }

    const price = Number(form.price);

    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Enter a valid price greater than zero.");
      return;
    }

    const optionalIntegerFields = [
      ["Calories", form.calories],
      ["Preparation time", form.preparation_time]
    ];

    for (const [label, value] of optionalIntegerFields) {
      if (
        value !== "" &&
        (!Number.isInteger(Number(value)) || Number(value) < 0)
      ) {
        toast.error(`${label} must be a non-negative whole number.`);
        return;
      }
    }

    const payload = {
      restaurant_id: Number(form.restaurant_id),
      category_id: Number(form.category_id),
      name: form.name.trim(),
      description: form.description.trim() || null,
      price,
      image_url: form.image_url.trim() || null,
      is_vegetarian: form.is_vegetarian,
      calories: form.calories === "" ? null : Number(form.calories),
      preparation_time:
        form.preparation_time === ""
          ? null
          : Number(form.preparation_time)
    };

    try {
      setSaving(true);

      const response = editingFood
        ? await updateAdminFood(editingFood.id, payload)
        : await createAdminFood(payload);

      toast.success(
        response.message ||
          (editingFood
            ? "Food item updated successfully."
            : "Food item created successfully.")
      );

      setShowForm(false);
      setEditingFood(null);
      setForm(emptyForm);

      await loadFoods(true);
    } catch (error) {
      console.error("Save food error:", error);
      toast.error(
        error.response?.data?.message || "Unable to save food item."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAvailability(food) {
    try {
      console.log("AVAILABILITY CLICKED:", food.id, food.is_available);
      setUpdatingFood(food.id);

      const nextStatus = !food.is_available;
      const response = await updateAdminFoodStatus(food.id, nextStatus);
      console.log("PATCH RESPONSE:", response);

      setFoods((current) =>
        current.map((item) =>
          item.id === food.id
            ? { ...item, is_available: nextStatus }
            : item
        )
      );

      toast.success(
        response.message ||
          (nextStatus ? "Food item enabled." : "Food item disabled.")
      );
    } catch (error) {
      console.error("Food status error:", error);
      toast.error(
        error.response?.data?.message || "Unable to update availability."
      );
    } finally {
      setUpdatingFood(null);
    }
  }

  async function handleDeleteFood(food) {
    const confirmed = window.confirm(
      `Delete "${food.name}" permanently? This cannot be undone. Existing orders will be preserved, but their food-item reference will be cleared.`
    );

    if (!confirmed) return;

    try {
      setDeletingFood(food.id);

      const response = await deleteAdminFood(food.id);

      toast.success(response.message || "Food item deleted.");

      if (foods.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadFoods(true);
      }
    } catch (error) {
      console.error("Delete food error:", error);
      toast.error(
        error.response?.data?.message || "Unable to delete food item."
      );
    } finally {
      setDeletingFood(null);
    }
  }

  function resetFilters() {
    setSearch("");
    setRestaurantFilter("");
    setCategoryFilter("");
    setAvailabilityFilter("");
    setPage(1);
  }

  const availableCount = foods.filter(
    (food) => food.is_available
  ).length;

  const unavailableCount = foods.filter(
    (food) => !food.is_available
  ).length;

  return (
    <div className="admin-page">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          <div className="admin-brand-icon">
            <ChefHat size={23} />
          </div>
          <span>SmartBite <strong>AI</strong></span>
        </div>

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

        <Link to="/admin/restaurants" className="admin-nav-item">
          <Store size={19} />
          <span>Restaurant management</span>
        </Link>

        <Link to="/admin/foods" className="admin-nav-item active">
          <UtensilsCrossed size={19} />
          <span>Food management</span>
        </Link>

        <div className="admin-sidebar-bottom">
          <div className="admin-profile">
            <div className="admin-avatar">
              {(user?.name || user?.email || "A").charAt(0).toUpperCase()}
            </div>
            <div className="admin-profile-info">
              <strong>{user?.name || "Administrator"}</strong>
              <span>Administrator</span>
            </div>
          </div>

          <button className="admin-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="admin-main foods-main">
        <header className="admin-topbar">
          <div>
            <div className="admin-topbar-label">MENU MANAGEMENT</div>
            <h1>Food Management</h1>
          </div>

          <div className="admin-topbar-actions">
            <div className="admin-live-indicator">
              <span />
              Live system
            </div>

            <button
              className="admin-refresh"
              onClick={() => loadFoods(true)}
              disabled={refreshing}
            >
              <RefreshCw
                size={16}
                className={refreshing ? "foods-spin" : ""}
              />
              Refresh
            </button>
          </div>
        </header>

        <section className="foods-stats">
          <div className="foods-stat-card">
            <div className="foods-stat-icon foods-stat-purple">
              <UtensilsCrossed size={21} />
            </div>
            <div>
              <span>Total food items</span>
              <strong>{pagination.total}</strong>
            </div>
          </div>

          <div className="foods-stat-card">
            <div className="foods-stat-icon foods-stat-green">
              <ShieldCheck size={21} />
            </div>
            <div>
              <span>Available on this page</span>
              <strong>{availableCount}</strong>
            </div>
          </div>

          <div className="foods-stat-card">
            <div className="foods-stat-icon foods-stat-orange">
              <ShieldBan size={21} />
            </div>
            <div>
              <span>Unavailable on this page</span>
              <strong>{unavailableCount}</strong>
            </div>
          </div>
        </section>

        <section className="foods-panel">
          <div className="foods-panel-header">
            <div>
              <h2>Food items</h2>
              <p>Manage menu items, prices, and availability</p>
            </div>

            <button
              className="foods-add-button"
              onClick={openCreateForm}
              disabled={!restaurants.length || !categories.length}
            >
              <Plus size={17} />
              Add food item
            </button>
          </div>

          <div className="foods-toolbar">
            <div className="foods-search">
              <Search size={17} />
              <input
                type="search"
                placeholder="Search food items..."
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
              />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={15} />
                </button>
              )}
            </div>

            <select
              value={restaurantFilter}
              onChange={(event) => {
                setRestaurantFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All restaurants</option>
              {restaurants.map((restaurant) => (
                <option key={restaurant.id} value={restaurant.id}>
                  {restaurant.name}
                </option>
              ))}
            </select>

            <select
              value={categoryFilter}
              onChange={(event) => {
                setCategoryFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              value={availabilityFilter}
              onChange={(event) => {
                setAvailabilityFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="">All availability</option>
              <option value="true">Available</option>
              <option value="false">Unavailable</option>
            </select>

            <button className="foods-reset-button" onClick={resetFilters}>
              Reset
            </button>
          </div>

          <div className="foods-table-wrap">
            <table className="foods-table">
              <thead>
                <tr>
                  <th>Food item</th>
                  <th>Restaurant</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Food type</th>
                  <th>Availability</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="7" className="foods-empty">
                      Loading food items...
                    </td>
                  </tr>
                ) : foods.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="foods-empty">
                      No food items found.
                    </td>
                  </tr>
                ) : (
                  foods.map((food) => (
                    <tr key={food.id}>
                      <td>
                        <div className="foods-identity">
                          {food.image_url ? (
                            <img
                              src={food.image_url}
                              alt={food.name}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="foods-image-placeholder">
                              <ImageIcon size={19} />
                            </div>
                          )}

                          <div>
                            <strong>{food.name}</strong>
                            <span>Food ID #{food.id}</span>
                          </div>
                        </div>
                      </td>

                      <td>{food.restaurant_name || "—"}</td>
                      <td>{food.category_name || "—"}</td>
                      <td className="foods-price">
                        ₹{Number(food.price).toFixed(2)}
                      </td>

                      <td>
                        <span
                          className={
                            food.is_vegetarian
                              ? "foods-type foods-veg"
                              : "foods-type foods-nonveg"
                          }
                        >
                          {food.is_vegetarian ? "Vegetarian" : "Non-veg"}
                        </span>
                      </td>

                      <td>
                        <button
                          className={
                            food.is_available
                              ? "foods-status foods-status-on"
                              : "foods-status foods-status-off"
                          }
                          onClick={() => handleAvailability(food)}
                          disabled={updatingFood === food.id}
                        >
                          {food.is_available ? (
                            <ShieldCheck size={14} />
                          ) : (
                            <ShieldBan size={14} />
                          )}
                          {updatingFood === food.id
                            ? "Updating..."
                            : food.is_available
                              ? "Available"
                              : "Unavailable"}
                        </button>
                      </td>

                      <td>
                        <div className="foods-actions">
                          <button
                            className="foods-edit-button"
                            onClick={() => openEditForm(food)}
                            title="Edit food"
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            className="foods-delete-button"
                            onClick={() => handleDeleteFood(food)}
                            disabled={deletingFood === food.id}
                            title="Delete food"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="foods-pagination">
            <span>
              Showing {foods.length} of {pagination.total} food items
            </span>

            <div>
              <button
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                disabled={page <= 1 || loading}
                aria-label="Previous page"
              >
                <ChevronLeft size={17} />
              </button>

              <span>
                Page {pagination.page || page} of{" "}
                {Math.max(1, pagination.totalPages || 1)}
              </span>

              <button
                onClick={() => setPage((current) => current + 1)}
                disabled={
                  loading ||
                  page >= (pagination.totalPages || 1)
                }
                aria-label="Next page"
              >
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </section>
      </main>

      {showForm && (
        <div
          className="foods-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowForm(false);
            }
          }}
        >
          <section
            className="foods-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="foods-modal-title"
          >
            <div className="foods-modal-header">
              <div>
                <h2 id="foods-modal-title">
                  {editingFood ? "Edit food item" : "Add food item"}
                </h2>
                <p>
                  {editingFood
                    ? "Update the selected menu item."
                    : "Enter the details of the new menu item."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveFood}>
              <div className="foods-form-grid">
                <label>
                  Restaurant *
                  <select
                    name="restaurant_id"
                    value={form.restaurant_id}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="">Select restaurant</option>
                    {restaurants.map((restaurant) => (
                      <option key={restaurant.id} value={restaurant.id}>
                        {restaurant.name}
                        {restaurant.is_active ? "" : " (Inactive)"}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Category *
                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="foods-form-full">
                  Food name *
                  <input
                    name="name"
                    value={form.name}
                    onChange={handleFormChange}
                    placeholder="Enter food name"
                    required
                    maxLength={150}
                  />
                </label>

                <label className="foods-form-full">
                  Description
                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Describe the food item"
                    rows={3}
                  />
                </label>

                <label>
                  Price (₹) *
                  <input
                    name="price"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.price}
                    onChange={handleFormChange}
                    placeholder="Enter price"
                    required
                  />
                </label>

                <label>
                  Preparation time (minutes)
                  <input
                    name="preparation_time"
                    type="number"
                    min="0"
                    step="1"
                    value={form.preparation_time}
                    onChange={handleFormChange}
                    placeholder="e.g. 15"
                  />
                </label>

                <label className="foods-form-full">
                  Image URL
                  <input
                    name="image_url"
                    type="url"
                    value={form.image_url}
                    onChange={handleFormChange}
                    placeholder="https://example.com/food-image.jpg"
                  />
                </label>

                <label>
                  Calories
                  <input
                    name="calories"
                    type="number"
                    min="0"
                    step="1"
                    value={form.calories}
                    onChange={handleFormChange}
                    placeholder="e.g. 450"
                  />
                </label>

                <label className="foods-checkbox-label">
                  <input
                    type="checkbox"
                    name="is_vegetarian"
                    checked={form.is_vegetarian}
                    onChange={handleFormChange}
                  />
                  Vegetarian food
                </label>
              </div>

              <div className="foods-modal-footer">
                <button
                  type="button"
                  className="foods-cancel-button"
                  onClick={() => setShowForm(false)}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="foods-save-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingFood
                      ? "Save changes"
                      : "Create food item"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
