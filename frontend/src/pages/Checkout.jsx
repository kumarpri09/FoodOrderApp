import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { MapPin, ShoppingBag, ArrowLeft, CheckCircle } from "lucide-react";
import { createOrder } from "../services/orderService";

export default function Checkout() {
  const navigate = useNavigate();

  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [order, setOrder] = useState(null);

  const cart = JSON.parse(localStorage.getItem("smartbite_cart") || "[]");

  const subtotal = cart.reduce(
    (sum, item) => sum + Number(item.price) * Number(item.quantity),
    0
  );

  const deliveryFee = 30;
  const total = subtotal + deliveryFee;

  async function handlePlaceOrder(event) {
    event.preventDefault();

    if (!cart.length) {
      toast.error("Your cart is empty");
      return;
    }

    if (address.trim().length < 5) {
      toast.error("Please enter a valid delivery address");
      return;
    }

    setLoading(true);

    try {
      const response = await createOrder({
        delivery_address: address.trim(),
        items: cart.map((item) => ({
          food_item_id: Number(item.id),
          quantity: Number(item.quantity)
        }))
      });

      setOrder(response.data);
      localStorage.removeItem("smartbite_cart");
      toast.success("Order placed successfully!");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to place your order"
      );
    } finally {
      setLoading(false);
    }
  }

  if (order) {
    return (
      <main className="checkout-page">
        <div className="checkout-card checkout-success">
          <CheckCircle size={55} color="#16a36a" />
          <h1>Order placed successfully!</h1>
          <p>Your order has been saved.</p>
          <h3>Order #{order.id}</h3>
          <h2>₹{Number(order.total_amount).toFixed(2)}</h2>
          <button
            className="primary-button"
            onClick={() => navigate("/my-orders")}
          >
            View My Orders
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="checkout-page">
      <button className="checkout-back" onClick={() => navigate("/")}>
        <ArrowLeft size={17} /> Back to menu
      </button>

      <div className="checkout-layout">
        <section className="checkout-card">
          <h1>Checkout</h1>
          <p>Complete your delivery details.</p>

          <form onSubmit={handlePlaceOrder}>
            <label htmlFor="delivery-address">
              <MapPin size={18} /> Delivery address
            </label>

            <textarea
              id="delivery-address"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Enter your complete delivery address"
              rows={4}
              required
              minLength={5}
              maxLength={1000}
            />

            <button
              type="submit"
              className="checkout-place-button"
              disabled={loading || !cart.length}
            >
              {loading ? "Placing order..." : "Place order"}
            </button>
          </form>

          <p className="checkout-payment-note">
            Payment integration will be added in the next stage. This action
            currently creates an unpaid order.
          </p>
        </section>

        <section className="checkout-card">
          <h2><ShoppingBag size={20} /> Order summary</h2>

          {cart.map((item) => (
            <div className="checkout-item" key={item.id}>
              <span>{item.name} × {item.quantity}</span>
              <strong>
                ₹{(Number(item.price) * Number(item.quantity)).toFixed(2)}
              </strong>
            </div>
          ))}

          <div className="checkout-total-row">
            <span>Subtotal</span>
            <strong>₹{subtotal.toFixed(2)}</strong>
          </div>

          <div className="checkout-total-row">
            <span>Delivery fee</span>
            <strong>₹{deliveryFee.toFixed(2)}</strong>
          </div>

          <div className="checkout-grand-total">
            <span>Total</span>
            <strong>₹{total.toFixed(2)}</strong>
          </div>
        </section>
      </div>
    </main>
  );
}
