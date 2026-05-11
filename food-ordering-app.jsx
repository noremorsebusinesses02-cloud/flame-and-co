import { useState, useEffect } from "react";

// ─── Menu Data ───────────────────────────────────────────────
const MENU = [
  {
    category: "Burgers", emoji: "🍔",
    items: [
      { id: 1, name: "Classic Smash Burger", desc: "Double patty, cheddar, pickles, special sauce", price: 89, img: "🍔" },
      { id: 2, name: "Spicy Jalapeño Burger", desc: "Beef patty, jalapeños, pepper jack, sriracha mayo", price: 95, img: "🌶️" },
      { id: 3, name: "Mushroom Swiss Burger", desc: "Sautéed mushrooms, swiss cheese, garlic aioli", price: 92, img: "🍄" },
    ],
  },
  {
    category: "Sides", emoji: "🍟",
    items: [
      { id: 4, name: "Crispy Fries", desc: "Golden fries with seasoning salt", price: 35, img: "🍟" },
      { id: 5, name: "Onion Rings", desc: "Beer-battered, crispy onion rings", price: 40, img: "🧅" },
      { id: 6, name: "Coleslaw", desc: "Creamy homemade coleslaw", price: 28, img: "🥗" },
    ],
  },
  {
    category: "Drinks", emoji: "🥤",
    items: [
      { id: 7, name: "Craft Lemonade", desc: "Fresh squeezed with mint", price: 30, img: "🍋" },
      { id: 8, name: "Chocolate Milkshake", desc: "Thick & creamy, house-made", price: 45, img: "🥛" },
      { id: 9, name: "Sparkling Water", desc: "Ice cold, 500ml", price: 18, img: "💧" },
    ],
  },
  {
    category: "Desserts", emoji: "🍰",
    items: [
      { id: 10, name: "Molten Lava Cake", desc: "Warm chocolate cake, vanilla ice cream", price: 55, img: "🍫" },
      { id: 11, name: "Cheesecake Slice", desc: "New York style, berry compote", price: 48, img: "🍰" },
    ],
  },
];

// ─── PayFast Config ──────────────────────────────────────────
// 🔴 SANDBOX MODE — Safe for testing, no real money charged
// ✅ To go live: set sandbox: false and replace merchant_id & merchant_key
const PAYFAST = {
  sandbox: true,
  merchant_id: "10000100",        // ← Replace with your PayFast Merchant ID
  merchant_key: "46f0cd694581a",  // ← Replace with your PayFast Merchant Key
  return_url: "https://yourdomain.co.za/?payment=success",
  cancel_url: "https://yourdomain.co.za/?payment=cancelled",
  notify_url: "https://yourdomain.co.za/payfast-notify",
};

const PAYFAST_URL = PAYFAST.sandbox
  ? "https://sandbox.payfast.co.za/eng/process"
  : "https://www.payfast.co.za/eng/process";

const triggerPayFast = ({ name, email, amount, orderId }) => {
  const fields = {
    merchant_id: PAYFAST.merchant_id,
    merchant_key: PAYFAST.merchant_key,
    return_url: PAYFAST.return_url,
    cancel_url: PAYFAST.cancel_url,
    notify_url: PAYFAST.notify_url,
    name_first: name.split(" ")[0] || name,
    name_last: name.split(" ").slice(1).join(" ") || "-",
    email_address: email,
    m_payment_id: String(orderId),
    amount: amount.toFixed(2),
    item_name: `Flame & Co. Order #${orderId}`,
    item_description: "Food order from Flame & Co. Restaurant",
  };
  const form = document.createElement("form");
  form.method = "POST";
  form.action = PAYFAST_URL;
  Object.entries(fields).forEach(([k, v]) => {
    const inp = document.createElement("input");
    inp.type = "hidden"; inp.name = k; inp.value = v;
    form.appendChild(inp);
  });
  document.body.appendChild(form);
  form.submit();
};

