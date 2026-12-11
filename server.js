const express = require("express");
const helmet = require("helmet");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA = path.join(ROOT, "data");
const UPLOADS = path.join(ROOT, "uploads");
const DB = path.join(DATA, "submissions.json");
fs.mkdirSync(DATA, { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });
if (!fs.existsSync(DB)) fs.writeFileSync(DB, JSON.stringify({ projects: [], bookings: [] }, null, 2));

app.use(helmet({ crossOriginResourcePolicy: { policy: "same-site" } }));
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(ROOT, "public")));
app.use("/uploads", express.static(UPLOADS, { fallthrough: false }));
app.use("/api/", rateLimit({ windowMs: 15 * 60 * 1000, limit: 60, standardHeaders: true, legacyHeaders: false }));

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOADS),
  filename: (_, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase())
});
const allowed = new Set([".png",".jpg",".jpeg",".webp",".pdf",".doc",".docx",".txt"]);
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024, files: 8 },
  fileFilter: (_, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowed.has(ext)) return cb(new Error("Type de fichier non autorisé."));
    cb(null, true);
  }
});

function readDb() { return JSON.parse(fs.readFileSync(DB, "utf8")); }
function writeDb(db) { fs.writeFileSync(DB, JSON.stringify(db, null, 2)); }
function clean(v, max=2000) { return String(v || "").trim().slice(0,max); }
function admin(req,res,next) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || req.get("x-admin-password") !== expected) return res.status(401).json({error:"Mot de passe administrateur incorrect ou non configuré."});
  next();
}

app.post("/api/projects", upload.array("files",8), (req,res) => {
  const {name,email,phone,business,projectType,description,designNotes,menu,features} = req.body;
  if (!name || !email || !business || !description) return res.status(400).json({error:"Merci de remplir les champs obligatoires."});
  const item = {
    id: crypto.randomUUID(), createdAt: new Date().toISOString(),
    name:clean(name,120), email:clean(email,180), phone:clean(phone,50),
    business:clean(business,160), projectType:clean(projectType,80),
    description:clean(description,3000), designNotes:clean(designNotes,2000),
    menu:clean(menu,4000), features:clean(features,1000),
    files:(req.files || []).map(f=>({name:f.originalname,stored:f.filename,size:f.size}))
  };
  const db=readDb(); db.projects.unshift(item); writeDb(db);
  res.status(201).json({ok:true,message:"Demande envoyée à NOWEB. Nous vous recontacterons.",id:item.id});
});

app.post("/api/bookings", (req,res) => {
  const {name,email,phone,date,time,topic,notes} = req.body || {};
  if (!name || !email || !date || !time) return res.status(400).json({error:"Nom, e-mail, date et heure sont obligatoires."});
  const requested = new Date(`${date}T${time}:00`);
  if (Number.isNaN(requested.getTime()) || requested <= new Date()) return res.status(400).json({error:"Choisissez une date et une heure futures."});
  const day=requested.getDay(), hour=requested.getHours();
  if (day===0 || day===6 || hour<9 || hour>=17) return res.status(400).json({error:"Les rendez-vous sont proposés du lundi au vendredi, de 9 h à 17 h."});
  const db=readDb();
  if (db.bookings.some(b=>b.date===date && b.time===time && b.status!=="cancelled")) return res.status(409).json({error:"Ce créneau est déjà demandé. Choisissez-en un autre."});
  const item={id:crypto.randomUUID(),createdAt:new Date().toISOString(),name:clean(name,120),email:clean(email,180),phone:clean(phone,50),date,time,topic:clean(topic,100),notes:clean(notes,1000),status:"pending"};
  db.bookings.unshift(item); writeDb(db);
  res.status(201).json({ok:true,message:"Demande de rendez-vous reçue. NOWEB vous confirmera par e-mail ou téléphone."});
});

app.get("/api/admin/data", admin, (req,res) => res.json(readDb()));
app.patch("/api/admin/bookings/:id", admin, (req,res) => {
  const db=readDb(), item=db.bookings.find(b=>b.id===req.params.id);
  if (!item) return res.status(404).json({error:"Rendez-vous introuvable."});
  if (!["confirmed","cancelled","pending"].includes(req.body.status)) return res.status(400).json({error:"Statut invalide."});
  item.status=req.body.status; writeDb(db); res.json({ok:true});
});
app.use((err,req,res,next)=>{
  if (err instanceof multer.MulterError) return res.status(400).json({error:err.code==="LIMIT_FILE_SIZE"?"Fichier trop volumineux (10 Mo maximum).":"Trop de fichiers (8 maximum)."});
  if (err) return res.status(400).json({error:err.message || "Une erreur est survenue."});
  next();
});
app.listen(PORT,()=>console.log(`NOWEB est lancé sur http://localhost:${PORT}`));
