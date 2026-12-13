import sys
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
import time

from sqlalchemy.orm import Session

REPO_ROOT = Path(__file__).resolve().parent.parent.parent.parent
if str(REPO_ROOT) not in sys.path:
    sys.path.insert(0, str(REPO_ROOT))

from ai_engine.sample_data import SEED_SELLERS  # noqa: E402
from ai_engine.smart_pricing import SmartPriceInput, calculate_smart_price  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.models.models import (  # noqa: E402
    Business,
    Inventory,
    Order,
    OrderItem,
    Pricing,
    Product,
    Review,
    User,
)
from app.services.ai_service import compute_and_store_matches_for_product  # noqa: E402
from app.services.validation import FOOD_CATEGORIES, calculate_discount_percent  # noqa: E402


INITIAL_RANCHI_PRODUCTS = [
    {
        "product_code": "prod-1",
        "title_en": "Kanke Organic Cauliflower & Green Peas Crate (5 kg)",
        "title_hi": "कांके ऑर्गेनिक फूलगोभी और हरी मटर क्रेट (5 किग्रा)",
        "description": "Morning-harvested cauliflower and green peas crate from Kanke Road farms, sorted for immediate retail or mess pickup.",
        "category": "Fresh Vegetables & Fruits",
        "locality": "Kanke Road",
        "selling_price": 235,
        "mrp": 320,
        "purchase_cost": 180,
        "min_floor": 210,
        "max_ceiling": 280,
        "image_url": "https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 5,
        "stock_count": 14,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-kanke-1",
        "listed_at": 1733800000000,
        "days_to_expiry": 3,
        "storage_requirements": "Keep cool & ventilated (4-10°C)",
    },
    {
        "product_code": "prod-2",
        "title_en": "Bariatu Fresh Harvest Red Tomatoes Combo Basket (4 kg)",
        "title_hi": "बरियातू ताज़ा लाल टमाटर कॉम्बो बास्केट (4 किग्रा)",
        "description": "Firm Grade-A+ red tomatoes packed in 4 kg breathable crates at Bariatu depot.",
        "category": "Fresh Vegetables & Fruits",
        "locality": "Bariatu",
        "selling_price": 155,
        "mrp": 220,
        "purchase_cost": 115,
        "min_floor": 140,
        "max_ceiling": 195,
        "image_url": "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1518977822534-7049a61ee0c2?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 4,
        "stock_count": 18,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-bariatu-2",
        "listed_at": 1733799500000,
        "days_to_expiry": 4,
        "storage_requirements": "Store away from direct sunlight",
    },
    {
        "product_code": "prod-3",
        "title_en": "Doranda Sweet Papaya & Ripened Banana Box (6 kg)",
        "title_hi": "डोरंडा मीठा पपीता और पका केला बॉक्स (6 किग्रा)",
        "description": "Naturally ripened papaya and banana surplus crate ideal for juice shops, hostels, and families.",
        "category": "Fresh Vegetables & Fruits",
        "locality": "Doranda",
        "selling_price": 295,
        "mrp": 420,
        "purchase_cost": 220,
        "min_floor": 260,
        "max_ceiling": 360,
        "image_url": "https://images.unsplash.com/photo-1603833665858-e61d17a86224?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 6,
        "stock_count": 11,
        "inventory_age": "12-20h",
        "condition_grade": "A",
        "seller_code": "seller-doranda-3",
        "listed_at": 1733799000000,
        "days_to_expiry": 2,
        "storage_requirements": "Consume within 48 hours; cool dry shelf",
    },
    {
        "product_code": "prod-4",
        "title_en": "Kokar Gobindobhog & Katarni Rice Wholesale Sack (10 kg)",
        "title_hi": "कोकर गोविंदभोग और कतरनी चावल होलसेल बोरी (10 किग्रा)",
        "description": "Sealed 10 kg aromatic rice surplus sack from Kokar wholesale bhandar.",
        "category": "Grocery, Grains & Staples",
        "locality": "Kokar",
        "selling_price": 695,
        "mrp": 890,
        "purchase_cost": 560,
        "min_floor": 630,
        "max_ceiling": 790,
        "image_url": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1536304993881-ff6e9eefa2a6?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 10,
        "stock_count": 22,
        "inventory_age": "7d",
        "condition_grade": "A+",
        "seller_code": "seller-kokar-4",
        "listed_at": 1733798500000,
        "days_to_expiry": 180,
        "storage_requirements": "Store in cool, dry airtight container",
    },
    {
        "product_code": "prod-5",
        "title_en": "Piska More Farm Fresh Palak, Methi & Coriander Bundle (3 kg)",
        "title_hi": "पिस्का मोड़ ताज़ा पालक, मेथी और धनिया बंडल (3 किग्रा)",
        "description": "Same-day leafy greens bundle harvested early morning.",
        "category": "Fresh Vegetables & Fruits",
        "locality": "Piska More",
        "selling_price": 120,
        "mrp": 180,
        "purchase_cost": 85,
        "min_floor": 100,
        "max_ceiling": 155,
        "image_url": "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 3,
        "stock_count": 15,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-kanke-1",
        "listed_at": 1733798000000,
        "days_to_expiry": 2,
        "storage_requirements": "Refrigerate at 2-6°C",
    },
    {
        "product_code": "prod-6",
        "title_en": "Upper Bazar Cold-Pressed Mustard Oil & Arhar Dal Combo (5 L + 5 kg)",
        "title_hi": "अपर बाज़ार कच्ची घानी सरसों तेल और अरहर दाल कॉम्बो",
        "description": "Unopened wholesale pantry combo pack.",
        "category": "Grocery, Grains & Staples",
        "locality": "Upper Bazar",
        "selling_price": 1180,
        "mrp": 1520,
        "purchase_cost": 950,
        "min_floor": 1050,
        "max_ceiling": 1350,
        "image_url": "https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Lot / Bundle",
        "unit_quantity": 1,
        "stock_count": 12,
        "inventory_age": "7d",
        "condition_grade": "A+",
        "seller_code": "seller-kokar-4",
        "listed_at": 1733797500000,
        "days_to_expiry": 150,
        "storage_requirements": "Dry pantry shelf",
    },
    {
        "product_code": "prod-7",
        "title_en": "Ratu Road Pure Desi Chickpea Besan & Atta Family Pack (15 kg)",
        "title_hi": "रातू रोड शुद्ध चना बेसन और आटा फ़ैमिली पैक (15 किग्रा)",
        "description": "Freshly milled 15 kg flour & besan bulk pack.",
        "category": "Grocery, Grains & Staples",
        "locality": "Ratu Road",
        "selling_price": 640,
        "mrp": 820,
        "purchase_cost": 510,
        "min_floor": 580,
        "max_ceiling": 740,
        "image_url": "https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 15,
        "stock_count": 16,
        "inventory_age": "7d",
        "condition_grade": "A",
        "seller_code": "seller-kokar-4",
        "listed_at": 1733797000000,
        "days_to_expiry": 90,
        "storage_requirements": "Moisture-free storage",
    },
    {
        "product_code": "prod-8",
        "title_en": "Main Road Cotton Kurta & Festive Ethnic Set Surplus (Pack of 3 Pieces)",
        "title_hi": "मेन रोड कॉटन कुर्ता और एथनिक सेट सरप्लस (3 पीस का पैक)",
        "description": "Unused boutique overstock cotton kurtas in assorted sizes.",
        "category": "Fashion, Apparel & Garments",
        "locality": "Main Road",
        "selling_price": 1290,
        "mrp": 2100,
        "purchase_cost": 920,
        "min_floor": 1100,
        "max_ceiling": 1650,
        "image_url": "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 3,
        "stock_count": 9,
        "inventory_age": "1m",
        "condition_grade": "A+",
        "seller_code": "seller-upperbazar-6",
        "listed_at": 1733796500000,
        "product_age_note": "1 month factory surplus (new with tags)",
    },
    {
        "product_code": "prod-9",
        "title_en": "Sujata Chowk Heavy Fleece Winter Jackets & Hoodies Lot (2 Pieces)",
        "title_hi": "सुजाता चौक विंटर जैकेट और हुडी लॉट (2 पीस)",
        "description": "Brand-new seasonal clearance fleece jackets and hoodies.",
        "category": "Fashion, Apparel & Garments",
        "locality": "Sujata Chowk",
        "selling_price": 1150,
        "mrp": 1850,
        "purchase_cost": 850,
        "min_floor": 980,
        "max_ceiling": 1450,
        "image_url": "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 2,
        "stock_count": 10,
        "inventory_age": "1m",
        "condition_grade": "A+",
        "seller_code": "seller-upperbazar-6",
        "listed_at": 1733796000000,
        "product_age_note": "1 month seasonal overstock",
    },
    {
        "product_code": "prod-10",
        "title_en": "Church Road Unisex Denim Jeans & Chino Trousers Bundle (3 Pieces)",
        "title_hi": "चर्च रोड डेनिम जींस और चिनो ट्राउज़र बंडल (3 पीस)",
        "description": "Assorted waist sizes export-surplus denim and chinos.",
        "category": "Fashion, Apparel & Garments",
        "locality": "Church Road",
        "selling_price": 1380,
        "mrp": 2250,
        "purchase_cost": 990,
        "min_floor": 1180,
        "max_ceiling": 1750,
        "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 3,
        "stock_count": 8,
        "inventory_age": "1m",
        "condition_grade": "A",
        "seller_code": "seller-upperbazar-6",
        "listed_at": 1733795500000,
        "product_age_note": "1 month retail excess",
    },
    {
        "product_code": "prod-11",
        "title_en": "Harmu Evening Bake Whole-Wheat Bread, Croissant & Muffin Box (1 Box)",
        "title_hi": "हरमू ताज़ा बेकरी ब्रेड, क्रोसां और मफ़िन बॉक्स (1 बॉक्स)",
        "description": "Same-day artisanal bakery surplus box sealed hygienically.",
        "category": "Bakery, Sweets & Dairy",
        "locality": "Harmu",
        "selling_price": 210,
        "mrp": 340,
        "purchase_cost": 145,
        "min_floor": 175,
        "max_ceiling": 270,
        "image_url": "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Box",
        "unit_quantity": 1,
        "stock_count": 12,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-harmu-7",
        "listed_at": 1733795000000,
        "days_to_expiry": 2,
        "storage_requirements": "Keep sealed; consume within 48 hours",
    },
    {
        "product_code": "prod-12",
        "title_en": "Hinoo Fresh Malai Paneer & Pure Cow Ghee Combo Pack (2 kg)",
        "title_hi": "हिनू ताज़ा मलाई पनीर और शुद्ध गाय घी कॉम्बो (2 किग्रा)",
        "description": "Chilled vacuum-packed paneer and cow ghee surplus.",
        "category": "Bakery, Sweets & Dairy",
        "locality": "Hinoo",
        "selling_price": 580,
        "mrp": 760,
        "purchase_cost": 460,
        "min_floor": 510,
        "max_ceiling": 670,
        "image_url": "https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 2,
        "stock_count": 10,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-harmu-7",
        "listed_at": 1733794500000,
        "days_to_expiry": 4,
        "storage_requirements": "Refrigerate paneer below 4°C",
    },
    {
        "product_code": "prod-13",
        "title_en": "Lalpur Engineered Wood Study Table & Ergonomic Hostel Chair Set",
        "title_hi": "लालपुर वुड स्टडी टेबल और हॉस्टल चेयर सेट (1 सेट)",
        "description": "Showroom-display study desk and ergonomic chair in excellent condition.",
        "category": "Furniture & Hostel Essentials",
        "locality": "Lalpur",
        "selling_price": 2450,
        "mrp": 3900,
        "purchase_cost": 1850,
        "min_floor": 2100,
        "max_ceiling": 3100,
        "image_url": "https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 1,
        "stock_count": 5,
        "inventory_age": "1m",
        "condition_grade": "A",
        "seller_code": "seller-lalpur-5",
        "listed_at": 1733794000000,
        "product_age_note": "Display stock (1 month)",
    },
    {
        "product_code": "prod-14",
        "title_en": "Morabadi Solid Sheesham Book Rack & Folding Hostel Cot",
        "title_hi": "मोरहाबादी शीशम बुक रैक और फोल्डिंग हॉस्टल बेड",
        "description": "Sturdy hostel room surplus cot and wooden book rack.",
        "category": "Furniture & Hostel Essentials",
        "locality": "Morabadi",
        "selling_price": 2890,
        "mrp": 4500,
        "purchase_cost": 2200,
        "min_floor": 2500,
        "max_ceiling": 3600,
        "image_url": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 1,
        "stock_count": 4,
        "inventory_age": "1m",
        "condition_grade": "A",
        "seller_code": "seller-lalpur-5",
        "listed_at": 1733793500000,
        "product_age_note": "Warehouse excess (1 month)",
    },
    {
        "product_code": "prod-15",
        "title_en": "Ashok Nagar Rechargeable LED Study Lamp & 1500W Electric Kettle Combo",
        "title_hi": "अशोक नगर रिचार्जेबल LED स्टडी लैंप और इलेक्ट्रिक केटल कॉम्बो",
        "description": "Tested open-box student desk lamp and electric kettle combo.",
        "category": "Electronics, Appliances & Lighting",
        "locality": "Ashok Nagar",
        "selling_price": 890,
        "mrp": 1390,
        "purchase_cost": 650,
        "min_floor": 760,
        "max_ceiling": 1120,
        "image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Lot / Bundle",
        "unit_quantity": 1,
        "stock_count": 9,
        "inventory_age": "7d",
        "condition_grade": "A+",
        "seller_code": "seller-mainroad-8",
        "listed_at": 1733793000000,
        "product_age_note": "Open-box distributor lot",
    },
    {
        "product_code": "prod-16",
        "title_en": "Kantatoli Warm White Architectural LED Panel Lights Pack (6 Pieces)",
        "title_hi": "कांटाटोली वार्म व्हाइट LED पैनल लाइट्स पैक (6 पीस)",
        "description": "Brand-new 15W LED panel lights surplus from commercial fit-out.",
        "category": "Electronics, Appliances & Lighting",
        "locality": "Kantatoli",
        "selling_price": 1120,
        "mrp": 1680,
        "purchase_cost": 820,
        "min_floor": 950,
        "max_ceiling": 1380,
        "image_url": "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 6,
        "stock_count": 11,
        "inventory_age": "1m",
        "condition_grade": "A+",
        "seller_code": "seller-mainroad-8",
        "listed_at": 1733792500000,
        "product_age_note": "Unused project surplus",
    },
    {
        "product_code": "prod-17",
        "title_en": "Argora Heavy Gauge Tri-Ply Stainless Steel Cookware & Kadhai Set (4 Pcs)",
        "title_hi": "अरगोड़ा स्टेनलेस स्टील कुकवेयर और कढ़ाई सेट (4 पीस)",
        "description": "Sealed carton tri-ply cookware set from retail overstock.",
        "category": "Home Decor & Kitchenware",
        "locality": "Argora",
        "selling_price": 1540,
        "mrp": 2350,
        "purchase_cost": 1150,
        "min_floor": 1320,
        "max_ceiling": 1890,
        "image_url": "https://images.unsplash.com/photo-1584990347449-a5d9f800a783?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 4,
        "stock_count": 7,
        "inventory_age": "1m",
        "condition_grade": "A+",
        "seller_code": "seller-mainroad-8",
        "listed_at": 1733792000000,
        "product_age_note": "New sealed carton",
    },
    {
        "product_code": "prod-18",
        "title_en": "Kadru Handcrafted Terracotta Vases & Ceramic Dinnerware Box (12 Pieces)",
        "title_hi": "कडरू टेराकोटा वास और सिरेमिक डिनरवेयर बॉक्स (12 पीस)",
        "description": "Artisan ceramic dinnerware and terracotta home decor box.",
        "category": "Home Decor & Kitchenware",
        "locality": "Kadru",
        "selling_price": 980,
        "mrp": 1490,
        "purchase_cost": 700,
        "min_floor": 840,
        "max_ceiling": 1220,
        "image_url": "https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1578749556568-bc2c40e68b61?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 12,
        "stock_count": 8,
        "inventory_age": "1m",
        "condition_grade": "A",
        "seller_code": "seller-mainroad-8",
        "listed_at": 1733791500000,
        "product_age_note": "Boutique shelf clearance",
    },
    {
        "product_code": "prod-19",
        "title_en": "Tharpakhna & Lalpur Competitive Exam Prep Books & A4 Spiral Notebooks Lot",
        "title_hi": "लालपुर प्रतियोगी परीक्षा पुस्तकें और A4 स्पाइरल नोटबुक लॉट (10 पीस)",
        "description": "Unused exam guides and spiral notebooks bulk student pack.",
        "category": "Books, Stationery & Office",
        "locality": "Lalpur",
        "selling_price": 540,
        "mrp": 920,
        "purchase_cost": 380,
        "min_floor": 460,
        "max_ceiling": 740,
        "image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 10,
        "stock_count": 15,
        "inventory_age": "1m",
        "condition_grade": "A+",
        "seller_code": "seller-lalpur-5",
        "listed_at": 1733791000000,
        "product_age_note": "Batch overprint",
    },
    {
        "product_code": "prod-20",
        "title_en": "Bahu Bazar Office Copier Paper Rim (500 Sheets x 3) & Desk Organizer Set",
        "title_hi": "बहू बाज़ार ऑफ़िस कॉपियर पेपर रिम और डेस्क ऑर्गनाइज़र सेट",
        "description": "75 GSM A4 copier paper reams with mesh desk organizer.",
        "category": "Books, Stationery & Office",
        "locality": "Bahu Bazar",
        "selling_price": 720,
        "mrp": 1050,
        "purchase_cost": 540,
        "min_floor": 620,
        "max_ceiling": 880,
        "image_url": "https://images.unsplash.com/photo-1456735190827-d1262f71b8a3?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Lot / Bundle",
        "unit_quantity": 1,
        "stock_count": 13,
        "inventory_age": "7d",
        "condition_grade": "A+",
        "seller_code": "seller-lalpur-5",
        "listed_at": 1733790500000,
        "product_age_note": "Office closure surplus",
    },
    {
        "product_code": "prod-21",
        "title_en": "Tupudana 5-Ply Corrugated Shipping Cartons & Kraft Paper Bags (50 Pieces)",
        "title_hi": "तुपुदाना 5-प्लाई कोरगेटेड कार्टन बॉक्स और क्राफ्ट बैग्स (50 पीस)",
        "description": "Heavy-duty unused shipping cartons and kraft bags for D2C businesses.",
        "category": "Packaging & Wholesale Supplies",
        "locality": "Tupudana",
        "selling_price": 680,
        "mrp": 980,
        "purchase_cost": 490,
        "min_floor": 580,
        "max_ceiling": 820,
        "image_url": "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 50,
        "stock_count": 20,
        "inventory_age": "1m",
        "condition_grade": "A+",
        "seller_code": "seller-kokar-4",
        "listed_at": 1733790000000,
        "product_age_note": "Factory print-run excess",
    },
    {
        "product_code": "prod-22",
        "title_en": "Namkum Biodegradable Areca Leaf Plates & Food Containers Bulk Pack (100 Pcs)",
        "title_hi": "नामकुम बायोडिग्रेडेबल सुपारी पत्ता प्लेट और फूड कंटेनर (100 पीस)",
        "description": "Eco-friendly compostable leaf plates for events and caterers.",
        "category": "Packaging & Wholesale Supplies",
        "locality": "Namkum",
        "selling_price": 460,
        "mrp": 680,
        "purchase_cost": 340,
        "min_floor": 400,
        "max_ceiling": 580,
        "image_url": "https://images.unsplash.com/photo-1607166452427-7e4477079cb9?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Pieces",
        "unit_quantity": 100,
        "stock_count": 17,
        "inventory_age": "7d",
        "condition_grade": "A+",
        "seller_code": "seller-kokar-4",
        "listed_at": 1733789500000,
        "product_age_note": "Warehouse excess",
    },
    {
        "product_code": "prod-23",
        "title_en": "Hatia Banquet Unopened Dry Fruit Gift Hampers & Brass Sweet Boxes (5 Boxes)",
        "title_hi": "हटिया बैंक्वेट सीलबंद ड्राई फ्रूट गिफ्ट हैंपर और मिठाई बॉक्स (5 बॉक्स)",
        "description": "Unopened banquet dry fruit gift hampers in sealed luxury boxes.",
        "category": "Wedding & Event Surplus",
        "locality": "Hatia",
        "selling_price": 1450,
        "mrp": 2400,
        "purchase_cost": 1050,
        "min_floor": 1250,
        "max_ceiling": 1850,
        "image_url": "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Box",
        "unit_quantity": 5,
        "stock_count": 6,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-harmu-7",
        "listed_at": 1733789000000,
        "days_to_expiry": 60,
        "storage_requirements": "Store sealed boxes in cool dry room",
    },
    {
        "product_code": "prod-24",
        "title_en": "Dhurwa Wedding Decor Marigold Garlands, Fairy String Lights & Brass Urli Lot",
        "title_hi": "धुर्वा वेडिंग डेकोर गेंदा माला, फेयरी लाइट्स और पीतल उरली लॉट",
        "description": "Post-event reusable decor bundle with LED fairy lights and brass urlis.",
        "category": "Wedding & Event Surplus",
        "locality": "Dhurwa",
        "selling_price": 1190,
        "mrp": 1950,
        "purchase_cost": 850,
        "min_floor": 1000,
        "max_ceiling": 1550,
        "image_url": "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Lot / Bundle",
        "unit_quantity": 1,
        "stock_count": 5,
        "inventory_age": "12-20h",
        "condition_grade": "A",
        "seller_code": "seller-mainroad-8",
        "listed_at": 1733788500000,
        "product_age_note": "Single-use event surplus",
    },
    {
        "product_code": "prod-25",
        "title_en": "Singh More Fresh Jackfruit, Lauki & Ridge Gourd Morning Lot (5 kg)",
        "title_hi": "सिंह मोड़ ताज़ा कटहल, लौकी और तोरई सुबह का लॉट (5 किग्रा)",
        "description": "Fresh farm-picked seasonal gourds and tender jackfruit lot.",
        "category": "Fresh Vegetables & Fruits",
        "locality": "Singh More",
        "selling_price": 175,
        "mrp": 250,
        "purchase_cost": 130,
        "min_floor": 155,
        "max_ceiling": 215,
        "image_url": "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1568584711075-3d021a7c3ca3?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "weight",
        "unit_type": "Kg",
        "unit_quantity": 5,
        "stock_count": 12,
        "inventory_age": "0-6h",
        "condition_grade": "A+",
        "seller_code": "seller-bariatu-2",
        "listed_at": 1733788000000,
        "days_to_expiry": 3,
        "storage_requirements": "Keep cool & ventilated",
    },
    {
        "product_code": "prod-26",
        "title_en": "Booty More Sealed Mineral Water Bottles & Cold Beverage Crate (24 Bottles)",
        "title_hi": "बूटी मोड़ सीलबंद मिनरल वाटर बोतल और बेवरेज क्रेट (24 बोतल)",
        "description": "Unopened sealed beverage crate surplus from banquet event.",
        "category": "Wedding & Event Surplus",
        "locality": "Booty More",
        "selling_price": 310,
        "mrp": 480,
        "purchase_cost": 240,
        "min_floor": 280,
        "max_ceiling": 410,
        "image_url": "https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=900&q=80",
        "backup_image_url": "https://images.unsplash.com/photo-1513885535751-8b9238bd345a?auto=format&fit=crop&w=900&q=80",
        "unit_mode": "lot_pieces",
        "unit_type": "Box",
        "unit_quantity": 1,
        "stock_count": 14,
        "inventory_age": "12-20h",
        "condition_grade": "A+",
        "seller_code": "seller-harmu-7",
        "listed_at": 1733787500000,
        "days_to_expiry": 120,
        "storage_requirements": "Keep away from sunlight",
    },
]


