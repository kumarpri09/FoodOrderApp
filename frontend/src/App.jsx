import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import {
  Search, ShoppingBag, MapPin, Clock, Star, Plus, Minus,
  X, Leaf, Utensils, ArrowRight, Trash2, ChefHat,
  Menu, RefreshCw
} from "lucide-react";
import toast from "react-hot-toast";

import { fetchFoods, fetchRestaurants } from "./services/foodService";
import { createOrder } from "./services/orderService";
import "./App.css";

const categories = [
  { name: "All", emoji: "🍽️" },
  { name: "Indian", emoji: "🍛" },
  { name: "Pizza", emoji: "🍕" },
  { name: "Burgers", emoji: "🍔" },
  { name: "Healthy", emoji: "🥗" },
  { name: "Desserts", emoji: "🍰" },
  { name: "Chinese", emoji: "🥡" }
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(Number(value || 0));

function App() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [foods, setFoods] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All");
  const [vegetarianOnly, setVegetarianOnly] = useState(false);
  const [cart, setCart] = useState(() => {
    try {
      const savedCart = localStorage.getItem("smartbite_cart");
      return savedCart ? JSON.parse(savedCart) : {};
    } catch (error) {
      console.error("Unable to restore saved cart:", error);
      return {};
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);

  function handleLogout() {
    logout();
    setMobileMenuOpen(false);
    toast.success("You have been logged out");
  }

  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [foodData, restaurantData] = await Promise.all([
        fetchFoods(),
        fetchRestaurants()
      ]);

      setFoods(foodData);
      setRestaurants(restaurantData);
    } catch (err) {
      console.error("SmartBite API error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to connect to SmartBite server. Please check that the backend is running."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // Persist cart whenever its contents change.
  useEffect(() => {
    localStorage.setItem("smartbite_cart", JSON.stringify(cart));
  }, [cart]);

  const filteredFoods = useMemo(() => {
    return foods.filter((food) => {
      const matchesSearch =
        food.name?.toLowerCase().includes(search.toLowerCase()) ||
        food.description?.toLowerCase().includes(search.toLowerCase()) ||
        food.restaurant?.toLowerCase().includes(search.toLowerCase());

      const matchesCategory =
        activeCategory === "All" ||
        food.category?.toLowerCase() === activeCategory.toLowerCase();

      const matchesVegetarian =
        !vegetarianOnly || food.is_vegetarian === true;

      return matchesSearch && matchesCategory && matchesVegetarian;
    });
  }, [foods, search, activeCategory, vegetarianOnly]);

  const cartItems = Object.values(cart);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (sum, item) => sum + Number(item.price) * item.quantity,
    0
  );
  const deliveryFee = subtotal > 0 ? 30 : 0;
  const total = subtotal + deliveryFee;

  function addToCart(food) {
    setCart((previous) => {
      const current = previous[food.id];
      return {
        ...previous,
        [food.id]: {
          ...food,
          quantity: current ? current.quantity + 1 : 1
        }
      };
    });
    toast.success(`${food.name} added to cart`);
  }

  function updateQuantity(id, change) {
    setCart((previous) => {
      const current = previous[id];
      if (!current) return previous;

      const quantity = current.quantity + change;
      const updated = { ...previous };

      if (quantity <= 0) {
        delete updated[id];
      } else {
        updated[id] = { ...current, quantity };
      }

      return updated;
    });
  }

  function removeFromCart(id) {
    setCart((previous) => {
      const updated = { ...previous };
      delete updated[id];
      return updated;
    });
    toast.success("Item removed from cart");
  }

  function checkoutPreview() {
    if (!cartItems.length) {
      toast.error("Your cart is empty");
      return;
    }

    if (!isAuthenticated) {
      toast.error("Please log in before placing an order");
      navigate("/login");
      return;
    }

    setCartOpen(false);
    setPlacedOrder(null);
    setCheckoutOpen(true);
  }

  async function handlePlaceOrder(event) {
    event.preventDefault();

    if (deliveryAddress.trim().length < 5) {
      toast.error("Please enter a valid delivery address");
      return;
    }

    if (!cartItems.length) {
      toast.error("Your cart is empty");
      return;
    }

    try {
      setPlacingOrder(true);

      const response = await createOrder({
        delivery_address: deliveryAddress.trim(),
        items: cartItems.map((item) => ({
          food_item_id: Number(item.id),
          quantity: Number(item.quantity)
        }))
      });

      if (!response.success || !response.data) {
        throw new Error(response.message || "Order placement failed");
      }

      setPlacedOrder(response.data);
      setCart({});
      toast.success("Your order has been placed successfully!");
    } catch (error) {
      console.error("Order placement error:", error);

      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Unable to place your order. Please try again."
      );
    } finally {
      setPlacingOrder(false);
    }
  }

  return (
    <div className="app-shell">

      <header className="navbar">
        <a className="brand" href="#home">
          <span className="brand-icon"><ChefHat size={25} /></span>
          <span>SmartBite<span className="brand-ai"> AI</span></span>
        </a>

        <nav className={`nav-links ${mobileMenuOpen ? "nav-open" : ""}`}>
          <a href="#home" onClick={() => setMobileMenuOpen(false)}>Home</a>
          <a href="#restaurants" onClick={() => setMobileMenuOpen(false)}>Restaurants</a>
          <a href="#menu" onClick={() => setMobileMenuOpen(false)}>Explore food</a>

          {isAuthenticated ? (
            <>
              <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                My Account
              </Link>

              <button
                type="button"
                className="nav-auth-button"
                onClick={handleLogout}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                Login
              </Link>

              <Link
                to="/register"
                className="nav-register-link"
                onClick={() => setMobileMenuOpen(false)}
              >
                Register
              </Link>
            </>
          )}
        </nav>

        <div className="nav-actions">
          <div className="location-pill">
            <MapPin size={16} />
            <span>Delhi, India</span>
          </div>
          <button className="cart-button" onClick={() => setCartOpen(true)}>
            <ShoppingBag size={19} />
            <span>Cart</span>
            {cartCount > 0 && <span className="cart-count">{cartCount}</span>}
          </button>
          <button
            className="mobile-menu-button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="hero-tag">
              <span>✦</span> GOOD FOOD, GOOD MOOD
            </div>
            <h1>Delicious food,<br />delivered <span>to you.</span></h1>
            <p>
              Discover amazing restaurants and your favourite meals.
              Fresh flavours, delivered right to your doorstep.
            </p>
            <a href="#menu" className="primary-button">
              Explore menu <ArrowRight size={18} />
            </a>
            <div className="hero-highlights">
              <div><strong>Fresh</strong><span>Every day</span></div>
              <div><strong>Fast</strong><span>Doorstep delivery</span></div>
              <div><strong>Easy</strong><span>Simple ordering</span></div>
            </div>
          </div>
          <div className="hero-visual">
            <img
              src="https://images.unsplash.com/photo-1547592180-85f173990554?w=1000&auto=format&fit=crop&q=85"
              alt="Fresh delicious food bowl"
            />
            <div className="hero-floating-card">
              <span className="floating-emoji">🥗</span>
              <div><strong>Fresh & tasty</strong><small>Made for your cravings</small></div>
            </div>
            <div className="hero-rating"><Star size={15} fill="currentColor" /> Loved by foodies</div>
          </div>
        </section>

        <section className="stats-strip">
          <div><Utensils /><span><strong>{restaurants.length}</strong> Restaurants</span></div>
          <div><ChefHat /><span><strong>{foods.length}</strong> Food items</span></div>
          <div><Clock /><span><strong>Fresh</strong> Every order</span></div>
          <div><Leaf /><span><strong>Veg</strong> Options available</span></div>
        </section>

        <section className="restaurant-section section-wrap" id="restaurants">
          <div className="section-heading">
            <div>
              <span className="eyebrow">DISCOVER PLACES</span>
              <h2>Popular restaurants</h2>
              <p>Find your next favourite place to eat.</p>
            </div>
          </div>

          {loading ? (
            <div className="loading-state"><RefreshCw className="spin" /> Loading restaurants...</div>
          ) : restaurants.length > 0 ? (
            <div className="restaurant-grid">
              {restaurants.map((restaurant) => (
                <article className="restaurant-card" key={restaurant.id}>
                  <div className="restaurant-image">
                    <img
                      src={restaurant.image_url}
                      alt={restaurant.name}
                      loading="lazy"
                    />
                    <span className="restaurant-time"><Clock size={13} /> {restaurant.delivery_time}</span>
                  </div>
                  <div className="restaurant-info">
                    <div className="restaurant-title-row">
                      <h3>{restaurant.name}</h3>
                      <span className="rating"><Star size={14} fill="currentColor" /> {restaurant.rating}</span>
                    </div>
                    <p>{restaurant.description}</p>
                    <span className="food-count">{restaurant.food_count} menu items</span>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="empty-note">No restaurants are available right now.</p>
          )}
        </section>

        <section className="menu-section section-wrap" id="menu">
          <div className="section-heading menu-heading">
            <div>
              <span className="eyebrow">MADE WITH LOVE</span>
              <h2>Explore our menu</h2>
              <p>Find something delicious for every craving.</p>
            </div>
            <span className="menu-result-count">{filteredFoods.length} items found</span>
          </div>

          <div className="menu-toolbar">
            <div className="search-box">
              <Search size={19} />
              <input
                type="search"
                placeholder="Search food or restaurant..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
              {search && (
                <button onClick={() => setSearch("")} aria-label="Clear search">
                  <X size={17} />
                </button>
              )}
            </div>
            <button
              className={`veg-toggle ${vegetarianOnly ? "veg-active" : ""}`}
              onClick={() => setVegetarianOnly(!vegetarianOnly)}
            >
              <Leaf size={17} />
              Vegetarian
              <span className="toggle-dot" />
            </button>
          </div>

          <div className="category-list">
            {categories.map((category) => (
              <button
                key={category.name}
                className={`category-chip ${activeCategory === category.name ? "category-active" : ""}`}
                onClick={() => setActiveCategory(category.name)}
              >
                <span>{category.emoji}</span>
                {category.name}
              </button>
            ))}
          </div>

          {error && (
            <div className="error-panel">
              <div>
                <strong>Couldn't load the menu</strong>
                <p>{error}</p>
              </div>
              <button onClick={loadData}><RefreshCw size={16} /> Retry</button>
            </div>
          )}

          {loading ? (
            <div className="loading-state"><RefreshCw className="spin" /> Loading delicious food...</div>
          ) : filteredFoods.length > 0 ? (
            <div className="food-grid">
              {filteredFoods.map((food) => (
                <article className="food-card" key={food.id}>
                  <div className="food-image">
                    <img src={food.image_url} alt={food.name} loading="lazy" />
                    <span className={`food-type ${food.is_vegetarian ? "food-veg" : "food-nonveg"}`}>
                      <span /> {food.is_vegetarian ? "VEG" : "NON-VEG"}
                    </span>
                    <span className="food-category">{food.category}</span>
                  </div>
                  <div className="food-info">
                    <div className="food-restaurant">{food.restaurant}</div>
                    <h3>{food.name}</h3>
                    <p className="food-description">{food.description}</p>
                    <div className="food-meta">
                      <span><Clock size={14} /> {food.preparation_time} min</span>
                      {food.calories && <span>{food.calories} kcal</span>}
                    </div>
                    <div className="food-bottom">
                      <strong className="food-price">{money(food.price)}</strong>
                      <button className="add-button" onClick={() => addToCart(food)}>
                        <Plus size={17} /> Add
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="no-results">
              <span>🍽️</span>
              <h3>No food found</h3>
              <p>Try another search or choose a different category.</p>
              <button
                className="secondary-button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("All");
                  setVegetarianOnly(false);
                }}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </main>

      <footer className="footer">
        <a className="brand footer-brand" href="#home">
          <span className="brand-icon"><ChefHat size={22} /></span>
          <span>SmartBite<span className="brand-ai"> AI</span></span>
        </a>
        <p>Good food brings people together. Made with ❤️ in India.</p>
        <span>© {new Date().getFullYear()} SmartBite AI</span>
      </footer>

      {cartOpen && (
        <div className="cart-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCartOpen(false);
        }}>
          <aside className="cart-drawer">
            <div className="cart-header">
              <div><h2>Your cart</h2><p>{cartCount} items in your bag</p></div>
              <button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close cart"><X /></button>
            </div>

            {cartItems.length === 0 ? (
              <div className="cart-empty">
                <ShoppingBag size={48} />
                <h3>Your cart is empty</h3>
                <p>Add something delicious from our menu.</p>
                <button className="primary-button" onClick={() => setCartOpen(false)}>Explore menu</button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cartItems.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={item.image_url} alt={item.name} />
                      <div className="cart-item-details">
                        <h3>{item.name}</h3>
                        <strong>{money(item.price)}</strong>
                        <div className="quantity-control">
                          <button onClick={() => updateQuantity(item.id, -1)} aria-label="Decrease quantity"><Minus size={14} /></button>
                          <span>{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.id, 1)} aria-label="Increase quantity"><Plus size={14} /></button>
                        </div>
                      </div>
                      <button className="remove-button" onClick={() => removeFromCart(item.id)} aria-label="Remove item"><Trash2 size={17} /></button>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
                  <div><span>Delivery fee</span><strong>{money(deliveryFee)}</strong></div>
                  <div className="cart-total"><span>Total</span><strong>{money(total)}</strong></div>
                  <button className="checkout-button" onClick={checkoutPreview}>
                    Continue to checkout <ArrowRight size={18} />
                  </button>
                  <p className="checkout-note">Secure order submission through SmartBite AI.</p>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      {checkoutOpen && (
        <div className="checkout-overlay">
          <section className="checkout-panel">
            {placedOrder ? (
              <div className="order-success">
                <div className="order-success-icon">✓</div>
                <span className="eyebrow">ORDER CONFIRMED</span>
                <h2>Thank you for your order!</h2>
                <p>Your order has been successfully saved.</p>

                <div className="order-confirmation-details">
                  <div>
                    <span>Order ID</span>
                    <strong>#{placedOrder.id}</strong>
                  </div>
                  <div>
                    <span>Order status</span>
                    <strong>{placedOrder.status}</strong>
                  </div>
                  <div>
                    <span>Total amount</span>
                    <strong>{money(placedOrder.total_amount)}</strong>
                  </div>
                </div>

                <button
                  className="checkout-submit"
                  onClick={() => {
                    setCheckoutOpen(false);
                    setPlacedOrder(null);
                    setDeliveryAddress("");
                    navigate("/dashboard");
                  }}
                >
                  View my orders <ArrowRight size={18} />
                </button>

                <p className="checkout-note">
                  Online payment is not yet integrated. This order is recorded as unpaid.
                </p>
              </div>
            ) : (
              <>
                <div className="checkout-heading">
                  <div>
                    <span className="eyebrow">ALMOST THERE</span>
                    <h2>Complete your order</h2>
                    <p>Enter your delivery details.</p>
                  </div>
                  <button
                    className="icon-button"
                    onClick={() => setCheckoutOpen(false)}
                    aria-label="Close checkout"
                    disabled={placingOrder}
                  >
                    <X />
                  </button>
                </div>

                <form onSubmit={handlePlaceOrder}>
                  <label className="checkout-label" htmlFor="delivery-address">
                    Delivery address
                  </label>
                  <textarea
                    id="delivery-address"
                    className="checkout-address"
                    value={deliveryAddress}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                    placeholder="House number, street, area, city, PIN code"
                    minLength={5}
                    maxLength={1000}
                    rows={4}
                    required
                    disabled={placingOrder}
                  />

                  <div className="checkout-review">
                    <h3>Order summary</h3>
                    {cartItems.map((item) => (
                      <div className="checkout-review-item" key={item.id}>
                        <span>{item.name} × {item.quantity}</span>
                        <strong>{money(Number(item.price) * item.quantity)}</strong>
                      </div>
                    ))}
                    <div className="checkout-review-item">
                      <span>Subtotal</span>
                      <strong>{money(subtotal)}</strong>
                    </div>
                    <div className="checkout-review-item">
                      <span>Delivery fee</span>
                      <strong>{money(deliveryFee)}</strong>
                    </div>
                    <div className="checkout-review-total">
                      <span>Total payable</span>
                      <strong>{money(total)}</strong>
                    </div>
                  </div>

                  <button
                    className="checkout-submit"
                    type="submit"
                    disabled={placingOrder || cartItems.length === 0}
                  >
                    {placingOrder ? "Placing your order..." : "Place order"}
                    {!placingOrder && <ArrowRight size={18} />}
                  </button>

                  <p className="checkout-note">
                    Payment integration will be added separately. No online payment is collected now.
                  </p>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default App;
