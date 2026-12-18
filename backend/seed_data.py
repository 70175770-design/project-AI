import random
from datetime import datetime, timedelta
from database import SessionLocal, engine, Base
import models
import auth

def seed_database():
    print("Creating all tables in SQLite database...")
    Base.metadata.create_all(bind=engine)

    db = SessionLocal()

    # Check if data already seeded
    if db.query(models.User).first():
        print("Database already contains data. Skipping initial seeding.")
        db.close()
        return

    print("Seeding initial users and roles...")
    users = [
        models.User(
            username="admin",
            email="admin@autostock.ai",
            hashed_password=auth.hash_password("admin123"),
            full_name="Alex Vance (Admin)",
            role="admin",
            is_active=True
        ),
        models.User(
            username="manager",
            email="manager@autostock.ai",
            hashed_password=auth.hash_password("manager123"),
            full_name="Marcus Reed (Store Manager)",
            role="manager",
            is_active=True
        ),
        models.User(
            username="staff",
            email="staff@autostock.ai",
            hashed_password=auth.hash_password("staff123"),
            full_name="Elena Gomez (POS Staff)",
            role="staff",
            is_active=True
        ),
    ]
    db.add_all(users)
    db.commit()

    print("Seeding 5-level automotive categories & subcategories...")
    categories_data = [
        (1, "Small Accessories", [
            "Seat Covers", "Floor Mats", "Phone Holders", "USB Chargers",
            "Car Perfumes", "Microfiber Cloths", "Steering Covers", "Dashboard Accessories"
        ]),
        (2, "Medium Accessories", [
            "LED Lights", "Fog Lights", "Horns", "Speakers",
            "Amplifiers", "Wipers", "Car Alarms", "Door Visors"
        ]),
        (3, "Mechanical Parts", [
            "Brake Pads", "Brake Discs", "Spark Plugs", "Oil Filters",
            "Air Filters", "Fuel Pumps", "Shock Absorbers", "Radiators", "Belts", "Water Pumps"
        ]),
        (4, "Major Automotive Parts", [
            "Engine Assembly", "Gearbox", "Alternator", "Starter Motor",
            "Steering Rack", "Suspension Assembly", "Bumpers", "Doors", "Bonnet"
        ]),
        (5, "Premium Accessories", [
            "Android Multimedia Systems", "GPS Trackers", "360 Degree Cameras",
            "Alloy Wheels", "Turbochargers", "Performance Exhausts", "Advanced LED Systems"
        ]),
    ]

    cat_map = {}
    subcat_map = {}
    for level, cat_name, subcats in categories_data:
        c = models.Category(name=cat_name, level=level, description=f"Level {level} automotive components and accessories")
        db.add(c)
        db.flush()
        cat_map[cat_name] = c.id
        for s_name in subcats:
            sub = models.Subcategory(category_id=c.id, name=s_name, description=f"{s_name} in {cat_name}")
            db.add(sub)
            db.flush()
            subcat_map[s_name] = sub.id

    print("Seeding automotive brands...")
    brands_data = [
        ("Brembo", "Italy", "High-performance braking systems"),
        ("Bosch", "Germany", "World-leading automotive electrical & mechanical parts"),
        ("Denso", "Japan", "OE automotive components, sensors, and spark plugs"),
        ("Mobil 1", "USA", "Synthetic motor oils and performance filters"),
        ("Philips", "Netherlands", "Premium automotive lighting & LED solutions"),
        ("Pioneer", "Japan", "In-car entertainment, navigation, and audio systems"),
        ("NGK", "Japan", "Specialist spark plugs and ignition leads"),
        ("Monroe", "USA", "Ride control, shock absorbers and suspension systems"),
        ("K&N", "USA", "High-flow air filters and performance intake systems"),
        ("Garrett", "USA", "Advanced turbocharger and boost technology"),
        ("Michelin", "France", "High performance tires and rubber components"),
        ("Sparco", "Italy", "Racing seat covers, steering accessories and apparel")
    ]
    brand_map = {}
    for b_name, country, desc in brands_data:
        b = models.Brand(name=b_name, country=country, description=desc)
        db.add(b)
        db.flush()
        brand_map[b_name] = b.id

    print("Seeding verified vehicle models...")
    vehicles_data = [
        ("Toyota", "Corolla", 2020, "1.8L Dual VVT-i", "Petrol", "Automatic"),
        ("Toyota", "Corolla", 2022, "1.8L Hybrid Synergy", "Hybrid", "CVT"),
        ("Toyota", "Camry", 2021, "2.5L Dynamic Force", "Petrol", "Automatic"),
        ("Honda", "Civic", 2021, "1.5L VTEC Turbo", "Petrol", "CVT"),
        ("Honda", "CR-V", 2022, "1.5L Turbo Earth Dreams", "Petrol", "CVT"),
        ("Suzuki", "Swift", 2021, "1.2L DualJet", "Petrol", "Manual"),
        ("Hyundai", "Elantra", 2021, "2.0L Smartstream", "Petrol", "Automatic"),
        ("Kia", "Sportage", 2022, "2.0L CRDi Turbo", "Diesel", "Automatic"),
        ("Nissan", "Altima", 2020, "2.5L DOHC", "Petrol", "CVT"),
        ("BMW", "3 Series 330i", 2021, "2.0L TwinPower Turbo", "Petrol", "Automatic"),
        ("Mercedes-Benz", "C-Class C300", 2021, "2.0L Turbo Mild Hybrid", "Petrol", "Automatic"),
        ("Audi", "A4 40 TFSI", 2021, "2.0L Turbocharged", "Petrol", "Dual-Clutch")
    ]
    vehicle_records = []
    for brand, model, year, eng_cap, eng_type, trans in vehicles_data:
        v = models.Vehicle(
            brand=brand,
            model=model,
            manufacturing_year=year,
            engine_capacity=eng_cap,
            engine_type=eng_type,
            transmission=trans
        )
        db.add(v)
        db.flush()
        vehicle_records.append(v)

    print("Seeding suppliers...")
    suppliers_data = [
        ("Brembo Official Dist.", "Brembo SpA North America", "+1-800-555-0191", "orders@brembo-supply.com", "Detroit, MI", "Mechanical Parts, Brake Systems", "Net 30", 4.9),
        ("Bosch Auto Parts", "Robert Bosch LLC", "+1-800-555-0142", "b2b@bosch-auto.com", "Farmington Hills, MI", "Mechanical Parts, Major Parts", "Net 45", 4.8),
        ("Denso Aftermarket", "Denso International Corp", "+1-800-555-0188", "aftermarket@denso.com", "Southfield, MI", "Mechanical Parts, Spark Plugs", "Net 30", 4.9),
        ("Mobil 1 Lubricants & Filters", "ExxonMobil Dist. Hub", "+1-800-555-0112", "distribution@mobil1.com", "Houston, TX", "Mechanical Parts, Oil Filters", "Net 15", 4.7),
        ("Philips Automotive Lighting", "Lumileds Automotive", "+1-800-555-0177", "lighting@philipsauto.com", "San Jose, CA", "Medium Accessories, LED Lights", "Net 30", 4.8),
        ("Pioneer Electronics", "Pioneer Auto Solutions", "+1-800-555-0133", "dealer@pioneer-auto.com", "Long Beach, CA", "Premium Accessories, Multimedia", "Net 30", 4.6),
        ("Garrett Boost Systems", "Garrett Motion Inc", "+1-800-555-0155", "aftermarket@garrettmotion.com", "Torrance, CA", "Premium Accessories, Turbochargers", "Net 30", 4.9)
    ]
    supplier_records = []
    for name, comp, phone, email, addr, cats, terms, rating in suppliers_data:
        s = models.Supplier(
            name=name, company=comp, phone=phone, email=email,
            address=addr, supplied_categories=cats, payment_terms=terms, rating=rating
        )
        db.add(s)
        db.flush()
        supplier_records.append(s)

    print("Seeding customers...")
    customers_data = [
        ("David Miller", "+1-555-0123", "david.miller@gmail.com", "142 Elm St, Dallas, TX", 0.0),
        ("Sarah Jenkins", "+1-555-0144", "s.jenkins@outlook.com", "882 Pine Ave, Austin, TX", 45.0),
        ("Apex Performance Garage", "+1-555-0199", "service@apexgarage.com", "300 Industrial Blvd, Houston, TX", 250.0),
        ("Robert Chen", "+1-555-0165", "rchen.tech@gmail.com", "55 Sunset Blvd, Dallas, TX", 0.0),
        ("Emily Watson", "+1-555-0178", "emily.w@yahoo.com", "91 Oak Ridge Rd, Fort Worth, TX", 0.0)
    ]
    customer_records = []
    for name, phone, email, addr, balance in customers_data:
        c = models.Customer(name=name, phone=phone, email=email, address=addr, outstanding_balance=balance)
        db.add(c)
        db.flush()
        customer_records.append(c)

    print("Seeding rich automotive product inventory...")
    products_seed = [
        # Level 3: Mechanical Parts
        {
            "name": "Brembo Ceramic Premium Front Brake Pads",
            "cat": "Mechanical Parts", "subcat": "Brake Pads", "brand": "Brembo",
            "part": "P83-145N", "oem": "04465-02220",
            "cost": 38.00, "price": 74.99, "stock": 42, "min": 10, "max": 100,
            "supplier": supplier_records[0].id, "loc": "A1-S2-B1", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456001",
            "img": "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&q=80",
            "desc": "Low-dust, noise-free ceramic formulation engineered specifically for Japanese sedans.",
            "compat_vehicles": [0, 1, 2, 3] # Corolla, Camry, Civic
        },
        {
            "name": "Brembo UV Coated Vented Front Brake Discs (Pair)",
            "cat": "Mechanical Parts", "subcat": "Brake Discs", "brand": "Brembo",
            "part": "09.A532.11", "oem": "43512-02250",
            "cost": 72.00, "price": 139.50, "stock": 18, "min": 6, "max": 50,
            "supplier": supplier_records[0].id, "loc": "A1-S2-B4", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456002",
            "img": "https://images.unsplash.com/photo-1600790142055-619df03207e6?w=500&q=80",
            "desc": "Anti-corrosion UV coated discs providing optimal thermal heat dissipation.",
            "compat_vehicles": [0, 1, 2]
        },
        {
            "name": "Denso Iridium Power Spark Plugs (Set of 4)",
            "cat": "Mechanical Parts", "subcat": "Spark Plugs", "brand": "Denso",
            "part": "IK20TT-4PK", "oem": "90919-01253",
            "cost": 22.00, "price": 49.99, "stock": 65, "min": 15, "max": 150,
            "supplier": supplier_records[2].id, "loc": "A2-S1-B2", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456003",
            "img": "https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=500&q=80",
            "desc": "0.4mm ultra-fine iridium center electrode ensuring superior ignition and combustion efficiency.",
            "compat_vehicles": [0, 1, 3, 5, 6] # Corolla, Civic, Swift, Elantra
        },
        {
            "name": "Mobil 1 Extended Performance Synthetic Oil Filter",
            "cat": "Mechanical Parts", "subcat": "Oil Filters", "brand": "Mobil 1",
            "part": "M1-110A", "oem": "15400-PLM-A02",
            "cost": 6.50, "price": 15.99, "stock": 88, "min": 20, "max": 200,
            "supplier": supplier_records[3].id, "loc": "A2-S3-B1", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456004",
            "img": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&q=80",
            "desc": "Synthetic fiber media offering 99%+ efficiency up to 20,000 miles of engine protection.",
            "compat_vehicles": [0, 1, 2, 3, 4, 8] # Corolla, Civic, CR-V, Altima
        },
        {
            "name": "K&N High-Flow Washable Engine Air Filter",
            "cat": "Mechanical Parts", "subcat": "Air Filters", "brand": "K&N",
            "part": "33-2360", "oem": "17801-21050",
            "cost": 32.00, "price": 64.99, "stock": 25, "min": 8, "max": 60,
            "supplier": supplier_records[1].id, "loc": "A2-S4-B2", "warranty": "Lifetime",
            "cond": "New", "barcode": "789123456005",
            "img": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&q=80",
            "desc": "Reusable oiled cotton gauze designed to increase horsepower and acceleration.",
            "compat_vehicles": [0, 1, 2] # Corolla, Camry
        },
        {
            "name": "Bosch QuietCast Heavy Duty Brake Pads (Rear)",
            "cat": "Mechanical Parts", "subcat": "Brake Pads", "brand": "Bosch",
            "part": "BC1354", "oem": "04466-02291",
            "cost": 29.00, "price": 58.50, "stock": 34, "min": 8, "max": 80,
            "supplier": supplier_records[1].id, "loc": "A1-S2-B2", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456006",
            "img": "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&q=80",
            "desc": "OE-style multi-layer rubber core shim for silent braking and thermal stability.",
            "compat_vehicles": [0, 1, 6, 7]
        },
        {
            "name": "Monroe Quick-Strut Front Suspension Assembly",
            "cat": "Mechanical Parts", "subcat": "Shock Absorbers", "brand": "Monroe",
            "part": "172584", "oem": "48510-80543",
            "cost": 95.00, "price": 189.99, "stock": 8, "min": 4, "max": 25,
            "supplier": supplier_records[1].id, "loc": "A3-S1-B1", "warranty": "36 Months",
            "cond": "New", "barcode": "789123456007",
            "img": "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&q=80",
            "desc": "Pre-assembled suspension strut featuring upper mount, spring seat, coil spring and boot.",
            "compat_vehicles": [0, 1, 2]
        },
        {
            "name": "Bosch High Flow Electric In-Tank Fuel Pump",
            "cat": "Mechanical Parts", "subcat": "Fuel Pumps", "brand": "Bosch",
            "part": "69544", "oem": "23220-0P020",
            "cost": 65.00, "price": 129.00, "stock": 14, "min": 5, "max": 30,
            "supplier": supplier_records[1].id, "loc": "A3-S2-B3", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456008",
            "img": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&q=80",
            "desc": "Turbine pump design minimizes pulsation and noise while providing steady fuel flow.",
            "compat_vehicles": [0, 2, 8]
        },

        # Level 2: Medium Accessories
        {
            "name": "Philips Ultinon Pro9000 LED Headlight Bulbs (H11)",
            "cat": "Medium Accessories", "subcat": "LED Lights", "brand": "Philips",
            "part": "11362U90CWX2", "oem": "PH-H11-PRO9K",
            "cost": 55.00, "price": 119.99, "stock": 48, "min": 10, "max": 100,
            "supplier": supplier_records[4].id, "loc": "B1-S1-B1", "warranty": "36 Months",
            "cond": "New", "barcode": "789123456009",
            "img": "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=500&q=80",
            "desc": "Up to +250% brighter automotive LED headlights with AirBoost thermal management.",
            "compat_vehicles": [0, 1, 2, 3, 4, 6, 7, 8]
        },
        {
            "name": "Bosch ClearAdvantage All-Weather Wiper Blades (26\"+16\")",
            "cat": "Medium Accessories", "subcat": "Wipers", "brand": "Bosch",
            "part": "26CA-16CA-SET", "oem": "85212-02230",
            "cost": 14.00, "price": 32.99, "stock": 70, "min": 15, "max": 120,
            "supplier": supplier_records[1].id, "loc": "B1-S2-B3", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456010",
            "img": "https://images.unsplash.com/photo-1511919884226-fd3cad34687c?w=500&q=80",
            "desc": "Aerodynamic beam blade technology delivering uniform wiping in heavy rain and snow.",
            "compat_vehicles": [0, 1, 3, 5, 6]
        },
        {
            "name": "Denso Dual High-Tone Snail Waterproof Horn Kit",
            "cat": "Medium Accessories", "subcat": "Horns", "brand": "Denso",
            "part": "JK272000-6900", "oem": "DEN-HORN-2WAY",
            "cost": 16.00, "price": 38.00, "stock": 31, "min": 8, "max": 60,
            "supplier": supplier_records[2].id, "loc": "B2-S1-B2", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456011",
            "img": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&q=80",
            "desc": "Crisp 110dB twin-tone acoustic horn with weatherproof diaphragm.",
            "compat_vehicles": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] # Universal
        },
        {
            "name": "Pioneer TS-G6930F 400W 6x9\" 3-Way Coaxial Speakers",
            "cat": "Medium Accessories", "subcat": "Speakers", "brand": "Pioneer",
            "part": "TS-G6930F", "oem": "PIO-SPK-6930",
            "cost": 34.00, "price": 69.99, "stock": 22, "min": 6, "max": 40,
            "supplier": supplier_records[5].id, "loc": "B2-S3-B1", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456012",
            "img": "https://images.unsplash.com/photo-1545454675-3531b543be5d?w=500&q=80",
            "desc": "IMPP composite cone woofer delivering punchy bass and crystal clear high frequencies.",
            "compat_vehicles": [0, 1, 2, 3, 6, 8]
        },

        # Level 1: Small Accessories
        {
            "name": "Sparco Ergonomic Breathable Leatherette Seat Cover Set",
            "cat": "Small Accessories", "subcat": "Seat Covers", "brand": "Sparco",
            "part": "SPC-1019BK", "oem": "SP-SEAT-UNI",
            "cost": 42.00, "price": 89.99, "stock": 19, "min": 5, "max": 40,
            "supplier": supplier_records[4].id, "loc": "C1-S1-B1", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456013",
            "img": "https://images.unsplash.com/photo-1563720223185-11003d516935?w=500&q=80",
            "desc": "Sport contour bucket design with side-airbag compliance and breathable perforated panels.",
            "compat_vehicles": [0, 1, 2, 3, 4, 5, 6, 7, 8] # Universal fit
        },
        {
            "name": "WeatherShield Heavy-Duty All-Weather 3D Floor Mats",
            "cat": "Small Accessories", "subcat": "Floor Mats", "brand": "3M",
            "part": "3M-FM-TC20", "oem": "PT908-02200-02",
            "cost": 28.00, "price": 64.99, "stock": 28, "min": 8, "max": 50,
            "supplier": supplier_records[4].id, "loc": "C1-S2-B2", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456014",
            "img": "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=500&q=80",
            "desc": "Laser-measured deep lip floor liners guarding against mud, water, and snow.",
            "compat_vehicles": [0, 1] # Corolla specific
        },
        {
            "name": "MagLock Fast Qi Wireless Car Charger & Auto Phone Mount",
            "cat": "Small Accessories", "subcat": "Phone Holders", "brand": "Bosch",
            "part": "ML-QI15W", "oem": "MAG-MOUNT-15W",
            "cost": 12.00, "price": 29.99, "stock": 52, "min": 15, "max": 100,
            "supplier": supplier_records[1].id, "loc": "C2-S1-B3", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456015",
            "img": "https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?w=500&q=80",
            "desc": "15W fast wireless charging vent mount with automatic motorized clamping sensor.",
            "compat_vehicles": [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
        },

        # Level 5: Premium Accessories
        {
            "name": "Pioneer DMH-WT7600NEX 9\" Floating Touchscreen Apple CarPlay/Android Auto",
            "cat": "Premium Accessories", "subcat": "Android Multimedia Systems", "brand": "Pioneer",
            "part": "DMH-WT7600NEX", "oem": "PIO-NAV-7600",
            "cost": 490.00, "price": 849.99, "stock": 7, "min": 3, "max": 20,
            "supplier": supplier_records[5].id, "loc": "D1-S1-B1", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456016",
            "img": "https://images.unsplash.com/photo-1558981803-3e1502434771?w=500&q=80",
            "desc": "9-inch capacitive HD display with wireless Apple CarPlay, Android Auto, and built-in DSP.",
            "compat_vehicles": [0, 1, 2, 3, 4, 6, 8]
        },
        {
            "name": "Garrett PowerMax GT2860RS Ball Bearing Turbocharger",
            "cat": "Premium Accessories", "subcat": "Turbochargers", "brand": "Garrett",
            "part": "836023-5001S", "oem": "GAR-GT28RS",
            "cost": 680.00, "price": 1150.00, "stock": 3, "min": 2, "max": 10,
            "supplier": supplier_records[6].id, "loc": "D2-S1-B1", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456017",
            "img": "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&q=80",
            "desc": "Dual ceramic ball bearing turbo delivering rapid spool up and up to 360 horsepower capability.",
            "compat_vehicles": [3, 9, 11] # Civic Turbo, BMW 330i, Audi A4
        },
        {
            "name": "OmniVision 360-Degree 3D Bird-Eye Parking Camera Kit",
            "cat": "Premium Accessories", "subcat": "360 Degree Cameras", "brand": "Philips",
            "part": "OV-360HD-4CAM", "oem": "CAM-360-AVM",
            "cost": 140.00, "price": 289.99, "stock": 11, "min": 4, "max": 25,
            "supplier": supplier_records[4].id, "loc": "D1-S2-B2", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456018",
            "img": "https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=500&q=80",
            "desc": "4-camera ultra-wide 1080P HD system with seamless image stitching and trajectory dynamic guides.",
            "compat_vehicles": [0, 1, 2, 3, 4, 6, 7, 8, 9, 10]
        },

        # Level 4: Major Automotive Parts
        {
            "name": "Denso 100A High-Output Remanufactured Alternator",
            "cat": "Major Automotive Parts", "subcat": "Alternator", "brand": "Denso",
            "part": "210-0658", "oem": "27060-0T040",
            "cost": 115.00, "price": 225.00, "stock": 6, "min": 3, "max": 15,
            "supplier": supplier_records[2].id, "loc": "E1-S1-B2", "warranty": "24 Months",
            "cond": "Refurbished", "barcode": "789123456019",
            "img": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&q=80",
            "desc": "Fully remanufactured and computer-tested rotor and stator guaranteeing stable 14.4V charging output.",
            "compat_vehicles": [0, 1] # Corolla
        },
        {
            "name": "Bosch Heavy Duty Starter Motor 1.4kW",
            "cat": "Major Automotive Parts", "subcat": "Starter Motor", "brand": "Bosch",
            "part": "SR3266N", "oem": "31200-R40-A01",
            "cost": 98.00, "price": 195.00, "stock": 5, "min": 3, "max": 15,
            "supplier": supplier_records[1].id, "loc": "E1-S2-B1", "warranty": "24 Months",
            "cond": "New", "barcode": "789123456020",
            "img": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&q=80",
            "desc": "High torque reduction gear starter delivering reliable cold weather engine crank.",
            "compat_vehicles": [3, 4] # Civic, CR-V
        },
        {
            "name": "Toyota OEM 1.8L 2ZR-FE Engine Long Block Assembly",
            "cat": "Major Automotive Parts", "subcat": "Engine Assembly", "brand": "Denso",
            "part": "ENG-2ZR-FE-OEM", "oem": "19000-0T130",
            "cost": 1450.00, "price": 2499.00, "stock": 2, "min": 1, "max": 5,
            "supplier": supplier_records[2].id, "loc": "E3-S1-B1", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456021",
            "img": "https://images.unsplash.com/photo-1486006920555-c77dce18193b?w=500&q=80",
            "desc": "Complete OEM long block assembly including cylinder block, heads, valves, and camshafts.",
            "compat_vehicles": [0, 1]
        },

        # A couple of low-stock and out-of-stock items for immediate alert testing
        {
            "name": "Brembo Racing Dot 4 High-Performance Brake Fluid (1L)",
            "cat": "Mechanical Parts", "subcat": "Brake Discs", "brand": "Brembo",
            "part": "04.0759.10", "oem": "BRE-BF-DOT4",
            "cost": 9.50, "price": 21.99, "stock": 2, "min": 10, "max": 50, # LOW STOCK
            "supplier": supplier_records[0].id, "loc": "A1-S1-B1", "warranty": "6 Months",
            "cond": "New", "barcode": "789123456022",
            "img": "https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=500&q=80",
            "desc": "Dry boiling point 260°C preventing vapor lock in extreme braking conditions.",
            "compat_vehicles": [0, 1, 2, 3, 4, 9, 10]
        },
        {
            "name": "Garrett Electronic Wastegate Actuator Sensor",
            "cat": "Premium Accessories", "subcat": "Turbochargers", "brand": "Garrett",
            "part": "GAR-EWA-902", "oem": "06K-145-614D",
            "cost": 85.00, "price": 175.00, "stock": 0, "min": 4, "max": 15, # OUT OF STOCK
            "supplier": supplier_records[6].id, "loc": "D2-S2-B3", "warranty": "12 Months",
            "cond": "New", "barcode": "789123456023",
            "img": "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=500&q=80",
            "desc": "Precision stepper motor actuator controlling turbocharger wastegate boost flap.",
            "compat_vehicles": [3, 9, 11]
        }
    ]

    product_records = []
    for p_info in products_seed:
        cat_id = cat_map[p_info["cat"]]
        subcat_id = subcat_map.get(p_info["subcat"])
        brand_id = brand_map.get(p_info["brand"])

        p = models.Product(
            product_name=p_info["name"],
            category_id=cat_id,
            subcategory_id=subcat_id,
            brand_id=brand_id,
            part_number=p_info["part"],
            oem_number=p_info["oem"],
            purchase_price=p_info["cost"],
            selling_price=p_info["price"],
            available_quantity=p_info["stock"],
            minimum_stock=p_info["min"],
            maximum_stock=p_info["max"],
            supplier_id=p_info["supplier"],
            warehouse_location=p_info["loc"],
            warranty=p_info["warranty"],
            product_condition=p_info["cond"],
            expiry_date=datetime.utcnow() + timedelta(days=730) if "Fluid" in p_info["name"] else None,
            barcode=p_info["barcode"],
            product_image=p_info["img"],
            description=p_info["desc"]
        )
        db.add(p)
        db.flush()
        product_records.append(p)

        # Initial stock movement
        mov = models.StockMovement(
            product_id=p.id,
            movement_type="STOCK_IN",
            quantity=p.available_quantity,
            previous_quantity=0,
            new_quantity=p.available_quantity,
            reason="Initial stock audit",
            reference_id=f"INIT-{p.id}"
        )
        db.add(mov)

        # Compatibility links
        for v_idx in p_info.get("compat_vehicles", []):
            if v_idx < len(vehicle_records):
                compat = models.ProductCompatibility(
                    product_id=p.id,
                    vehicle_id=vehicle_records[v_idx].id,
                    notes="Verified direct OEM fitment"
                )
                db.add(compat)

    print("Generating 90 days of realistic sales history for Scikit-learn AI training...")
    # Seed 90 days of synthetic transactions with realistic trends
    start_date = datetime.utcnow() - timedelta(days=90)
    payment_methods = ["Cash", "Card", "Card", "Bank Transfer"]

    # Weight products: fast moving (index 0, 2, 3, 8, 9), medium (4, 5, 11, 13), slow (15, 16, 17, 19, 20)
    fast_indices = [0, 2, 3, 8, 9]
    medium_indices = [1, 4, 5, 10, 11, 12, 13, 14]
    slow_indices = [6, 7, 15, 16, 17, 18, 19, 20, 21]

    random.seed(42)

    for day_offset in range(90):
        current_day = start_date + timedelta(days=day_offset)
        # Weekday vs weekend slight variation
        num_sales_today = random.randint(2, 6) if current_day.weekday() < 5 else random.randint(4, 8)

        for _ in range(num_sales_today):
            # Select 1 to 3 items per transaction
            cust = random.choice(customer_records + [None, None]) # 40% walk-in
            num_items = random.choices([1, 2, 3], weights=[0.6, 0.3, 0.1])[0]

            chosen_prods = []
            for _ in range(num_items):
                # Pick product biased by speed
                roll = random.random()
                if roll < 0.60:
                    p_idx = random.choice(fast_indices)
                elif roll < 0.88:
                    p_idx = random.choice(medium_indices)
                else:
                    p_idx = random.choice(slow_indices)
                chosen_prods.append(product_records[p_idx])

            inv_no = f"INV-{current_day.strftime('%Y%m%d')}-{random.randint(1000, 9999)}"
            sale_subtotal = 0.0

            sale_time = current_day + timedelta(hours=random.randint(9, 18), minutes=random.randint(0, 59))
            sale_record = models.Sale(
                invoice_number=inv_no,
                customer_id=cust.id if cust else None,
                user_id=users[2].id,
                subtotal=0.0,
                discount_amount=0.0,
                tax_amount=0.0,
                total_amount=0.0,
                payment_method=random.choice(payment_methods),
                notes="Standard POS counter sale",
                created_at=sale_time
            )
            db.add(sale_record)
            db.flush()

            for prod in chosen_prods:
                qty = random.randint(1, 3) if prod in [product_records[i] for i in fast_indices] else 1
                line_total = qty * prod.selling_price
                sale_subtotal += line_total

                sale_item = models.SaleItem(
                    sale_id=sale_record.id,
                    product_id=prod.id,
                    quantity=qty,
                    unit_price=prod.selling_price,
                    cost_price=prod.purchase_price,
                    total_price=line_total
                )
                db.add(sale_item)

            sale_record.subtotal = sale_subtotal
            tax = round(sale_subtotal * 0.05, 2)  # 5% tax
            sale_record.tax_amount = tax
            sale_record.total_amount = round(sale_subtotal + tax, 2)

    print("Generating purchase orders...")
    po_records = [
        models.PurchaseOrder(
            po_number="PO-20261101-BRM01",
            supplier_id=supplier_records[0].id,
            user_id=users[1].id,
            status="RECEIVED",
            total_amount=1520.00,
            notes="Bi-weekly brake pads and fluid restock",
            created_at=datetime.utcnow() - timedelta(days=20),
            received_at=datetime.utcnow() - timedelta(days=15)
        ),
        models.PurchaseOrder(
            po_number="PO-20261110-DEN02",
            supplier_id=supplier_records[2].id,
            user_id=users[1].id,
            status="RECEIVED",
            total_amount=1100.00,
            notes="Denso Iridium spark plugs & sensors order",
            created_at=datetime.utcnow() - timedelta(days=11),
            received_at=datetime.utcnow() - timedelta(days=8)
        ),
        models.PurchaseOrder(
            po_number="PO-20261118-PHL03",
            supplier_id=supplier_records[4].id,
            user_id=users[1].id,
            status="ORDERED",
            total_amount=2200.00,
            notes="Ultinon Pro9000 LED shipment in transit",
            created_at=datetime.utcnow() - timedelta(days=3),
            received_at=None
        )
    ]
    db.add_all(po_records)
    db.flush()

    # Add PO items
    db.add(models.PurchaseOrderItem(
        po_id=po_records[0].id,
        product_id=product_records[0].id,
        quantity_ordered=40,
        quantity_received=40,
        unit_cost=38.00,
        total_cost=1520.00
    ))
    db.add(models.PurchaseOrderItem(
        po_id=po_records[1].id,
        product_id=product_records[2].id,
        quantity_ordered=50,
        quantity_received=50,
        unit_cost=22.00,
        total_cost=1100.00
    ))
    db.add(models.PurchaseOrderItem(
        po_id=po_records[2].id,
        product_id=product_records[8].id,
        quantity_ordered=40,
        quantity_received=0,
        unit_cost=55.00,
        total_cost=2200.00
    ))

    print("Generating initial notifications...")
    notifications = [
        models.Notification(
            title="Out of Stock Alert",
            message="Garrett Electronic Wastegate Actuator Sensor (GAR-EWA-902) is at 0 units. Immediate restock advised.",
            type="OUT_OF_STOCK",
            severity="danger",
            is_read=False,
            created_at=datetime.utcnow() - timedelta(hours=2)
        ),
        models.Notification(
            title="Low Stock Warning",
            message="Brembo Racing Dot 4 Brake Fluid has dropped to 2 units (threshold is 10 units).",
            type="LOW_STOCK",
            severity="warning",
            is_read=False,
            created_at=datetime.utcnow() - timedelta(hours=5)
        ),
        models.Notification(
            title="AI Demand Forecast Ready",
            message="Scikit-learn model has processed 90 days of transactions. Top recommended reorder: Mobil 1 Filters and Brembo Ceramic Pads.",
            type="RESTOCK_RECOMMENDATION",
            severity="info",
            is_read=False,
            created_at=datetime.utcnow() - timedelta(hours=8)
        ),
        models.Notification(
            title="Purchase Order Placed",
            message="PO-20261118-PHL03 to Philips Automotive Lighting for $2,200 is currently ORDERED / IN TRANSIT.",
            type="PO_STATUS",
            severity="info",
            is_read=True,
            created_at=datetime.utcnow() - timedelta(days=3)
        ),
    ]
    db.add_all(notifications)

    db.commit()
    db.close()
    print("Database seeding completed successfully!")

if __name__ == "__main__":
    seed_database()