def seed_database(db: Session, compute_matches: bool = True) -> None:
    """Idempotent seeding of Admin, Demo Buyer, 8 Ranchi Verified Sellers, and 26 Surplus Products."""
    # 1. Admin account
    admin = db.query(User).filter(User.email == settings.SEED_ADMIN_EMAIL.lower()).first()
    if not admin:
        admin = User(
            user_code="admin_main",
            role="admin",
            full_name=settings.SEED_ADMIN_NAME,
            email=settings.SEED_ADMIN_EMAIL.lower(),
            mobile="9431100100",
            password_hash=hash_password(settings.SEED_ADMIN_PASSWORD),
            locality="All Ranchi",
            address="ReSellX Operations Desk, Ranchi, Jharkhand",
            is_active=True,
        )
        db.add(admin)
        db.flush()

    # 2. Demo Buyer account
    demo_buyer = db.query(User).filter(User.email == "buyer.demo@resellx.in").first()
    if not demo_buyer:
        demo_buyer = User(
            user_code="buyer_9835100001",
            role="buyer",
            full_name="Aarav Sharma (Demo Buyer)",
            email="buyer.demo@resellx.in",
            mobile="9835100001",
            password_hash=hash_password("Buyer@ReSellX2026"),
            locality="Lalpur",
            address="Circular Road, Lalpur, Ranchi",
            is_active=True,
        )
        db.add(demo_buyer)
        db.flush()

    # 3. 8 Verified Ranchi Sellers
    seller_map = {}
    for s_data in SEED_SELLERS:
        biz = db.query(Business).filter(Business.seller_code == s_data["seller_code"]).first()
        if not biz:
            user = db.query(User).filter(User.email == s_data["email"]).first()
            if not user:
                user = User(
                    user_code=s_data["seller_code"],
                    role="seller",
                    full_name=s_data["owner_name"],
                    email=s_data["email"],
                    mobile=s_data["mobile"],
                    password_hash=hash_password("Seller@ReSellX2026"),
                    locality=s_data["locality"],
                    address=s_data["pickup_address"],
                    is_active=True,
                )
                db.add(user)
                db.flush()

            biz = Business(
                user_id=user.id,
                seller_code=s_data["seller_code"],
                owner_name=s_data["owner_name"],
                shop_name=s_data["shop_name"],
                business_type=s_data["business_type"],
                locality=s_data["locality"],
                pickup_address=s_data["pickup_address"],
                contact_phone=s_data["phone"],
                whatsapp=s_data["phone"],
                license_number=s_data["license_number"],
                description=s_data["description"],
                verification_status="verified",
                verification_notes="Pre-verified Ranchi MVP demo merchant",
            )
            db.add(biz)
            db.flush()
        seller_map[s_data["seller_code"]] = biz

    # 4. 26 Ranchi Products + Inventory + Pricing
    today = date.today()
    seeded_products = []
    locality_prefixes = (
        "Kanke ", "Bariatu ", "Doranda ", "Kokar ", "Piska More ",
        "Upper Bazar ", "Ratu Road ", "Main Road ", "Sujata Chowk ",
        "Church Road ", "Harmu ", "Hinoo ", "Lalpur ", "Morabadi ",
        "Ashok Nagar ", "Kantatoli ", "Argora ", "Kadru ", "Tharpakhna ",
    )
    def clean_seed_name(name: str) -> str:
        cleaned = name.strip()
        for separator in (" – ", " - ", " | "):
            if separator in cleaned:
                cleaned = cleaned.split(separator, 1)[0].strip()
        for prefix in locality_prefixes:
            if cleaned.startswith(prefix):
                cleaned = cleaned[len(prefix):].strip()
                break
        return cleaned

    for p_data in INITIAL_RANCHI_PRODUCTS:
        existing_prod = (
            db.query(Product).filter(Product.product_code == p_data["product_code"]).first()
        )
        if existing_prod:
            existing_prod.title_en = clean_seed_name(existing_prod.title_en)
            category_lower = existing_prod.category.lower()
            if "fruit" in category_lower or "vegetable" in category_lower:
                if existing_prod.published_at is None:
                    existing_prod.published_at = datetime.now(timezone.utc)
                if existing_prod.expires_at is None:
                    existing_prod.expires_at = existing_prod.published_at + timedelta(hours=24)
            seeded_products.append(existing_prod)
            continue

        biz = seller_map[p_data["seller_code"]]
        is_food = p_data["category"] in FOOD_CATEGORIES
        exp_date = (
            today + timedelta(days=p_data["days_to_expiry"])
            if p_data.get("days_to_expiry")
            else None
        )
        best_before = (
            today + timedelta(days=max(1, p_data["days_to_expiry"] - 1))
            if is_food and p_data.get("days_to_expiry")
            else None
        )
        published_at = datetime.now(timezone.utc)
        expires_at = (
            published_at + timedelta(hours=24)
            if "fruit" in p_data["category"].lower() or "vegetable" in p_data["category"].lower()
            else None
        )

        product = Product(
            product_code=p_data["product_code"],
            business_id=biz.id,
            seller_user_id=biz.user_id,
            title_en=clean_seed_name(p_data["title_en"]),
            title_hi=p_data["title_hi"],
            description=p_data["description"],
            category=p_data["category"],
            locality=p_data["locality"],
            image_url=p_data["image_url"],
            backup_image_url=p_data["backup_image_url"],
            unit_mode=p_data["unit_mode"],
            unit_type=p_data["unit_type"],
            unit_quantity=p_data["unit_quantity"],
            condition_grade=p_data["condition_grade"],
            inventory_age=p_data["inventory_age"],
            product_age_note=p_data.get("product_age_note"),
            is_food=is_food,
            expiry_date=exp_date,
            best_before_date=best_before,
            storage_requirements=p_data.get("storage_requirements"),
            fulfillment_types=["Self-Pickup", "Local Delivery"],
            status="active",
            approved=True,
            is_individual_seller=False,
            seller_name_snapshot=biz.shop_name,
            seller_address_snapshot=biz.pickup_address,
            seller_phone_snapshot=biz.contact_phone,
            listed_at=p_data["listed_at"],
            published_at=published_at,
            expires_at=expires_at,
        )
        db.add(product)
        db.flush()

        db.add(
            Inventory(
                product_id=product.id,
                available_quantity=p_data["stock_count"],
                reserved_quantity=0,
                sold_quantity=0,
            )
        )

        ai_out = calculate_smart_price(
            SmartPriceInput(
                original_price=p_data["mrp"],
                min_price=p_data["min_floor"],
                max_ceiling=p_data["max_ceiling"],
                purchase_cost=p_data["purchase_cost"],
                category=p_data["category"],
                stock_age=p_data["inventory_age"],
                condition=p_data["condition_grade"],
                expiry_date=exp_date,
            )
        )

        db.add(
            Pricing(
                product_id=product.id,
                mrp=p_data["mrp"],
                purchase_cost=p_data["purchase_cost"],
                selling_price=p_data["selling_price"],
                min_floor_price=p_data["min_floor"],
                max_ceiling_price=p_data["max_ceiling"],
                discount_percent=calculate_discount_percent(
                    p_data["selling_price"], p_data["mrp"]
                ),
                ai_recommended_price=ai_out.suggested_price,
                ai_recommended_discount=ai_out.recommended_discount_percent,
                ai_explanation=ai_out.explanation_en,
            )
        )
        seeded_products.append(product)

    db.commit()

    # 5. Seed 2 clearly labelled synthetic demo orders if no orders exist
    if db.query(Order).count() == 0 and seeded_products:
        now_ms = int(time.time() * 1000)
        p1 = seeded_products[0]
        p2 = seeded_products[3] if len(seeded_products) > 3 else seeded_products[0]

        order_completed = Order(
            order_code="RSX-101",
            buyer_user_id=demo_buyer.id,
            business_id=p1.business_id,
            seller_user_id=p1.seller_user_id,
            seller_code=p1.business.seller_code if p1.business else "",
            seller_name=p1.seller_name_snapshot,
            fulfillment_mode="Self-Pickup",
            payment_method="Cash on Pickup",
            delivery_fee=0,
            subtotal=470,
            total_amount=470,
            buyer_name=demo_buyer.full_name,
            buyer_phone="+91 9835100001",
            delivery_locality="Lalpur",
            delivery_address=p1.seller_address_snapshot,
            status="Completed",
            placed_at=now_ms - 86400 * 1000,
            completed_at=now_ms - 43200 * 1000,
        )
        db.add(order_completed)
        db.flush()
        db.add(
            OrderItem(
                order_id=order_completed.id,
                product_id=p1.id,
                product_code=p1.product_code,
                title_en=p1.title_en,
                title_hi=p1.title_hi,
                image_url=p1.image_url,
                locality=p1.locality,
                unit_price=p1.pricing.selling_price,
                mrp=p1.pricing.mrp,
                quantity=2,
                unit_type=p1.unit_type,
                unit_quantity=p1.unit_quantity,
                seller_code=p1.business.seller_code if p1.business else "",
                seller_name=p1.seller_name_snapshot,
                seller_locality_address=p1.seller_address_snapshot,
                seller_phone=p1.seller_phone_snapshot,
            )
        )
        if p1.inventory:
            p1.inventory.sold_quantity += 2

        order_pending = Order(
            order_code="RSX-102",
            buyer_user_id=demo_buyer.id,
            business_id=p2.business_id,
            seller_user_id=p2.seller_user_id,
            seller_code=p2.business.seller_code if p2.business else "",
            seller_name=p2.seller_name_snapshot,
            fulfillment_mode="Local Delivery",
            payment_method="Simulated Checkout",
            delivery_fee=30,
            subtotal=695,
            total_amount=725,
            buyer_name=demo_buyer.full_name,
            buyer_phone="+91 9835100001",
            delivery_locality="Lalpur",
            delivery_address="Circular Road, Lalpur, Ranchi",
            status="Pending",
            placed_at=now_ms - 1800 * 1000,
        )
        db.add(order_pending)
        db.flush()
        db.add(
            OrderItem(
                order_id=order_pending.id,
                product_id=p2.id,
                product_code=p2.product_code,
                title_en=p2.title_en,
                title_hi=p2.title_hi,
                image_url=p2.image_url,
                locality=p2.locality,
                unit_price=p2.pricing.selling_price,
                mrp=p2.pricing.mrp,
                quantity=1,
                unit_type=p2.unit_type,
                unit_quantity=p2.unit_quantity,
                seller_code=p2.business.seller_code if p2.business else "",
                seller_name=p2.seller_name_snapshot,
                seller_locality_address=p2.seller_address_snapshot,
                seller_phone=p2.seller_phone_snapshot,
            )
        )

        # Sample review for first seller
        if p1.business_id:
            db.add(
                Review(
                    business_id=p1.business_id,
                    buyer_user_id=demo_buyer.id,
                    order_id=order_completed.id,
                    rating=5,
                    comment="Fresh cauliflower & peas crate packed neatly for pickup at Kanke Road.",
                )
            )
        db.commit()

    if compute_matches:
        for prod in seeded_products[:6]:
            if not prod.matches:
                compute_and_store_matches_for_product(db, prod, limit=5)

