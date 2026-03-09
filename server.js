const express = require('express');
const cors    = require('cors');
const path    = require('path');

const app  = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

/* ════════════════════════════════════════════════════════════
   PREDEFINED MENU DATA  (edit freely — no DB needed)
════════════════════════════════════════════════════════════ */
const MENU_DATA = {
  "Starters": [
    { id:1,  name:"Truffle Arancini",       desc:"Crispy risotto balls, wild mushroom, aged parmesan",              price:320, emoji:"🍢", tag:"Chef's Pick" },
    { id:2,  name:"Burrata Caprese",        desc:"Fresh burrata, heirloom tomatoes, basil oil, sea salt",           price:380, emoji:"🧀", tag:"Popular" },
    { id:3,  name:"Prawn Tempura",          desc:"Tiger prawns, yuzu mayo, pickled daikon",                         price:420, emoji:"🍤", tag:null },
    { id:4,  name:"Soup of the Day",        desc:"Ask your server · Freshly made each morning",                     price:180, emoji:"🍲", tag:null },
  ],
  "Mains": [
    { id:5,  name:"Grilled Sea Bass",       desc:"Lemon butter, capers, roasted fennel, herb crust",                price:720, emoji:"🐟", tag:"Chef's Pick" },
    { id:6,  name:"Lamb Rack",              desc:"French-cut, rosemary jus, minted pea purée",                      price:980, emoji:"🍖", tag:"Signature" },
    { id:7,  name:"Wild Mushroom Risotto",  desc:"Arborio, porcini, truffle oil, parmigiano reggiano",              price:540, emoji:"🍚", tag:"Veg" },
    { id:8,  name:"Spiced Duck Breast",     desc:"Five-spice glazed, bok choy, plum reduction",                     price:820, emoji:"🦆", tag:null },
    { id:9,  name:"Pasta Aglio e Olio",     desc:"Spaghetti, garlic confit, chilli, pecorino, parsley",             price:380, emoji:"🍝", tag:"Veg" },
    { id:10, name:"Grilled Chicken Breast", desc:"Za'atar spiced, couscous, roasted peppers, harissa yogurt",       price:560, emoji:"🍗", tag:null },
  ],
  "Sides": [
    { id:11, name:"Truffle Fries",          desc:"Hand-cut, truffle oil, parmesan, rosemary salt",                  price:220, emoji:"🍟", tag:"Popular" },
    { id:12, name:"Roasted Vegetables",     desc:"Seasonal, olive oil, lemon zest, herbs",                          price:180, emoji:"🥦", tag:"Veg" },
    { id:13, name:"Steamed Jasmine Rice",   desc:"Fragrant jasmine rice, lemongrass butter",                        price:120, emoji:"🍚", tag:null },
    { id:14, name:"Garden Salad",           desc:"Mixed greens, cherry tomatoes, cucumber, house vinaigrette",      price:200, emoji:"🥗", tag:"Veg" },
  ],
  "Desserts": [
    { id:15, name:"Chocolate Fondant",      desc:"Warm dark chocolate, vanilla bean ice cream, gold leaf",          price:320, emoji:"🍫", tag:"Signature" },
    { id:16, name:"Crème Brûlée",           desc:"Classic vanilla, caramelised sugar crust, fresh berries",         price:280, emoji:"🍮", tag:"Popular" },
    { id:17, name:"Mango Panna Cotta",      desc:"Coconut panna cotta, mango coulis, candied lime zest",            price:260, emoji:"🥭", tag:null },
  ],
  "Beverages": [
    { id:18, name:"Fresh Lime Soda",        desc:"Freshly squeezed lime, soda, mint — sweet or salted",             price:120, emoji:"🥤", tag:null },
    { id:19, name:"Virgin Mojito",          desc:"Lime, mint, soda, crushed ice",                                   price:150, emoji:"🍹", tag:"Popular" },
    { id:20, name:"Cold Brew Coffee",       desc:"12-hour cold brew, served over ice",                              price:180, emoji:"☕", tag:null },
    { id:21, name:"Masala Chai",            desc:"Spiced milk tea, cardamom, ginger",                               price:100, emoji:"🍵", tag:null },
    { id:22, name:"Still / Sparkling Water",desc:"750ml bottle",                                                    price:80,  emoji:"💧", tag:null },
  ],
};

/* ════════════════════════════════════════════════════════════
   IN-MEMORY ORDER STORE
   Orders live here while the server is running.
   Restarting the server clears them — that's intentional.
════════════════════════════════════════════════════════════ */
let ORDERS = [];   // [ { id, table, customerName, items, total, note, payment, status, time } ]

/* ── Admin auth ─────────────────────────────────────────────
   Password must match OWNER_PASSWORD in la-maison.html
──────────────────────────────────────────────────────────── */
const ADMIN_SECRET = "resto@2024";

function adminAuth(req, res, next) {
  if (req.headers['x-admin-secret'] !== ADMIN_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

/* ════════════════════════════════════════════════════════════
   PUBLIC ROUTES
════════════════════════════════════════════════════════════ */

// GET /api/lm/menu
// Returns the full menu grouped by category
app.get('/api/lm/menu', (req, res) => {
  res.json({ menu: MENU_DATA });
});

// POST /api/lm/orders
// Saves a new order to in-memory store
app.post('/api/lm/orders', (req, res) => {
  const { id, table, customerName, items, total, note, payment } = req.body;

  if (!id || !table || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'id, table and items are required' });
  }

  const order = {
    id,
    table,
    customerName: customerName || 'Guest',
    items,
    total,
    note:    note    || '',
    payment: payment || 'Cash',
    status:  'Pending',
    time:    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    createdAt: new Date().toISOString(),
  };

  ORDERS.unshift(order);   // newest first
  console.log(`[ORDER] ${id} · Table ${table} · ₹${total}`);
  res.status(201).json({ success: true, order_id: id });
});

/* ════════════════════════════════════════════════════════════
   ADMIN ROUTES  (X-Admin-Secret header required)
════════════════════════════════════════════════════════════ */

// GET /api/lm/admin/orders
// Returns all orders for the kitchen dashboard
app.get('/api/lm/admin/orders', adminAuth, (req, res) => {
  res.json({ orders: ORDERS });
});

// PATCH /api/lm/admin/orders/:id
// Updates status of a single order
app.patch('/api/lm/admin/orders/:id', adminAuth, (req, res) => {
  const { status } = req.body;
  const allowed = ['Pending', 'Preparing', 'Ready', 'Completed'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Invalid status value' });
  }

  const order = ORDERS.find(o => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found' });

  order.status = status;
  console.log(`[STATUS] ${req.params.id} → ${status}`);
  res.json({ success: true });
});

// GET /api/lm/admin/stats
// Summary counts for the dashboard header
app.get('/api/lm/admin/stats', adminAuth, (req, res) => {
  res.json({
    total_orders:  ORDERS.length,
    pending:       ORDERS.filter(o => o.status === 'Pending').length,
    in_kitchen:    ORDERS.filter(o => o.status === 'Preparing').length,
    today_revenue: ORDERS.reduce((s, o) => s + (o.total || 0), 0),
  });
});

/* ── Catch-all: serve the frontend ─────────────────────────── */
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'la-maison.html'));
});

/* ── Start ──────────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log('');
  console.log('🚀  La Maison is running!');
  console.log(`    Customer menu    →  http://localhost:${PORT}`);
  console.log(`    Owner portal     →  http://localhost:${PORT}  (click "Owner Portal")`);
  console.log('');
  console.log('    Orders are stored in memory.');
  console.log('    Restarting the server will clear them.');
  console.log('');
});