// ─── Helpers ─────────────────────────────────────────────────
const R = (n) => `R${Number(n).toFixed(2)}`;
const ADMIN_PASSWORD = "admin123";
const statusColors = {
  Pending: "#f59e0b", "Awaiting Payment": "#6366f1",
  Preparing: "#3b82f6", "Out for Delivery": "#8b5cf6",
  Delivered: "#10b981", Cancelled: "#ef4444",
};

const S = {
  primaryBtn: {
    width: "100%", padding: "14px 20px", borderRadius: 12, border: "none",
    background: "linear-gradient(135deg, #b91c1c, #f97316)",
    color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer",
    fontFamily: "'Georgia', serif", letterSpacing: 0.3,
  },
  backBtn: {
    background: "none", border: "none", color: "#b91c1c", fontWeight: 600,
    fontSize: 14, cursor: "pointer", padding: "0 0 16px", display: "block",
  },
  qtyBtn: {
    width: 30, height: 30, borderRadius: 8, border: "1.5px solid #e5e7eb",
    background: "#f9fafb", cursor: "pointer", fontWeight: 700, fontSize: 16,
  },
  input: {
    width: "100%", padding: "12px 14px", borderRadius: 10,
    border: "1.5px solid #e5e7eb", fontSize: 14, outline: "none",
    boxSizing: "border-box", fontFamily: "inherit", background: "#fff",
  },
  card: {
    background: "#fff", borderRadius: 16, marginBottom: 12,
    boxShadow: "0 2px 12px rgba(0,0,0,0.06)", padding: "16px",
  },
};

