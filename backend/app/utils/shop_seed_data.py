"""
Rich, realistic sample data for each supported business type.

Each entry under SHOP_DATA[type] contains:
  settings   – dict[str, str] to upsert into the settings table
  suppliers  – list of supplier dicts
  items      – list of item dicts (category, unit, has_variants, variants, stock_qty …)
  customers  – list of customer dicts
  invoices   – list of invoice seed dicts (item_indices, qty, payment_mode …)
"""

from decimal import Decimal


# ─── helper so we don't repeat ourselves ─────────────────────────────────────

def item(
    sku, name, category, unit, hsn, cost, sell, mrp=None,
    tax=5, reorder=10, has_variants=False, variants=None, stock=20, brand=None,
):
    return dict(
        sku=sku, name=name, category=category, unit=unit, hsn_code=hsn,
        cost_price=Decimal(str(cost)), selling_price=Decimal(str(sell)),
        mrp=Decimal(str(mrp)) if mrp else Decimal(str(sell)),
        tax_slab=tax, reorder_level=reorder, has_variants=has_variants,
        variants=variants or [], stock_qty=Decimal(str(stock)), brand=brand,
    )


def supplier(name, phone, city, gstin=None, address=None):
    return dict(name=name, phone=phone, city=city, gstin=gstin, address=address or "")


def customer(name, phone, city, credit_limit=0, loyalty_points=0, notes=None):
    return dict(
        name=name, phone=phone, city=city,
        credit_limit=Decimal(str(credit_limit)),
        loyalty_points=loyalty_points,
        notes=notes or "",
    )


def size_variants(sizes, colors=None):
    """Generate size × color variant combos."""
    variants = []
    for s in sizes:
        if colors:
            for c in colors:
                variants.append({"size": s, "color": c})
        else:
            variants.append({"size": s, "color": None})
    return variants


