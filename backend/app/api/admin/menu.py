from flask import request, jsonify, session
from app.extensions import db
from app.models.menu import MenuCategory, MenuItem
from . import admin_bp
from .decorators import require_admin


def _ok(data, status=200):
    return jsonify({"success": True, "data": data}), status

def _err(code, message, status=400):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status

def _pub_id():
    return session['admin_user']['pub_id']


# ---------------------------------------------------------------------------
# Categories
# ---------------------------------------------------------------------------

@admin_bp.route('/menu/categories', methods=['GET'])
@require_admin
def list_categories():
    cats = (MenuCategory.query
            .filter_by(pub_id=_pub_id(), is_active=True)
            .order_by(MenuCategory.display_order)
            .all())
    return _ok([c.to_dict() for c in cats])


@admin_bp.route('/menu/categories', methods=['POST'])
@require_admin
def create_category():
    data = request.get_json(silent=True) or {}
    name = (data.get('name') or '').strip()
    if not name:
        return _err('MISSING_FIELDS', 'Category name is required', 400)

    cat = MenuCategory(
        pub_id        = _pub_id(),
        name          = name,
        emoji         = data.get('emoji', '🍽️'),
        display_order = int(data.get('display_order', 0)),
    )
    db.session.add(cat)
    db.session.commit()
    return _ok(cat.to_dict(), 201)


@admin_bp.route('/menu/categories/<cat_id>', methods=['PUT'])
@require_admin
def update_category(cat_id):
    cat = MenuCategory.query.filter_by(id=cat_id, pub_id=_pub_id()).first()
    if not cat:
        return _err('NOT_FOUND', 'Category not found', 404)

    data = request.get_json(silent=True) or {}
    if 'name'          in data: cat.name          = data['name'].strip()
    if 'emoji'         in data: cat.emoji         = data['emoji']
    if 'display_order' in data: cat.display_order = int(data['display_order'])
    if 'is_active'     in data: cat.is_active     = bool(data['is_active'])

    db.session.commit()
    return _ok(cat.to_dict())


@admin_bp.route('/menu/categories/<cat_id>', methods=['DELETE'])
@require_admin
def delete_category(cat_id):
    cat = MenuCategory.query.filter_by(id=cat_id, pub_id=_pub_id()).first()
    if not cat:
        return _err('NOT_FOUND', 'Category not found', 404)
    cat.is_active = False
    db.session.commit()
    return _ok({'id': cat_id, 'deleted': True})


# ---------------------------------------------------------------------------
# Items
# ---------------------------------------------------------------------------

@admin_bp.route('/menu/items', methods=['GET'])
@require_admin
def list_items():
    cat_id = request.args.get('category_id')
    q = MenuItem.query.filter_by(pub_id=_pub_id(), is_active=True)
    if cat_id:
        q = q.filter_by(category_id=cat_id)
    items = q.order_by(MenuItem.display_order).all()
    return _ok([i.to_dict() for i in items])


@admin_bp.route('/menu/items', methods=['POST'])
@require_admin
def create_item():
    data = request.get_json(silent=True) or {}
    name        = (data.get('name') or '').strip()
    category_id = data.get('category_id')
    price       = data.get('price')

    if not name or not category_id or price is None:
        return _err('MISSING_FIELDS', 'name, category_id and price are required', 400)

    # Verify category belongs to this pub
    cat = MenuCategory.query.filter_by(id=category_id, pub_id=_pub_id()).first()
    if not cat:
        return _err('NOT_FOUND', 'Category not found', 404)

    item = MenuItem(
        pub_id        = _pub_id(),
        category_id   = category_id,
        name          = name,
        description   = data.get('description', ''),
        price         = float(price),
        emoji         = data.get('emoji', '🍽️'),
        display_order = int(data.get('display_order', 0)),
        is_available  = bool(data.get('is_available', True)),
    )
    db.session.add(item)
    db.session.commit()
    return _ok(item.to_dict(), 201)


@admin_bp.route('/menu/items/<item_id>', methods=['PUT'])
@require_admin
def update_item(item_id):
    item = MenuItem.query.filter_by(id=item_id, pub_id=_pub_id()).first()
    if not item:
        return _err('NOT_FOUND', 'Item not found', 404)

    data = request.get_json(silent=True) or {}
    if 'name'          in data: item.name          = data['name'].strip()
    if 'description'   in data: item.description   = data['description']
    if 'price'         in data: item.price         = float(data['price'])
    if 'emoji'         in data: item.emoji         = data['emoji']
    if 'display_order' in data: item.display_order = int(data['display_order'])
    if 'is_available'  in data: item.is_available  = bool(data['is_available'])
    if 'is_active'     in data: item.is_active     = bool(data['is_active'])
    if 'category_id'   in data:
        cat = MenuCategory.query.filter_by(id=data['category_id'], pub_id=_pub_id()).first()
        if not cat:
            return _err('NOT_FOUND', 'Category not found', 404)
        item.category_id = data['category_id']

    db.session.commit()
    return _ok(item.to_dict())


@admin_bp.route('/menu/items/<item_id>', methods=['DELETE'])
@require_admin
def delete_item(item_id):
    item = MenuItem.query.filter_by(id=item_id, pub_id=_pub_id()).first()
    if not item:
        return _err('NOT_FOUND', 'Item not found', 404)
    item.is_active = False
    db.session.commit()
    return _ok({'id': item_id, 'deleted': True})


@admin_bp.route('/menu/items/<item_id>/availability', methods=['PATCH'])
@require_admin
def toggle_availability(item_id):
    item = MenuItem.query.filter_by(id=item_id, pub_id=_pub_id()).first()
    if not item:
        return _err('NOT_FOUND', 'Item not found', 404)
    item.is_available = not item.is_available
    db.session.commit()
    return _ok({'id': item_id, 'is_available': item.is_available})