// ═══════════════════════════════════════════════════════════════
export default function App() {
  const [page, setPage] = useState("menu");
  const [cart, setCart] = useState([]);
  const [activeCategory, setActiveCategory] = useState("Burgers");
  const [cartOpen, setCartOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [adminAuth, setAdminAuth] = useState(false);
  const [adminPass, setAdminPass] = useState("");
  const [adminError, setAdminError] = useState(false);
  const [payMethod, setPayMethod] = useState("payfast");
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", notes: "" });
  const [formError, setFormError] = useState("");
  const [lastOrder, setLastOrder] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("payment") === "success") setPage("confirmation");
    if (params.get("payment") === "cancelled") { alert("Payment was cancelled. Your order has not been placed."); setPage("checkout"); }
  }, []);

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = cart.reduce((s, i) => s + i.price * i.qty, 0);

  const addToCart = (item) => setCart((prev) => {
    const exists = prev.find((c) => c.id === item.id);
    if (exists) return prev.map((c) => c.id === item.id ? { ...c, qty: c.qty + 1 } : c);
    return [...prev, { ...item, qty: 1 }];
  });
  const removeFromCart = (id) => setCart((prev) => prev.filter((c) => c.id !== id));
  const updateQty = (id, delta) => setCart((prev) => prev.map((c) => c.id === id ? { ...c, qty: Math.max(1, c.qty + delta) } : c));

  const placeOrder = () => {
    if (!form.name || !form.phone || !form.address) { setFormError("Please fill in all required fields (*)."); return; }
    if (payMethod === "payfast" && !form.email) { setFormError("Email is required for PayFast payments."); return; }
    setFormError("");
    const orderId = Date.now();
    const order = {
      id: orderId, customer: { ...form }, items: [...cart], total: cartTotal,
      payMethod, status: payMethod === "payfast" ? "Awaiting Payment" : "Pending",
      time: new Date().toLocaleTimeString("en-ZA"),
    };
    setOrders((prev) => [order, ...prev]);
    setLastOrder(order);
    setCart([]);
    setForm({ name: "", email: "", phone: "", address: "", notes: "" });
    if (payMethod === "payfast") {
      triggerPayFast({ name: form.name, email: form.email, amount: cartTotal, orderId });
    } else {
      setPage("confirmation");
    }
  };

  const updateStatus = (id, status) => setOrders((prev) => prev.map((o) => o.id === id ? { ...o, status } : o));

  // ─── Menu Page ────────────────────────────────────────────────
  const MenuPage = () => {
    const items = MENU.find((m) => m.category === activeCategory)?.items || [];
    return (
      <div style={{ paddingBottom: 100 }}>
        <div style={{ background: "linear-gradient(135deg, #7f1d1d 0%, #b91c1c 40%, #f97316 100%)", padding: "52px 24px 36px", textAlign: "center" }}>
          <div style={{ fontSize: 56 }}>🔥</div>
          <h1 style={{ color: "#fff", fontSize: 32, fontFamily: "'Georgia', serif", margin: "8px 0 4px", fontWeight: 700 }}>Flame & Co.</h1>
          <p style={{ color: "rgba(255,255,255,0.8)", margin: 0, fontSize: 12, letterSpacing: 1, textTransform: "uppercase" }}>Handcrafted Burgers • Fresh Daily</p>
          <div style={{ marginTop: 14, display: "inline-block", background: "rgba(255,255,255,0.15)", borderRadius: 999, padding: "4px 14px" }}>
            <span style={{ color: "#fff", fontSize: 12 }}>⏱ 30–45 min delivery</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: 8, padding: "16px 16px 4px", overflowX: "auto", scrollbarWidth: "none" }}>
          {MENU.map((m) => (
            <button key={m.category} onClick={() => setActiveCategory(m.category)} style={{
              padding: "8px 16px", borderRadius: 999, border: "none", cursor: "pointer", whiteSpace: "nowrap",
              background: activeCategory === m.category ? "#b91c1c" : "#f3f4f6",
              color: activeCategory === m.category ? "#fff" : "#374151",
              fontWeight: 600, fontSize: 13, fontFamily: "inherit",
            }}>{m.emoji} {m.category}</button>
          ))}
        </div>

        <div style={{ padding: "12px 16px" }}>
          {items.map((item) => {
            const inCart = cart.find((c) => c.id === item.id);
            return (
              <div key={item.id} style={{ ...S.card, display: "flex", alignItems: "center", gap: 14, border: `2px solid ${inCart ? "#ef4444" : "transparent"}` }}>
                <div style={{ fontSize: 46, minWidth: 58, textAlign: "center" }}>{item.img}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 15, color: "#111", fontFamily: "Georgia, serif" }}>{item.name}</div>
                  <div style={{ fontSize: 12, color: "#6b7280", marginTop: 3, lineHeight: 1.4 }}>{item.desc}</div>
                  <div style={{ fontWeight: 700, color: "#b91c1c", marginTop: 6, fontSize: 15 }}>{R(item.price)}</div>
                </div>
                <button onClick={() => addToCart(item)} style={{
                  background: inCart ? "#ef4444" : "#b91c1c", color: "#fff", border: "none",
                  borderRadius: 999, width: 38, height: 38, fontSize: 22, cursor: "pointer", flexShrink: 0,
                }}>+</button>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  // ─── Cart Drawer ──────────────────────────────────────────────
  const CartDrawer = () => (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.45)", display: cartOpen ? "flex" : "none", alignItems: "flex-end" }}
      onClick={() => setCartOpen(false)}>
      <div onClick={(e) => e.stopPropagation()} style={{ background: "#fff", borderRadius: "22px 22px 0 0", width: "100%", maxHeight: "82vh", overflow: "auto", padding: "24px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
          <h2 style={{ margin: 0, fontFamily: "Georgia, serif", fontSize: 20 }}>🛒 Your Cart</h2>
          <button onClick={() => setCartOpen(false)} style={{ background: "#f3f4f6", border: "none", borderRadius: 999, width: 32, height: 32, cursor: "pointer", fontSize: 16 }}>✕</button>
        </div>
        {cart.length === 0 ? (
          <div style={{ textAlign: "center", padding: "40px 0", color: "#9ca3af" }}>
            <div style={{ fontSize: 48 }}>🛒</div>
            <p style={{ marginTop: 8 }}>Your cart is empty</p>
          </div>
        ) : (
          <>
            {cart.map((item) => (
              <div key={item.id} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14, paddingBottom: 14, borderBottom: "1px solid #f3f4f6" }}>
                <div style={{ fontSize: 30 }}>{item.img}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>{item.name}</div>
                  <div style={{ color: "#b91c1c", fontWeight: 700, fontSize: 13, marginTop: 2 }}>{R(item.price * item.qty)}</div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button onClick={() => updateQty(item.id, -1)} style={S.qtyBtn}>−</button>
                  <span style={{ fontWeight: 700, minWidth: 22, textAlign: "center" }}>{item.qty}</span>
                  <button onClick={() => updateQty(item.id, 1)} style={S.qtyBtn}>+</button>
                  <button onClick={() => removeFromCart(item.id)} style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", fontSize: 18 }}>🗑</button>
                </div>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 17, margin: "16px 0 4px" }}>
              <span>Total</span><span style={{ color: "#b91c1c" }}>{R(cartTotal)}</span>
            </div>
            <p style={{ fontSize: 11, color: "#9ca3af", margin: "0 0 16px" }}>Delivery fee calculated at checkout</p>
            <button onClick={() => { setCartOpen(false); setPage("checkout"); }} style={S.primaryBtn}>Checkout →</button>
          </>
        )}
      </div>
    </div>
  );

  // ─── Checkout Page ────────────────────────────────────────────
  const CheckoutPage = () => (
    <div style={{ padding: "20px 16px", paddingBottom: 100 }}>
      <button onClick={() => setPage("menu")} style={S.backBtn}>← Back to Menu</button>
      <h2 style={{ fontFamily: "Georgia, serif", fontSize: 22, margin: "0 0 20px" }}>📋 Checkout</h2>

      <div style={{ background: "#fff8f8", border: "1px solid #fecaca", borderRadius: 12, padding: 16, marginBottom: 20 }}>
        <p style={{ margin: "0 0 10px", fontSize: 12, fontWeight: 700, color: "#b91c1c", letterSpacing: 0.5 }}>ORDER SUMMARY</p>
        {cart.map((item) => (
          <div key={item.id} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, color: "#374151", marginBottom: 5 }}>
            <span>{item.name} × {item.qty}</span><span style={{ fontWeight: 600 }}>{R(item.price * item.qty)}</span>
          </div>
        ))}
        <div style={{ borderTop: "1px dashed #fca5a5", marginTop: 10, paddingTop: 10, display: "flex", justifyContent: "space-between", fontWeight: 700, fontSize: 15, color: "#b91c1c" }}>
          <span>Total</span><span>{R(cartTotal)}</span>
        </div>
      </div>

      <p style={{ fontSize: 12, fontWeight: 700, color: "#374151", margin: "0 0 12px", letterSpacing: 0.5 }}>YOUR DETAILS</p>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
        {[
          { label: "Full Name *", key: "name", type: "text", placeholder: "e.g. Thabo Mokoena" },
          { label: "Phone Number *", key: "phone", type: "tel", placeholder: "e.g. 082 123 4567" },
          { label: `Email Address${payMethod === "payfast" ? " *" : ""}`, key: "email", type: "email", placeholder: "e.g. thabo@gmail.com" },
          { label: "Delivery Address *", key: "address", type: "text", placeholder: "Street, Suburb, City" },
          { label: "Special Instructions", key: "notes", type: "text", placeholder: "Allergies, extra sauce, gate code..." },
        ].map(({ label, key, type, placeholder }) => (
          <div key={key}>
            <label style={{ fontSize: 11, fontWeight: 700, color: "#6b7280", display: "block", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</label>
            <input type={type} placeholder={placeholder} value={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.value })} style={S.input} />
          </div>
        ))}
      </div>

      <p style={{ fontSize: 12, fontWeight: 700, color: "#374151", margin: "0 0 12px", letterSpacing: 0.5 }}>PAYMENT METHOD</p>
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        {[
          { id: "payfast", label: "💳 Pay Online", sub: "Card, EFT, SnapScan, Zapper" },
          { id: "cash", label: "💵 Cash on Delivery", sub: "Pay when food arrives" },
        ].map(({ id, label, sub }) => (
          <button key={id} onClick={() => setPayMethod(id)} style={{
            flex: 1, padding: "12px 10px", borderRadius: 12, cursor: "pointer",
            border: `2px solid ${payMethod === id ? "#b91c1c" : "#e5e7eb"}`,
            background: payMethod === id ? "#fff8f8" : "#fff", textAlign: "center",
          }}>
            <div style={{ fontWeight: 700, fontSize: 13, color: payMethod === id ? "#b91c1c" : "#374151" }}>{label}</div>
            <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 3 }}>{sub}</div>
          </button>
        ))}
      </div>

      {payMethod === "payfast" && (
        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "12px 14px", marginBottom: 16 }}>
          <p style={{ margin: 0, fontSize: 12, color: "#166534", lineHeight: 1.6 }}>
            🔒 <strong>Secure PayFast Checkout</strong><br />
            You'll be redirected to PayFast to complete payment safely.<br />
            Accepts: Visa, Mastercard, Instant EFT, SnapScan, Zapper & Mobicred.
          </p>
        </div>
      )}
      {payMethod === "cash" && (
        <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 10, padding: "12px 14px", marginBottom: 16 }}>
          <p style={{ margin: 0, fontSize: 12, color: "#92400e", lineHeight: 1.6 }}>
            💵 <strong>Cash on Delivery</strong><br />
            Please have the exact amount ready. Our driver will collect on arrival.
          </p>
        </div>
      )}

      {formError && (
        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, padding: "10px 14px", marginBottom: 12 }}>
          <p style={{ margin: 0, fontSize: 13, color: "#dc2626" }}>⚠️ {formError}</p>
        </div>
      )}

      <button onClick={placeOrder} style={S.primaryBtn}>
        {payMethod === "payfast" ? `💳 Pay ${R(cartTotal)} via PayFast` : `🚀 Place Order — ${R(cartTotal)}`}
      </button>
      <p style={{ textAlign: "center", fontSize: 11, color: "#9ca3af", marginTop: 8 }}>
        {payMethod === "payfast" ? "🔒 Powered by PayFast · South Africa's trusted payment gateway" : "Order confirmed immediately after placement"}
      </p>
    </div>
  );

  // ─── Confirmation Page ────────────────────────────────────────
  const ConfirmationPage = () => (
    <div style={{ padding: "40px 24px", textAlign: "center" }}>
      <div style={{ fontSize: 80 }}>🎉</div>
      <h2 style={{ fontFamily: "Georgia, serif", fontSize: 26, color: "#111", margin: "12px 0 8px" }}>
        {lastOrder?.payMethod === "payfast" ? "Payment Received!" : "Order Confirmed!"}
      </h2>
      <p style={{ color: "#6b7280", fontSize: 15, marginBottom: 4 }}>
        Thank you, <strong style={{ color: "#111" }}>{lastOrder?.customer?.name || "Customer"}</strong>! 🙏
      </p>
      <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 24 }}>
        Delivering to: <strong>{lastOrder?.customer?.address || "your address"}</strong>
      </p>
      <div style={{ background: "#fff", border: "1px solid #fecaca", borderRadius: 14, padding: 16, textAlign: "left", marginBottom: 20, boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
        <p style={{ margin: "0 0 10px", color: "#b91c1c", fontWeight: 700, fontSize: 12, letterSpacing: 0.5 }}>ORDER DETAILS</p>
        {(lastOrder?.items || []).map((i) => (
          <div key={i.id} style={{ fontSize: 13, color: "#374151", display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
            <span>{i.name} × {i.qty}</span><span style={{ fontWeight: 600 }}>{R(i.price * i.qty)}</span>
          </div>
        ))}
        <div style={{ borderTop: "1px dashed #fca5a5", marginTop: 10, paddingTop: 10, fontWeight: 700, color: "#b91c1c", display: "flex", justifyContent: "space-between", fontSize: 15 }}>
          <span>Total {lastOrder?.payMethod === "cash" ? "(Cash on Delivery)" : "(Paid)"}</span>
          <span>{R(lastOrder?.total || 0)}</span>
        </div>
      </div>
      <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "10px 14px", marginBottom: 24 }}>
        <p style={{ margin: 0, color: "#166534", fontSize: 13, fontWeight: 600 }}>⏱ Estimated delivery: 30–45 minutes</p>
      </div>
      <button onClick={() => setPage("menu")} style={S.primaryBtn}>🍔 Order Again</button>
    </div>
  );

  // ─── Admin Login ──────────────────────────────────────────────
  const AdminLogin = () => (
    <div style={{ padding: "60px 24px 32px", textAlign: "center" }}>
      <div style={{ fontSize: 56 }}>🔐</div>
      <h2 style={{ fontFamily: "Georgia, serif", fontSize: 22, margin: "12px 0 6px" }}>Admin Login</h2>
      <p style={{ color: "#9ca3af", fontSize: 13, marginBottom: 24 }}>Restaurant owner access only</p>
      <input type="password" placeholder="Enter password" value={adminPass}
        onChange={(e) => setAdminPass(e.target.value)}
        style={{ ...S.input, marginBottom: 12, textAlign: "center", letterSpacing: 4, fontSize: 16 }} />
      {adminError && <p style={{ color: "#ef4444", fontSize: 13, marginBottom: 10 }}>❌ Incorrect password</p>}
      <button onClick={() => {
        if (adminPass === ADMIN_PASSWORD) { setAdminAuth(true); setAdminError(false); }
        else setAdminError(true);
      }} style={S.primaryBtn}>Login</button>
      <p style={{ fontSize: 11, color: "#d1d5db", marginTop: 20 }}>Demo password: admin123</p>
    </div>
  );

  // ─── Admin Dashboard ──────────────────────────────────────────
  const AdminDashboard = () => {
    const allStatuses = ["Pending", "Awaiting Payment", "Preparing", "Out for Delivery", "Delivered", "Cancelled"];
    return (
      <div style={{ padding: "16px", paddingBottom: 100 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <div>
            <h2 style={{ fontFamily: "Georgia, serif", fontSize: 20, margin: 0 }}>📊 Orders</h2>
            <p style={{ margin: 0, fontSize: 12, color: "#9ca3af" }}>{orders.length} total orders</p>
          </div>
          <button onClick={() => { setAdminAuth(false); setAdminPass(""); setPage("menu"); }} style={{
            background: "none", border: "1px solid #e5e7eb", borderRadius: 8,
            padding: "6px 14px", fontSize: 12, cursor: "pointer", color: "#6b7280",
          }}>Logout</button>
        </div>

        {/* Stats */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
          {[
            { label: "Total Orders", value: orders.length, color: "#3b82f6" },
            { label: "Revenue", value: R(orders.filter(o => o.status !== "Cancelled").reduce((s, o) => s + o.total, 0)), color: "#10b981" },
            { label: "Active Orders", value: orders.filter(o => ["Pending","Awaiting Payment","Preparing","Out for Delivery"].includes(o.status)).length, color: "#f59e0b" },
            { label: "Delivered", value: orders.filter(o => o.status === "Delivered").length, color: "#b91c1c" },
          ].map(({ label, value, color }) => (
            <div key={label} style={{ background: "#fff", borderRadius: 12, padding: "14px 16px", boxShadow: "0 1px 6px rgba(0,0,0,0.06)", borderLeft: `4px solid ${color}` }}>
              <div style={{ fontSize: 20, fontWeight: 800, color, fontFamily: "Georgia, serif" }}>{value}</div>
              <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>{label}</div>
            </div>
          ))}
        </div>

        {orders.length === 0 ? (
          <div style={{ textAlign: "center", padding: "60px 0", color: "#9ca3af" }}>
            <div style={{ fontSize: 56 }}>📭</div>
            <p style={{ marginTop: 12, fontFamily: "Georgia, serif" }}>No orders yet</p>
          </div>
        ) : orders.map((order) => (
          <div key={order.id} style={{ ...S.card, border: "1px solid #f3f4f6" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>{order.customer.name}</div>
                <div style={{ fontSize: 12, color: "#6b7280", marginTop: 2 }}>📞 {order.customer.phone}</div>
                <div style={{ fontSize: 12, color: "#6b7280" }}>📍 {order.customer.address}</div>
                <div style={{ fontSize: 11, color: "#9ca3af", marginTop: 2 }}>
                  🕐 {order.time} · {order.payMethod === "payfast" ? "💳 PayFast" : "💵 Cash"}
                </div>
              </div>
              <span style={{ background: statusColors[order.status] || "#6b7280", color: "#fff", borderRadius: 999, padding: "4px 10px", fontSize: 11, fontWeight: 700, whiteSpace: "nowrap" }}>
                {order.status}
              </span>
            </div>
            <div style={{ borderTop: "1px solid #f3f4f6", paddingTop: 10, marginBottom: 12 }}>
              {order.items.map((i) => (
                <div key={i.id} style={{ fontSize: 13, color: "#374151", display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>{i.img} {i.name} × {i.qty}</span>
                  <span style={{ fontWeight: 600 }}>{R(i.price * i.qty)}</span>
                </div>
              ))}
              {order.customer.notes && <div style={{ fontSize: 12, color: "#6b7280", marginTop: 6, fontStyle: "italic" }}>📝 {order.customer.notes}</div>}
              <div style={{ fontWeight: 700, color: "#b91c1c", display: "flex", justifyContent: "space-between", marginTop: 8, paddingTop: 8, borderTop: "1px dashed #fecaca", fontSize: 14 }}>
                <span>Order Total</span><span>{R(order.total)}</span>
              </div>
            </div>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {allStatuses.map((s) => (
                <button key={s} onClick={() => updateStatus(order.id, s)} style={{
                  padding: "5px 10px", borderRadius: 8, fontSize: 11, cursor: "pointer", fontWeight: 600,
                  border: `1.5px solid ${order.status === s ? statusColors[s] : "#e5e7eb"}`,
                  background: order.status === s ? statusColors[s] : "#fff",
                  color: order.status === s ? "#fff" : "#6b7280",
                }}>{s}</button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  // ─── App Shell ────────────────────────────────────────────────
  return (
    <div style={{ maxWidth: 480, margin: "0 auto", minHeight: "100vh", background: "#f9fafb", fontFamily: "system-ui, sans-serif", position: "relative" }}>
      <CartDrawer />
      {page === "menu" && <MenuPage />}
      {page === "checkout" && <CheckoutPage />}
      {page === "confirmation" && <ConfirmationPage />}
      {page === "admin" && !adminAuth && <AdminLogin />}
      {page === "admin" && adminAuth && <AdminDashboard />}

      <nav style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 480, background: "#fff",
        borderTop: "1px solid #f3f4f6", display: "flex", zIndex: 40,
        boxShadow: "0 -4px 24px rgba(0,0,0,0.08)",
      }}>
        {[
          { label: "Menu", icon: "🍔", action: () => setPage("menu"), active: page === "menu" },
          { label: cartCount > 0 ? `Cart (${cartCount})` : "Cart", icon: "🛒", action: () => setCartOpen(true), active: false, highlight: cartCount > 0 },
          { label: "Admin", icon: "⚙️", action: () => setPage("admin"), active: page === "admin" },
        ].map(({ label, icon, action, active, highlight }) => (
          <button key={label} onClick={action} style={{
            flex: 1, padding: "12px 0 10px", background: "none", border: "none",
            cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
          }}>
            <span style={{ fontSize: 22 }}>{icon}</span>
            <span style={{ fontSize: 10, fontWeight: active || highlight ? 700 : 500, color: active ? "#b91c1c" : highlight ? "#f97316" : "#9ca3af" }}>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
