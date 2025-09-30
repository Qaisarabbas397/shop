import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { v4 as uuid } from 'uuid';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Load data helpers
const readJson = (p) => {
  try {
    const filePath = path.join(__dirname, 'data', p);
    if (!fs.existsSync(filePath)) {
      console.error(`File not found: ${filePath}`);
      return [];
    }
    const content = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(content);
  } catch (err) {
    console.error(`Error reading ${p}:`, err);
    return [];
  }
};

const writeJson = (p, data) => {
  try {
    const filePath = path.join(__dirname, 'data', p);
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  } catch (err) {
    console.error(`Error writing ${p}:`, err);
    throw err;
  }
};

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', env: process.env.NODE_ENV || 'development' });
});

// Test endpoint
app.post('/api/test', (req, res) => {
  res.json({ message: 'POST request working', body: req.body });
});

// Products
app.get('/api/products', (req, res) => {
  const products = readJson('products.json');
  res.json(products);
});

// Events
app.get('/api/events', (req, res) => {
  const events = readJson('events.json');
  res.json(events);
});

// Testimonials
app.get('/api/testimonials', (req, res) => {
  const testimonials = readJson('testimonials.json');
  res.json(testimonials);
});

// Collections
app.get('/api/collections', (req, res) => {
  const collections = readJson('collections.json');
  res.json(collections);
});

// Payment methods
app.get('/api/payment-methods', (req, res) => {
  try {
    const methods = readJson('payment-methods.json');
    res.json(methods.filter(m => m.supported));
  } catch (err) {
    console.error('Error getting payment methods:', err);
    res.status(500).json({ error: 'Unable to load payment methods' });
  }
});

// Process payment (simulation)
app.post('/api/payment/process', (req, res) => {
  console.log('Payment endpoint hit:', req.method, req.url);
  console.log('Request body:', req.body);
  
  try {
    const { paymentMethod, amount, orderId, customerInfo } = req.body || {};
    
    if (!paymentMethod || !amount || !orderId) {
      console.log('Missing required fields:', { paymentMethod, amount, orderId });
      return res.status(400).json({ 
        success: false,
        error: 'Missing required fields' 
      });
    }

    // Validate payment method
    let method;
    try {
      const methods = readJson('payment-methods.json');
      method = methods.find(m => m.id === paymentMethod && m.supported);
    } catch (err) {
      console.error('Error reading payment methods:', err);
      return res.status(500).json({ 
        success: false,
        error: 'Payment service unavailable' 
      });
    }

    if (!method) {
      return res.status(400).json({ 
        success: false,
        error: 'Unsupported payment method' 
      });
    }

    // Validate amount
    if (amount < method.minAmount || amount > method.maxAmount) {
      return res.status(400).json({ 
        success: false,
        error: `Amount must be between ${method.minAmount} and ${method.maxAmount}` 
      });
    }

    // Simulate payment processing
    const processingTime = Math.random() * 2000 + 1000; // 1-3 seconds
    
    setTimeout(() => {
      try {
        const success = Math.random() > 0.1; // 90% success rate
        
        if (success) {
          const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
          const processingFee = (amount * method.processingFee) / 100;
          
          res.json({
            success: true,
            transactionId,
            amount,
            processingFee,
            totalAmount: amount + processingFee,
            paymentMethod: method.name,
            timestamp: new Date().toISOString()
          });
        } else {
          res.json({
            success: false,
            error: 'Payment processing failed. Please try again.',
            paymentMethod: method.name
          });
        }
      } catch (err) {
        console.error('Error in payment processing:', err);
        res.status(500).json({
          success: false,
          error: 'Internal server error'
        });
      }
    }, processingTime);
  } catch (err) {
    console.error('Error in payment endpoint:', err);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
});

// Payment verification
app.post('/api/payment/verify', (req, res) => {
  const { transactionId } = req.body || {};
  
  if (!transactionId) {
    return res.status(400).json({ error: 'Transaction ID required' });
  }

  // Simulate verification
  const isValid = transactionId.startsWith('TXN_') && transactionId.length > 15;
  
  res.json({
    verified: isValid,
    transactionId,
    status: isValid ? 'completed' : 'failed',
    timestamp: new Date().toISOString()
  });
});

// Newsletter subscribe (stores emails in a file)
app.post('/api/subscribe', (req, res) => {
  const { email } = req.body || {};
  if (!email || typeof email !== 'string') {
    return res.status(400).json({ error: 'email required' });
  }
  const listPath = path.join(__dirname, 'data', 'subscribers.json');
  let list = [];
  if (fs.existsSync(listPath)) {
    list = JSON.parse(fs.readFileSync(listPath, 'utf8'));
  }
  const existing = list.find((e) => e.email.toLowerCase() === email.toLowerCase());
  if (existing) {
    return res.json({ ok: true, message: 'Already subscribed' });
  }
  const entry = { id: uuid(), email, subscribedAt: new Date().toISOString() };
  list.push(entry);
  fs.writeFileSync(listPath, JSON.stringify(list, null, 2));
  res.status(201).json({ ok: true });
});

// Serve static site (after API routes)
app.use(express.static(__dirname));

// Fallback to index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});


