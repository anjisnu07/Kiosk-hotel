"""
Seed script — populates the database with The Crown Pub data.

Usage:
    cd backend
    python seed.py

Safe to re-run: skips creation if pub already exists.
Prints the device token at the end — paste it into the browser console:
    localStorage.setItem('device_token', '<token>')
"""
import secrets
from app import create_app
from app.extensions import db
from app.models.pub import Pub
from app.models.kiosk_device import KioskDevice
from app.models.menu import MenuCategory, MenuItem
from app.models.admin_user import AdminUser

app = create_app()

with app.app_context():
    db.create_all()

    # ------------------------------------------------------------------ #
    # Idempotency — skip if pub already seeded                             #
    # ------------------------------------------------------------------ #
    if Pub.query.filter_by(name='The Crown Pub').first():
        print('Already seeded — nothing to do.')
        kiosk = KioskDevice.query.first()
        if kiosk:
            print(f'Existing device token: {kiosk.device_token}')
        raise SystemExit(0)

    # ------------------------------------------------------------------ #
    # Pub                                                                  #
    # ------------------------------------------------------------------ #
    pub = Pub(
        name        = 'The Crown Pub',
        address     = '12 High Street, Old Town',
        phone       = '+91 98765 43210',
        tax_percent = 18.0,
        currency    = 'INR',
    )
    db.session.add(pub)
    db.session.flush()

    # ------------------------------------------------------------------ #
    # Kiosk device                                                         #
    # ------------------------------------------------------------------ #
    token = secrets.token_hex(32)
    kiosk = KioskDevice(
        pub_id      = pub.id,
        device_name = 'Kiosk 1',
        device_token= token,
        location    = 'Entrance',
    )
    db.session.add(kiosk)
    db.session.flush()

    # ------------------------------------------------------------------ #
    # Categories + Items                                                   #
    # ------------------------------------------------------------------ #
    def add_cat(name, emoji, order):
        cat = MenuCategory(pub_id=pub.id, name=name, emoji=emoji, display_order=order)
        db.session.add(cat)
        db.session.flush()
        return cat

    def add_item(cat, name, desc, price, emoji, available=True, order=0):
        db.session.add(MenuItem(
            pub_id        = pub.id,
            category_id   = cat.id,
            name          = name,
            description   = desc,
            price         = price,
            emoji         = emoji,
            is_available  = available,
            display_order = order,
        ))

    # Beer
    beer = add_cat('Beer', '🍺', 1)
    add_item(beer, 'Kingfisher Strong',   'Chilled 650ml bottle, smooth lager',         200, '🍺', order=1)
    add_item(beer, 'Heineken',            'Premium 500ml import, crisp and refreshing',  280, '🍺', order=2)
    add_item(beer, 'Budweiser',           '650ml bottle — currently out of stock',       220, '🍺', available=False, order=3)
    add_item(beer, 'Corona Extra',        '330ml with a slice of lime',                  300, '🍺', order=4)

    # Whiskey
    whisk = add_cat('Whiskey', '🥃', 2)
    add_item(whisk, 'Royal Stag',         '60ml peg, best served with soda',             180, '🥃', order=1)
    add_item(whisk, "Jack Daniel's",      "60ml peg of Tennessee's finest",              350, '🥃', order=2)
    add_item(whisk, 'Jameson Irish',      '60ml peg, smooth triple-distilled blend',     320, '🥃', order=3)
    add_item(whisk, 'Glenfiddich 12Y',    '30ml, single malt Scotch whisky',             680, '🥃', order=4)

    # Cocktails
    cock = add_cat('Cocktails', '🍹', 3)
    add_item(cock, 'Classic Mojito',       'Fresh mint, lime juice, soda water',         250, '🍹', order=1)
    add_item(cock, 'Long Island Iced Tea', '5 spirits blended with cola, strong mix',    380, '🍹', order=2)
    add_item(cock, 'Cosmopolitan',         'Vodka, triple sec, cranberry, fresh lime',   300, '🍹', order=3)
    add_item(cock, 'Aperol Spritz',        'Aperol, prosecco, soda, orange slice',       420, '🍹', order=4)

    # Wine
    wine = add_cat('Wine', '🍷', 4)
    add_item(wine, 'House Red Wine',       '150ml pour, smooth and full-bodied',         350, '🍷', order=1)
    add_item(wine, 'House White Wine',     '150ml pour, crisp and dry',                  350, '🥂', order=2)
    add_item(wine, 'Prosecco Glass',       '150ml, Italian sparkling wine',              420, '🍾', order=3)

    # Starters
    start = add_cat('Starters', '🥗', 5)
    add_item(start, 'Chicken Wings',       '6 pieces, BBQ glaze, served with blue cheese', 320, '🍗', order=1)
    add_item(start, 'Paneer Tikka',        '6 pieces, chargrilled, mint chutney',          280, '🧀', order=2)
    add_item(start, 'Loaded Nachos',       'Tortilla chips, cheese, jalapeños, salsa',     250, '🫔', order=3)

    # Snacks
    snack = add_cat('Snacks', '🍟', 6)
    add_item(snack, 'French Fries',            'Crispy salted fries with ketchup',             150, '🍟', order=1)
    add_item(snack, 'Masala Peanuts (Test ₹1)', 'Test item — ₹1 only, use to test real UPI',    1,   '🥜', order=2)
    add_item(snack, 'Onion Rings',             'Golden crispy onion rings, aioli dip',         180, '🧅', order=3)

    # ------------------------------------------------------------------ #
    # Admin user                                                           #
    # ------------------------------------------------------------------ #
    admin         = AdminUser(pub_id=pub.id, email='admin@pub.com', role='admin')
    admin.password = 'admin123'   # hashed via the model's setter
    db.session.add(admin)

    db.session.commit()
    print('Seed complete!')
    print(f'  Pub:    {pub.name} ({pub.id})')
    print(f'  Admin:  admin@pub.com / admin123')
    print(f'  Device token: {token}')
    print()
    print('Paste this in the browser console to authenticate the kiosk:')
    print(f"  localStorage.setItem('device_token', '{token}')")
