const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const cors = require('cors');
const app = express();
const upload = multer({ dest: path.join(__dirname, 'uploads') });

app.use(express.json());
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname,'uploads')));

let ADMIN_PASSWORD = 'mackdo2026';
const MENU_FILE = path.join(__dirname,'menu.json');
const ORDERS_FILE = path.join(__dirname,'orders.json');

function readMenu(){ try{ return JSON.parse(fs.readFileSync(MENU_FILE,'utf8')); } catch{ return []; } }
function saveMenu(data){ fs.writeFileSync(MENU_FILE, JSON.stringify(data,null,2)); }
function readOrders(){ try{ return JSON.parse(fs.readFileSync(ORDERS_FILE,'utf8')); } catch{ return []; } }
function saveOrders(data){ fs.writeFileSync(ORDERS_FILE, JSON.stringify(data,null,2)); }

// Login
app.post('/api/login',(req,res)=>{
  const { password } = req.body;
  if(password===ADMIN_PASSWORD) return res.json({token:'Bearer mackdo_token'});
  res.status(401).send('Unauthorized');
});

function checkAuth(req,res,next){
  if(req.headers.authorization==='Bearer mackdo_token') next();
  else res.status(403).send('Forbidden');
}

// Menu CRUD
app.get('/api/menu',(req,res)=>res.json(readMenu()));
app.post('/api/menu', checkAuth, upload.single('image'), (req,res)=>{
  const { name, desc, price } = req.body;
  const imgPath = req.file ? `/uploads/${req.file.filename}` : '';
  const menu = readMenu();
  const newItem = { id:'item_'+Date.now(), name, desc, price:Number(price), img:imgPath };
  menu.push(newItem);
  saveMenu(menu);
  res.json(newItem);
});
app.delete('/api/menu/:id', checkAuth, (req,res)=>{
  let menu = readMenu().filter(m=>m.id!==req.params.id);
  saveMenu(menu);
  res.sendStatus(204);
});

// Orders
app.get('/api/orders', checkAuth, (req,res)=>res.json(readOrders()));
app.put('/api/orders/:id/done', checkAuth, (req,res)=>{
  let orders = readOrders();
  orders = orders.map(o=>o.id===req.params.id?{...o,status:'livrée'}:o);
  saveOrders(orders);
  res.sendStatus(200);
});
app.delete('/api/orders/:id', checkAuth, (req,res)=>{
  let orders = readOrders().filter(o=>o.id!==req.params.id);
  saveOrders(orders);
  res.sendStatus(204);
});

// Stats
app.get('/api/stats', checkAuth, (req,res)=>{
  const orders = readOrders();
  if(orders.length===0) return res.json({totalOrders:0,totalRevenue:0,topProduct:null,productSales:[]});
  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum,o)=>sum+o.total,0);
  const productCount = {};
  orders.forEach(o=>o.items.forEach(i=>{
    productCount[i.name]=(productCount[i.name]||0)+i.qty;
  }));
  const topProduct = Object.entries(productCount).sort((a,b)=>b[1]-a[1])[0][0];
  const productSales = Object.entries(productCount).map(([name,qty])=>({name,qty}));
  res.json({totalOrders,totalRevenue,topProduct,productSales});
});

// Change password
app.put('/api/password', checkAuth, (req,res)=>{
  const { password } = req.body;
  if(!password) return res.status(400).send('Password required');
  ADMIN_PASSWORD = password;
  res.json({ok:true});
});

// Start server
const PORT = process.env.PORT || 3000;
app.listen(PORT,()=>console.log('Server running on port',PORT));