# ─────────────────────────────────────────────────────────────────────────────
#  GARMENTS & FASHION
# ─────────────────────────────────────────────────────────────────────────────
GARMENTS = dict(
    settings=dict(
        invoice_prefix="RRT",
        shop_theme="indigo",
        receipt_footer="Thank you for shopping!\n* Exchange within 7 days with bill.\n* No exchange on stitched garments.",
        loyalty_rate="1",
        udhaar_due_days="30",
    ),
    suppliers=[
        supplier("Surat Fabric House",    "9876543210", "Surat",     "24AABCS1234A1Z5"),
        supplier("Delhi Garment Exports", "9812345678", "Delhi",     "07AABCD5678B2Z3"),
        supplier("Mumbai Textile Mills",  "9823456789", "Mumbai",    "27AABCM9012C3Z1"),
    ],
    items=[
        item("GRM-001","Pure Cotton Kurta","GARMENT","PIECE","6206",280,580,680,12,15,True,
             size_variants(["S","M","L","XL","XXL"],["White","Navy","Sky Blue"]),60),
        item("GRM-002","Banarasi Silk Saree","GARMENT","PIECE","6206",1800,4200,5000,12,5,False,[],18),
        item("GRM-003","Linen Formal Shirt","GARMENT","PIECE","6205",420,950,1100,12,20,True,
             size_variants(["38","40","42","44"],["White","Blue","Grey"]),48),
        item("FBR-001","Raw Cotton Fabric","FABRIC","METRE","5209",85,180,200,5,50,False,[],200),
        item("FBR-002","Georgette Chiffon","FABRIC","METRE","5407",120,260,300,5,30,False,[],150),
        item("FBR-003","Khadi Handloom","FABRIC","METRE","5209",95,210,250,5,40,False,[],120),
        item("FBR-004","Net Embroidery Fabric","FABRIC","METRE","5804",180,380,420,12,20,False,[],80),
        item("ACC-001","Zari Border Dupatta","ACCESSORY","PIECE","6214",150,380,450,12,10,False,[],35),
        item("ACC-002","Cotton Legging",       "ACCESSORY","PIECE","6212",90,220,280,12,20,True,
             size_variants(["S","M","L","XL"]),60),
        item("ACC-003","Thread & Needle Set",  "ACCESSORY","SET","9608",25,60,80,12,15,False,[],40),
        item("GRM-004","Salwar Kameez Set",    "GARMENT","SET","6204",450,1100,1300,12,10,True,
             size_variants(["S","M","L","XL"],["Peach","Green","Purple"]),36),
        item("GRM-005","Men's Dhoti (5m)",     "GARMENT","PIECE","6207",180,420,500,5,8,False,[],25),
    ],
    customers=[
        customer("Priya Sharma",      "9901234567","Mumbai",   5000,  240,"Regular customer – prefers pastels"),
        customer("Ramesh Gupta",      "9812345679","Pune",     10000, 120,"Buys in bulk for festivals"),
        customer("Sunita Verma",      "9823456780","Nashik",   0,     80),
        customer("Amit Joshi",        "9834567891","Thane",    8000,  350,"Wedding season buyer"),
        customer("Kavitha Nair",      "9845678902","Nagpur",   0,     60),
        customer("Ravi Textiles",     "9856789013","Aurangabad",25000,0, "Wholesale – B2B"),
        customer("Meena Patel",       "9867890124","Nashik",   0,     190),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  RESTAURANT & FOOD
# ─────────────────────────────────────────────────────────────────────────────
RESTAURANT = dict(
    settings=dict(
        invoice_prefix="RST",
        shop_theme="orange",
        receipt_footer="Thank you for dining with us!\n* Home delivery available above ₹200.\n* FSSAI Lic No: 11225301000123",
        loyalty_rate="1",
        udhaar_due_days="7",
    ),
    suppliers=[
        supplier("Fresh Veggie Mart",     "9900112233","Mumbai",  None),
        supplier("Spice Garden Wholesalers","9911223344","Pune",   None),
        supplier("Beverages Direct",      "9922334455","Nashik",  None),
    ],
    items=[
        item("RST-001","Veg Thali (Full)",      "ACCESSORY","PIECE","2106",80, 180,180,5,20),
        item("RST-002","Chicken Biryani",       "ACCESSORY","PIECE","2106",110,280,280,5,30),
        item("RST-003","Masala Dosa",           "ACCESSORY","PIECE","2106",30, 80, 80, 5,50),
        item("RST-004","Paneer Butter Masala",  "ACCESSORY","PIECE","2106",90, 220,220,5,20),
        item("RST-005","Samosa (2 pcs)",        "ACCESSORY","PIECE","2106",12, 30, 30, 5,80),
        item("RST-006","Masala Chai",           "ACCESSORY","PIECE","2202",5,  20, 20, 5,100),
        item("RST-007","Cold Coffee",           "ACCESSORY","PIECE","2202",30, 80, 80, 5,40),
        item("RST-008","Gulab Jamun (2 pcs)",   "ACCESSORY","PIECE","2106",20, 50, 50, 5,60),
        item("RST-009","Butter Naan",           "ACCESSORY","PIECE","2106",12, 35, 35, 5,60),
        item("RST-010","Mutton Rogan Josh",     "ACCESSORY","PIECE","2106",160,380,380,5,15),
        item("RST-011","Fresh Lime Soda",       "ACCESSORY","PIECE","2202",10, 40, 40, 5,80),
        item("RST-012","Veg Sandwich",          "ACCESSORY","PIECE","2106",25, 60, 60, 5,50),
    ],
    customers=[
        customer("Rohit Malhotra",   "9901112222","Mumbai",   500, 180,"Office lunch – bulk orders"),
        customer("Anita Desai",      "9902223333","Pune",     0,   90),
        customer("Sanjay Iyer",      "9903334444","Mumbai",   1000,220,"Regular dinner family"),
        customer("Pooja Mehta",      "9904445555","Thane",    0,   60),
        customer("Vijay Enterprises","9905556666","Mumbai",   2000,0,  "Corporate catering client"),
        customer("Deepa Krishnan",   "9906667777","Navi Mumbai",0, 140),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  PHARMACY & MEDICAL
# ─────────────────────────────────────────────────────────────────────────────
PHARMACY = dict(
    settings=dict(
        invoice_prefix="PHR",
        shop_theme="green",
        receipt_footer="Licensed Pharmacist on premises.\n* Prescription drugs dispensed only on valid Rx.\n* MRP is maximum retail price.",
        loyalty_rate="1",
        udhaar_due_days="15",
    ),
    suppliers=[
        supplier("Sun Pharma Distributors","9910001111","Mumbai",  "27SUNPH1234A1Z5"),
        supplier("Cipla Wholesale",        "9910002222","Pune",    "27CPLWH5678B2Z3"),
        supplier("Medico General Traders", "9910003333","Nashik",  None),
    ],
    items=[
        item("PHR-001","Paracetamol 500mg Strip",  "ACCESSORY","PIECE","3004",8,  18, 22, 12,50,False,[],200),
        item("PHR-002","Amoxicillin 500mg Cap",    "ACCESSORY","PIECE","3004",45, 95, 110,12,30,False,[],80),
        item("PHR-003","Omeprazole 20mg Cap",      "ACCESSORY","PIECE","3004",25, 58, 70, 12,30,False,[],120),
        item("PHR-004","Azithromycin 500mg Tab",   "ACCESSORY","PIECE","3004",55, 130,150,12,20,False,[],60),
        item("PHR-005","Cetirizine 10mg Tab",      "ACCESSORY","PIECE","3004",12, 28, 35, 12,40,False,[],150),
        item("PHR-006","Betadine Antiseptic 100ml","ACCESSORY","PIECE","3006",40, 90, 110,12,20,False,[],50),
        item("PHR-007","Volini Pain Relief Gel",   "ACCESSORY","PIECE","3004",85, 190,220,12,15,False,[],40),
        item("PHR-008","Vitamin C 500mg Tab (10s)","ACCESSORY","PIECE","3004",18, 42, 50, 12,25,False,[],100),
        item("PHR-009","Insulin Syringe (1ml)",    "ACCESSORY","PIECE","9018",4,  10, 12, 12,50,False,[],300),
        item("PHR-010","Dolo 650 Strip",           "ACCESSORY","PIECE","3004",22, 48, 55, 12,50,False,[],180),
        item("PHR-011","Cough Syrup 100ml",        "ACCESSORY","PIECE","3004",38, 85, 100,12,20,False,[],60),
        item("PHR-012","Hand Sanitizer 500ml",     "ACCESSORY","PIECE","3808",65, 145,180, 18,15,False,[],35),
        item("PHR-013","Surgical Mask (Box 50)",   "ACCESSORY","SET", "6307",60, 150,180, 12,10,False,[],25),
        item("PHR-014","Digital Thermometer",      "ACCESSORY","PIECE","9025",95, 220,280, 12,5, False,[],15),
    ],
    customers=[
        customer("Suresh Nair",       "9920001111","Mumbai", 0,   60, "Hypertension – regular monthly"),
        customer("Lalita Joshi",      "9920002222","Pune",   500, 120,"Diabetic – insulin & strips"),
        customer("Dr. Mehta Clinic",  "9920003333","Mumbai", 5000,0,  "Bulk prescription dispenser"),
        customer("Raju Sharma",       "9920004444","Thane",  0,   30),
        customer("Padma Iyer",        "9920005555","Chennai",0,   90, "Seasonal allergy medications"),
        customer("City Hospital",     "9920006666","Nashik", 10000,0, "Institutional buyer"),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  GROCERY & GENERAL STORE
# ─────────────────────────────────────────────────────────────────────────────
GROCERY = dict(
    settings=dict(
        invoice_prefix="GRO",
        shop_theme="green",
        receipt_footer="Thank you for shopping!\n* Fresh stock daily.\n* Home delivery for orders above ₹500.",
        loyalty_rate="2",
        udhaar_due_days="10",
    ),
    suppliers=[
        supplier("Reliance Wholesale",   "9930001111","Mumbai", "27RLNWH1234A1Z5"),
        supplier("Sai Agro Traders",     "9930002222","Pune",   None),
        supplier("Metro Cash & Carry",   "9930003333","Mumbai", "27MTCC5678B2Z3"),
    ],
    items=[
        item("GRO-001","Basmati Rice (5kg)",   "ACCESSORY","KG",   "1006",220,  280, 320, 5,  20,False,[],Decimal("150")),
        item("GRO-002","Atta Wheat Flour (5kg)","ACCESSORY","KG",  "1101",185,  240, 280, 5,  15,False,[],Decimal("100")),
        item("GRO-003","Toor Dal (1kg)",        "ACCESSORY","KG",  "0713",95,   130, 150, 5,  20,False,[],Decimal("80")),
        item("GRO-004","Sunflower Oil (1L)",    "ACCESSORY","PIECE","1512",110,  150, 175, 5,  20,False,[],60),
        item("GRO-005","Sugar (1kg)",           "ACCESSORY","KG",  "1701",45,   60,  70,  5,  25,False,[],Decimal("200")),
        item("GRO-006","Salt (1kg)",            "ACCESSORY","KG",  "2501",15,   22,  25,  0,  20,False,[],Decimal("100")),
        item("GRO-007","Surf Excel (1kg)",      "ACCESSORY","PIECE","3402",145,  195, 225, 18, 15,False,[],40),
        item("GRO-008","Amul Butter (500g)",    "ACCESSORY","PIECE","0405",210,  260, 290, 12, 10,False,[],25),
        item("GRO-009","Parle-G Biscuit (800g)","ACCESSORY","PIECE","1905",58,   85,  95,  18, 10,False,[],50),
        item("GRO-010","Maggi Noodles (12pk)",  "ACCESSORY","PIECE","1902",110,  155, 180, 18, 10,False,[],30),
        item("GRO-011","Tea (Taj Mahal 250g)",  "ACCESSORY","PIECE","0902",80,   120, 145, 5,  15,False,[],45),
        item("GRO-012","Tomato Ketchup 1kg",    "ACCESSORY","PIECE","2103",65,   98,  120, 12, 10,False,[],20),
    ],
    customers=[
        customer("Geeta Sharma",    "9940001111","Mumbai",  2000,300,"Monthly grocery basket"),
        customer("Mahesh Verma",    "9940002222","Thane",   1000,180),
        customer("Sunita Devi",     "9940003333","Pune",    0,   240,"Regulars – Tuesday & Saturday"),
        customer("Ravi Kumar",      "9940004444","Nashik",  500, 90),
        customer("Fatima Sheikh",   "9940005555","Mumbai",  0,   120),
        customer("Suresh Pillai",   "9940006666","Navi Mumbai",3000,0,"Buys in bulk – restaurant owner"),
        customer("Ananya Iyer",     "9940007777","Mumbai",  0,   60),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  ELECTRONICS & APPLIANCES
# ─────────────────────────────────────────────────────────────────────────────
ELECTRONICS = dict(
    settings=dict(
        invoice_prefix="ELC",
        shop_theme="blue",
        receipt_footer="Warranty as per manufacturer terms.\n* Carry original bill for warranty claims.\n* No returns on software-related issues.",
        loyalty_rate="1",
        udhaar_due_days="15",
    ),
    suppliers=[
        supplier("Samsung India Distrib.", "9950001111","Mumbai", "27SMSNG1234A1Z5"),
        supplier("Ingram Micro India",     "9950002222","Delhi",  "07INGMM5678B2Z3"),
        supplier("Rashi Peripherals",      "9950003333","Mumbai", "27RSHIP9012C3Z1"),
    ],
    items=[
        item("ELC-001","Samsung Galaxy A15 (6/128)","ACCESSORY","PIECE","8517",10500,13999,15999,18,5, False,[],12),
        item("ELC-002","Apple iPhone 15 (128GB)",   "ACCESSORY","PIECE","8517",63000,79999,89999,18,3, False,[],5),
        item("ELC-003","Redmi Note 13 (8/128)",     "ACCESSORY","PIECE","8517",8500, 11499,13999,18,5, False,[],15),
        item("ELC-004","boAt Airdopes 141",          "ACCESSORY","PIECE","8518",450,  999,  1299, 18,10,False,[],30),
        item("ELC-005","Anker 65W GaN Charger",      "ACCESSORY","PIECE","8504",480,  999,  1299, 18,10,False,[],25),
        item("ELC-006","OnePlus 10000mAh Power Bank","ACCESSORY","PIECE","8507",680,  1299, 1599, 18,8, False,[],20),
        item("ELC-007","TP-Link WiFi Router AC1200",  "ACCESSORY","PIECE","8517",850,  1799, 2199, 18,5, False,[],12),
        item("ELC-008","HP Wireless Mouse",           "ACCESSORY","PIECE","8471",350,  699,  899,  18,10,False,[],30),
        item("ELC-009","Logitech MK235 Keyboard+Mouse","ACCESSORY","SET","8471",750,  1499, 1799, 18,8, False,[],15),
        item("ELC-010","Samsung 65W USB-C Cable 1.5m","ACCESSORY","PIECE","8544",80,   199,  299,  18,20,False,[],60),
        item("ELC-011","Screen Protector (Universal)","ACCESSORY","PIECE","3919",12,   49,   79,   18,20,False,[],100),
        item("ELC-012","Belkin MagSafe Phone Stand",  "ACCESSORY","PIECE","8473",380,  899,  1099, 18,5, False,[],20),
    ],
    customers=[
        customer("Akash Mehta",     "9960001111","Mumbai",  15000,180,"Upgrades phone every year"),
        customer("Pooja Rathod",    "9960002222","Pune",    0,    90),
        customer("TechCorp Pvt Ltd","9960003333","Mumbai",  50000,0,  "B2B – bulk laptop accessories"),
        customer("Nisha Kapoor",    "9960004444","Thane",   0,    60),
        customer("Raj Electronics","9960005555","Nashik",  20000,0,  "Reseller – monthly purchases"),
        customer("Vishal Soni",     "9960006666","Mumbai",  0,    120),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  SALON & BEAUTY
# ─────────────────────────────────────────────────────────────────────────────
SALON = dict(
    settings=dict(
        invoice_prefix="SAL",
        shop_theme="purple",
        receipt_footer="Thank you for visiting us!\n* Book your next appointment in advance.\n* Loyalty points redeemable on next visit.",
        loyalty_rate="2",
        udhaar_due_days="7",
    ),
    suppliers=[
        supplier("L'Oréal Professional India","9970001111","Mumbai","27LORPR1234A1Z5"),
        supplier("Matrix Salon Products",     "9970002222","Delhi", "07MTRXS5678B2Z3"),
        supplier("Wella India Distributors",  "9970003333","Mumbai","27WELLND9012C3Z1"),
    ],
    items=[
        item("SAL-001","Hair Cut (Ladies)",       "ACCESSORY","PIECE","9982",80,  250, 250, 18,0),
        item("SAL-002","Hair Cut (Gents)",        "ACCESSORY","PIECE","9982",40,  120, 120, 18,0),
        item("SAL-003","Hair Colour (Global)",    "ACCESSORY","PIECE","9982",450, 1200,1200,18,0),
        item("SAL-004","Smoothening Treatment",   "ACCESSORY","PIECE","9982",800, 2500,2500,18,0),
        item("SAL-005","Facial (Gold)",           "ACCESSORY","PIECE","9982",300, 800, 800, 18,0),
        item("SAL-006","Manicure + Pedicure",     "ACCESSORY","SET","9982", 250, 650, 650, 18,0),
        item("SAL-007","L'Oréal Shampoo 300ml",  "ACCESSORY","PIECE","3305",180, 420, 520, 18,10),
        item("SAL-008","Wella Colour Cream 60g",  "ACCESSORY","PIECE","3305",120, 280, 350, 18,20),
        item("SAL-009","Matrix Conditioner 200ml","ACCESSORY","PIECE","3305",95,  220, 280, 18,10),
        item("SAL-010","Hair Serum 100ml",        "ACCESSORY","PIECE","3305",180, 420, 520, 18,15),
        item("SAL-011","Waxing (Full Arms)",      "ACCESSORY","PIECE","9982",80,  200, 200, 18,0),
        item("SAL-012","Bleach (Face)",           "ACCESSORY","PIECE","9982",60,  150, 150, 18,0),
    ],
    customers=[
        customer("Sneha Kulkarni",  "9980001111","Mumbai",  0,    320,"Bi-weekly colour treatment"),
        customer("Rekha Joshi",     "9980002222","Pune",    1000, 180,"Premium services"),
        customer("Tanvi Shah",      "9980003333","Thane",   0,    240,"Monthly smoothening"),
        customer("Arjun Kapoor",    "9980004444","Mumbai",  0,    90, "Gents cut – every 3 weeks"),
        customer("Divya Menon",     "9980005555","Navi Mumbai",0, 120),
        customer("Zara Events",     "9980006666","Mumbai",  5000, 0,  "Bridal packages – bulk booking"),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  HARDWARE & TOOLS
# ─────────────────────────────────────────────────────────────────────────────
HARDWARE = dict(
    settings=dict(
        invoice_prefix="HWD",
        shop_theme="orange",
        receipt_footer="Quality hardware for every need.\n* Installation service available.\n* Bulk orders get 5% discount.",
        loyalty_rate="1",
        udhaar_due_days="30",
    ),
    suppliers=[
        supplier("Asian Paints Distributor", "9990001111","Mumbai","27ASPNT1234A1Z5"),
        supplier("Finolex Cables Depot",     "9990002222","Pune",  "27FNLXC5678B2Z3"),
        supplier("Ambuja Cement Agency",     "9990003333","Nashik","27AMBJC9012C3Z1"),
    ],
    items=[
        item("HWD-001","PVC Pipe 1 inch (3m)",     "ACCESSORY","PIECE","3917",45,  95,  120, 18,20,False,[],50),
        item("HWD-002","Electrical Wire 1.5sq mm (90m)","ACCESSORY","ROLL","8544",450,950, 1100,18,5, False,[],15),
        item("HWD-003","Paint – White (20L)",       "ACCESSORY","PIECE","3208",960, 1800,2100,18,5, False,[],12),
        item("HWD-004","Paint – Exterior (20L)",    "ACCESSORY","PIECE","3208",1200,2200,2600,18,5, False,[],10),
        item("HWD-005","Drill Bit Set (HSS 13pcs)", "ACCESSORY","SET","8207", 180, 380, 480, 18,5, False,[],20),
        item("HWD-006","Cement (50kg bag)",         "ACCESSORY","KG","2523",  280, 380, 420, 18,10,False,[],Decimal("50")),
        item("HWD-007","GI Pipe 2 inch (6m)",       "ACCESSORY","PIECE","7306",380, 750, 900, 18,5, False,[],20),
        item("HWD-008","Switch Modular Plate",      "ACCESSORY","PIECE","8536",45,  95,  120, 18,20,False,[],80),
        item("HWD-009","Nut Bolt Set M8 (100pcs)", "ACCESSORY","SET","7318",  35,  80,  100, 18,20,False,[],40),
        item("HWD-010","Hammer 500g",              "ACCESSORY","PIECE","8205",85,  180, 220, 18,10,False,[],30),
        item("HWD-011","Safety Helmet",            "ACCESSORY","PIECE","6506",120, 280, 350, 18,10,False,[],25),
        item("HWD-012","Caulking Gun",             "ACCESSORY","PIECE","8467",180, 380, 450, 18,5, False,[],15),
    ],
    customers=[
        customer("Ajay Constructions",  "9900111222","Mumbai",  50000,0,  "Civil contractor – monthly billing"),
        customer("Ramesh Plumber",      "9900222333","Thane",   10000,0,  "Plumbing contractor"),
        customer("Om Electricals",      "9900333444","Pune",    20000,0,  "Electrical contractor"),
        customer("Shiva Painters",      "9900444555","Mumbai",  5000, 0,  "House painter – regular"),
        customer("Bharat Hardware Mart","9900555666","Nashik",  15000,0,  "Reseller – B2B"),
        customer("Deepak Sharma",       "9900666777","Mumbai",  0,    60, "Individual buyer"),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  FOOTWEAR & ACCESSORIES
# ─────────────────────────────────────────────────────────────────────────────
FOOTWEAR = dict(
    settings=dict(
        invoice_prefix="FTW",
        shop_theme="indigo",
        receipt_footer="Thank you for shopping!\n* Exchange within 7 days with bill & box.\n* All leather products carry 6-month warranty.",
        loyalty_rate="1",
        udhaar_due_days="15",
    ),
    suppliers=[
        supplier("Bata Wholesale India",  "9910111222","Delhi",  "07BATWH1234A1Z5"),
        supplier("Liberty Shoes Agency",  "9910222333","Agra",   "09LBTYSH5678B2Z3"),
        supplier("Phoenix Footwear",      "9910333444","Mumbai", "27PHNXFT9012C3Z1"),
    ],
    items=[
        item("FTW-001","Men's Formal Oxford Leather","GARMENT","PIECE","6403",850, 2200,2799,12,10,True,
             size_variants(["6","7","8","9","10","11"],["Black","Brown"]),48),
        item("FTW-002","Ladies Heel Sandal",         "GARMENT","PIECE","6402",380, 999, 1299,12,10,True,
             size_variants(["4","5","6","7","8"],["Gold","Silver","Black"]),45),
        item("FTW-003","Sports Sneaker (Unisex)",    "GARMENT","PIECE","6404",500, 1299,1599,12,10,True,
             size_variants(["6","7","8","9","10"],["White","Grey","Blue"]),50),
        item("FTW-004","Daily Chappal (Rubber)",     "GARMENT","PIECE","6402",80,  199, 249, 5, 20,True,
             size_variants(["5","6","7","8","9","10"]),60),
        item("FTW-005","Kids School Shoes",          "GARMENT","PIECE","6404",280, 699, 899, 12,10,True,
             size_variants(["1","2","3","4","5"]),40),
        item("FTW-006","Canvas Loafer",              "GARMENT","PIECE","6404",220, 599, 749, 12,10,True,
             size_variants(["6","7","8","9","10"],["Navy","Beige","Black"]),40),
        item("ACC-FTW-001","Leather Shoe Polish 85ml","ACCESSORY","PIECE","3405",35, 85,  110, 18,20,False,[],50),
        item("ACC-FTW-002","Shoe Brush Set",          "ACCESSORY","SET", "9603",18, 45,  60,  18,10,False,[],30),
        item("ACC-FTW-003","Gel Insole (Pair)",       "ACCESSORY","PIECE","6406",40, 99,  130, 18,15,False,[],40),
        item("ACC-FTW-004","Shoelace Pack (3 pairs)", "ACCESSORY","SET", "6406",15, 40,  55,  18,20,False,[],60),
    ],
    customers=[
        customer("Kiran Wadia",      "9911111222","Mumbai",  0,    180,"Formal shoes – every 6 months"),
        customer("Prerna Saxena",    "9911222333","Pune",    0,    120,"Fashion heels – regular buyer"),
        customer("Arjun Sports",     "9911333444","Nashik",  10000,0,  "Sports gear retail – B2B"),
        customer("Maya Patel",       "9911444555","Surat",   0,    90),
        customer("Raj Shoe Store",   "9911555666","Mumbai",  20000,0,  "Reseller – bulk orders"),
        customer("Sunita Kapoor",    "9911666777","Thane",   0,    60),
    ],
)

# ─────────────────────────────────────────────────────────────────────────────
#  Master lookup
# ─────────────────────────────────────────────────────────────────────────────
SHOP_DATA: dict = {
    "GARMENTS":    GARMENTS,
    "RESTAURANT":  RESTAURANT,
    "PHARMACY":    PHARMACY,
    "GROCERY":     GROCERY,
    "ELECTRONICS": ELECTRONICS,
    "SALON":       SALON,
    "HARDWARE":    HARDWARE,
    "FOOTWEAR":    FOOTWEAR,
}
